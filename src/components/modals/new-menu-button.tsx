"use client";

import { Plus } from "lucide-react";
import { nanoid } from "nanoid";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { MenuDetailsDialog } from "@/components/modals/menu-details-dialog";
import { Button } from "@/components/ui/button";
import { createMenu } from "@/lib/server-actions/menu-actions";
import { ButtonVariant } from "@/lib/types";
import type { MenuDetailsInput } from "@/lib/types/menu-types";

const EMPTY_MENU: MenuDetailsInput = {
  title: "",
  eventDate: "",
  guestCount: null,
  notes: null,
  swatch: null,
  isPublic: true,
};

export function NewMenuButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [draftId, setDraftId] = useState(() => nanoid());

  const create = async (input: MenuDetailsInput) => {
    const result = await createMenu(draftId, input);
    if (!result.success) {
      toast.error(result.error);
      return false;
    }
    setDraftId(nanoid());
    router.push(`/menus/${result.data.slug}`);
    return true;
  };

  return (
    <>
      <Button variant={ButtonVariant.ACCENT} onClick={() => setOpen(true)}>
        <Plus className="size-4" strokeWidth={2.5} />
        New menu
      </Button>
      <MenuDetailsDialog
        open={open}
        onOpenChange={setOpen}
        menuId={draftId}
        title="New menu"
        submitLabel="Create menu"
        initial={EMPTY_MENU}
        onSubmit={create}
      />
    </>
  );
}
