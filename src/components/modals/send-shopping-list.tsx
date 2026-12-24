"use client";

import { Copy, Printer } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ShoppingPrintDialog } from "@/components/modals/shopping-print-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ButtonVariant } from "@/lib/types";
import type { ShoppingList } from "@/lib/types/shopping-list-types";
import type { ShoppingPdfChoices } from "@/lib/types/shopping-pdf-types";
import { copyText } from "@/lib/utils/copy-text";
import { shoppingListText } from "@/lib/utils/shopping-list";
import { shoppingPdfFilename } from "@/lib/utils/shopping-pdf-url";

interface SendShoppingListProps {
  slug: string;
  title: string;
  list: ShoppingList;
  pdfUrlFor: (choices: ShoppingPdfChoices, download: boolean) => string;
}

export function SendShoppingList({
  slug,
  title,
  list,
  pdfUrlFor,
}: SendShoppingListProps) {
  const [printOpen, setPrintOpen] = useState(false);

  const copy = async () => {
    if (await copyText(shoppingListText(title, list))) {
      toast.success("Shopping list copied");
    } else {
      toast.error("Couldn't copy the list. Print or download it instead.");
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="lg" variant={ButtonVariant.OUTLINE}>
            Send or print
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="top" className="w-56">
          <DropdownMenuItem onSelect={copy} className="min-h-11 text-body">
            <Copy />
            Copy the list
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => setPrintOpen(true)}
            className="min-h-11 text-body"
          >
            <Printer />
            Print or download
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <ShoppingPrintDialog
        title={title}
        filename={shoppingPdfFilename(slug)}
        urlFor={pdfUrlFor}
        open={printOpen}
        onOpenChange={setPrintOpen}
      />
    </>
  );
}
