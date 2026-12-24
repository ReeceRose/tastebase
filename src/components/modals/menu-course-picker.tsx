"use client";

import { Check } from "lucide-react";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ButtonVariant, type MenuCourseKind } from "@/lib/types";
import type { RecipeMenuOption } from "@/lib/types/menu-types";
import {
  formatMenuDate,
  MENU_COURSE_LABELS,
  MENU_COURSE_ORDER,
} from "@/lib/utils/menus";

interface MenuCoursePickerProps {
  menu: RecipeMenuOption | null;
  onClose: () => void;
  onPick: (menu: RecipeMenuOption, kind: MenuCourseKind) => Promise<boolean>;
}

export function MenuCoursePicker({
  menu,
  onClose,
  onPick,
}: MenuCoursePickerProps) {
  const [isSaving, startSaving] = useTransition();

  const pick = (kind: MenuCourseKind) => {
    if (!menu) return;
    startSaving(async () => {
      if (await onPick(menu, kind)) onClose();
    });
  };

  return (
    <Dialog open={menu !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add to {menu?.title}</DialogTitle>
          <DialogDescription>
            {menu && formatMenuDate(menu.eventDate)}. Which course is it for?
          </DialogDescription>
        </DialogHeader>
        <ul className="grid gap-2 sm:grid-cols-2">
          {MENU_COURSE_ORDER.map((kind) => {
            const added = menu?.coursesWithRecipe.includes(kind) ?? false;
            return (
              <li key={kind}>
                <Button
                  variant={ButtonVariant.OUTLINE}
                  className="w-full justify-between"
                  disabled={isSaving || added}
                  onClick={() => pick(kind)}
                >
                  {MENU_COURSE_LABELS[kind]}
                  {added && (
                    <span className="flex items-center gap-1 text-caption">
                      <Check />
                      Added
                    </span>
                  )}
                </Button>
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
