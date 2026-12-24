"use client";

import { CalendarPlus, Plus } from "lucide-react";
import { nanoid } from "nanoid";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { ListNameDialog } from "@/components/modals/list-name-dialog";
import { MenuCoursePicker } from "@/components/modals/menu-course-picker";
import { MenuDetailsDialog } from "@/components/modals/menu-details-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createMenu } from "@/lib/server-actions/menu-actions";
import {
  createRecipeList,
  setRecipeInList,
} from "@/lib/server-actions/recipe-list-actions";
import { addRecipeToMenu } from "@/lib/server-actions/recipe-menu-actions";
import { ButtonVariant, type MenuCourseKind } from "@/lib/types";
import type {
  MenuDetailsInput,
  RecipeMenuOption,
  RecipeMenuOptionsResult,
} from "@/lib/types/menu-types";
import type {
  RecipeListInput,
  RecipeListOption,
} from "@/lib/types/recipe-types";
import { cn } from "@/lib/utils";
import { formatShortMenuDate, MENU_COURSE_LABELS } from "@/lib/utils/menus";
import { resolveSwatch, swatchClasses } from "@/lib/utils/swatches";

const EMPTY_MENU: MenuDetailsInput = {
  title: "",
  eventDate: "",
  guestCount: null,
  notes: null,
  swatch: null,
  isPublic: true,
};

interface RecipeAddMenuProps {
  recipeId: string;
  initialLists: RecipeListOption[];
  menuOptions: RecipeMenuOptionsResult;
}

export function RecipeAddMenu({
  recipeId,
  initialLists,
  menuOptions,
}: RecipeAddMenuProps) {
  const router = useRouter();
  const [lists, setLists] = useState(initialLists);
  const [menus, setMenus] = useState(menuOptions.menus);
  const [pickingFor, setPickingFor] = useState<RecipeMenuOption | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [draftId, setDraftId] = useState(() => nanoid());
  const latestRequest = useRef(new Map<string, number>());

  const setIncluded = (listId: string, included: boolean) => {
    setLists((current) =>
      current.map((list) =>
        list.id === listId ? { ...list, containsRecipe: included } : list,
      ),
    );
  };

  const toggleList = async (list: RecipeListOption, included: boolean) => {
    const request = (latestRequest.current.get(list.id) ?? 0) + 1;
    latestRequest.current.set(list.id, request);
    setIncluded(list.id, included);
    const result = await setRecipeInList(list.id, recipeId, included).catch(
      () => null,
    );
    if (request !== latestRequest.current.get(list.id)) return;
    if (result?.success) {
      toast.success(
        included ? `Added to ${list.name}` : `Removed from ${list.name}`,
      );
      return;
    }
    setIncluded(list.id, !included);
    toast.error(
      result && !result.success ? result.error : "Couldn't update that list",
    );
  };

  const createList = async (input: RecipeListInput) => {
    const result = await createRecipeList(draftId, input, recipeId).catch(
      () => null,
    );
    if (!result?.success) {
      toast.error(result?.error ?? "That list didn't save. Try again.");
      return false;
    }
    setDraftId(nanoid());
    setLists((current) => [...current, result.data]);
    toast.success(`Added to ${result.data.name}`);
    return true;
  };

  const createMenuForRecipe = async (input: MenuDetailsInput) => {
    const result = await createMenu(draftId, input).catch(() => null);
    if (!result?.success) {
      toast.error(result?.error ?? "That menu didn't save. Try again.");
      return false;
    }
    const menu: RecipeMenuOption = {
      id: draftId,
      slug: result.data.slug,
      title: input.title.trim(),
      eventDate: input.eventDate,
      swatch: resolveSwatch(draftId, input.swatch),
      coursesWithRecipe: [],
    };
    setDraftId(nanoid());
    setMenus((current) =>
      [...current, menu].sort((a, b) => a.eventDate.localeCompare(b.eventDate)),
    );
    setPickingFor(menu);
    return true;
  };

  const addToMenu = async (menu: RecipeMenuOption, kind: MenuCourseKind) => {
    const result = await addRecipeToMenu(recipeId, menu.id, kind).catch(
      () => null,
    );
    if (!result?.success) {
      toast.error(result?.error ?? "That recipe didn't get added. Try again.");
      return false;
    }
    setMenus((current) =>
      current.map((item) =>
        item.id === menu.id
          ? { ...item, coursesWithRecipe: [...item.coursesWithRecipe, kind] }
          : item,
      ),
    );
    toast.success(`Added to ${menu.title}, under ${MENU_COURSE_LABELS[kind]}`, {
      action: {
        label: "Open menu",
        onClick: () => router.push(`/menus/${menu.slug}`),
      },
    });
    return true;
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant={ButtonVariant.SECONDARY} size="lg">
            <Plus className="size-5" />
            Add to…
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-72">
          {(menus.length > 0 || menuOptions.error) && (
            <>
              <DropdownMenuLabel>Coming up</DropdownMenuLabel>
              {menuOptions.error && (
                <p className="px-2 pb-2 text-sm text-destructive">
                  {menuOptions.error}
                </p>
              )}
              {menus.map((menu) => (
                <DropdownMenuItem
                  key={menu.id}
                  onSelect={() => setPickingFor(menu)}
                  className="py-2"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "size-2.5 shrink-0 rounded-full",
                      swatchClasses(menu.swatch).bg,
                    )}
                  />
                  <span className="truncate">{menu.title}</span>
                  <span className="ml-auto max-w-32 shrink-0 truncate text-caption text-muted-foreground">
                    {menu.coursesWithRecipe.length > 0
                      ? menu.coursesWithRecipe
                          .map((kind) => MENU_COURSE_LABELS[kind])
                          .join(", ")
                      : formatShortMenuDate(menu.eventDate)}
                  </span>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
            </>
          )}
          {lists.length > 0 && (
            <>
              <DropdownMenuLabel>Your lists</DropdownMenuLabel>
              {lists.map((list) => (
                <DropdownMenuCheckboxItem
                  key={list.id}
                  checked={list.containsRecipe}
                  onCheckedChange={(checked) =>
                    toggleList(list, checked === true)
                  }
                  onSelect={(event) => event.preventDefault()}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "size-2.5 shrink-0 rounded-full",
                      swatchClasses(list.swatch).bg,
                    )}
                  />
                  <span className="truncate">{list.name}</span>
                </DropdownMenuCheckboxItem>
              ))}
              <DropdownMenuSeparator />
            </>
          )}
          <DropdownMenuItem onSelect={() => setListOpen(true)} className="py-2">
            <Plus />
            New list
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setMenuOpen(true)} className="py-2">
            <CalendarPlus />
            New menu
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ListNameDialog
        open={listOpen}
        onOpenChange={setListOpen}
        listId={draftId}
        title="New list"
        description="This recipe goes straight in. Only you can see your lists."
        submitLabel="Create and add"
        initialName=""
        initialSwatch={null}
        onSubmit={createList}
      />
      <MenuDetailsDialog
        open={menuOpen}
        onOpenChange={setMenuOpen}
        menuId={draftId}
        title="New menu"
        submitLabel="Create and pick a course"
        initial={EMPTY_MENU}
        onSubmit={createMenuForRecipe}
      />
      <MenuCoursePicker
        menu={pickingFor}
        onClose={() => setPickingFor(null)}
        onPick={addToMenu}
      />
    </>
  );
}
