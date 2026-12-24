"use client";

import {
  ListChecks,
  MoreHorizontal,
  Pencil,
  Printer,
  ShoppingBasket,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { MenuDetailsDialog } from "@/components/modals/menu-details-dialog";
import { MenuPrintDialog } from "@/components/modals/menu-print-dialog";
import { MenuShoppingDialog } from "@/components/modals/menu-shopping-dialog";
import { ShoppingPrintDialog } from "@/components/modals/shopping-print-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  deleteMenu,
  updateMenuDetails,
} from "@/lib/server-actions/menu-actions";
import { ButtonVariant, type MeasurementUnit, MenuPdfKind } from "@/lib/types";
import type { MenuDetail, MenuDetailsInput } from "@/lib/types/menu-types";
import {
  defaultShoppingPdfChoices,
  menuPdfFilename,
  menuPdfUrl,
} from "@/lib/utils/menu-pdf-url";
import { DEFAULT_SHOPPING_PDF_CHOICES } from "@/lib/utils/shopping-pdf-url";
import { menuShoppingHref } from "@/lib/utils/shopping-url";

interface MenuActionsProps {
  menu: MenuDetail;
  system: MeasurementUnit;
}

export function MenuActions({ menu, system }: MenuActionsProps) {
  const router = useRouter();
  const [printOpen, setPrintOpen] = useState(false);
  const [shoppingOpen, setShoppingOpen] = useState(false);
  const [shoppingPrintOpen, setShoppingPrintOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, startDeleting] = useTransition();
  const details = useMemo<MenuDetailsInput>(
    () => ({
      title: menu.title,
      eventDate: menu.eventDate,
      guestCount: menu.guestCount,
      notes: menu.notes,
      swatch: menu.storedSwatch,
      isPublic: menu.isPublic,
    }),
    [
      menu.title,
      menu.eventDate,
      menu.guestCount,
      menu.notes,
      menu.storedSwatch,
      menu.isPublic,
    ],
  );
  const prepUrl = menuPdfUrl(
    menu.slug,
    {
      kind: MenuPdfKind.PREP,
      theme: menu.printTheme,
      subtitle: "",
      showDescriptions: false,
      showTimes: true,
      pagePerCourse: false,
      ...DEFAULT_SHOPPING_PDF_CHOICES,
    },
    false,
  );

  const save = async (input: MenuDetailsInput) => {
    const result = await updateMenuDetails(menu.id, input);
    if (!result.success) {
      toast.error(result.error);
      return false;
    }
    router.refresh();
    return true;
  };

  const confirmDelete = () =>
    startDeleting(async () => {
      const result = await deleteMenu(menu.id);
      if (!result.success) {
        toast.error(result.error);
        setDeleteOpen(false);
        return;
      }
      toast.success("Menu deleted");
      router.push("/menus");
    });

  return (
    <div className="flex flex-wrap items-center gap-2 pt-3">
      <Button onClick={() => setPrintOpen(true)}>
        <Printer className="size-4" />
        Print menu
      </Button>
      <Button variant={ButtonVariant.SECONDARY} asChild>
        <a href={prepUrl} target="_blank" rel="noopener">
          <ListChecks className="size-4" />
          Prep sheet
        </a>
      </Button>
      <Button variant={ButtonVariant.SECONDARY} className="md:hidden" asChild>
        <Link href={menuShoppingHref(menu.slug)}>
          <ShoppingBasket className="size-4" />
          Shopping list
        </Link>
      </Button>
      <Button
        variant={ButtonVariant.SECONDARY}
        className="hidden md:inline-flex"
        onClick={() => setShoppingOpen(true)}
      >
        <ShoppingBasket className="size-4" />
        Shopping list
      </Button>
      {menu.isOwner && (
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Menu actions"
            className="grid size-11 place-items-center rounded-control outline-none transition-colors hover:bg-black/10 focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <MoreHorizontal className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-44">
            <DropdownMenuItem onSelect={() => setEditOpen(true)}>
              <Pencil />
              Edit details
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => setDeleteOpen(true)}
            >
              <Trash2 />
              Delete menu
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      <MenuPrintDialog
        menu={menu}
        open={printOpen}
        onOpenChange={setPrintOpen}
      />
      <MenuShoppingDialog
        menu={menu}
        system={system}
        open={shoppingOpen}
        onOpenChange={setShoppingOpen}
        onPrint={() => {
          setShoppingOpen(false);
          setShoppingPrintOpen(true);
        }}
      />
      <ShoppingPrintDialog
        title={menu.title}
        filename={menuPdfFilename(menu.slug, MenuPdfKind.SHOPPING)}
        urlFor={(choices, download) =>
          menuPdfUrl(
            menu.slug,
            { ...defaultShoppingPdfChoices(menu.printTheme), ...choices },
            download,
          )
        }
        open={shoppingPrintOpen}
        onOpenChange={setShoppingPrintOpen}
      />

      {menu.isOwner && (
        <>
          <MenuDetailsDialog
            open={editOpen}
            onOpenChange={setEditOpen}
            menuId={menu.id}
            title="Edit menu"
            submitLabel="Save"
            initial={details}
            onSubmit={save}
          />
          <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {menu.title}?</AlertDialogTitle>
                <AlertDialogDescription>
                  The menu and its prep plan go away. The recipes stay in the
                  collection.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={isDeleting}>
                  Keep it
                </AlertDialogCancel>
                <AlertDialogAction
                  onClick={(event) => {
                    event.preventDefault();
                    confirmDelete();
                  }}
                  disabled={isDeleting}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </div>
  );
}
