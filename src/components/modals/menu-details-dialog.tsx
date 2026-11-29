"use client";

import {
  type FormEvent,
  useEffect,
  useId,
  useState,
  useTransition,
} from "react";
import { VisibilityRadioGroup } from "@/components/forms/visibility-radio-group";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SwatchPicker } from "@/components/ui/swatch-picker";
import { Textarea } from "@/components/ui/textarea";
import { ButtonVariant } from "@/lib/types";
import type {
  MenuDetailsChanges,
  MenuDetailsInput,
} from "@/lib/types/menu-types";
import {
  MENU_GUESTS_MAX,
  MENU_NOTES_MAX,
  MENU_TITLE_MAX,
} from "@/lib/utils/menus";
import { swatchFor } from "@/lib/utils/swatches";

interface MenuDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  menuId: string;
  title: string;
  submitLabel: string;
  initial: MenuDetailsInput;
  onSubmit: (input: MenuDetailsInput) => Promise<boolean>;
}

export function MenuDetailsDialog({
  open,
  onOpenChange,
  menuId,
  title,
  submitLabel,
  initial,
  onSubmit,
}: MenuDetailsDialogProps) {
  const nameId = useId();
  const dateId = useId();
  const guestsId = useId();
  const notesId = useId();
  const [details, setDetails] = useState(initial);
  const [guests, setGuests] = useState(initial.guestCount?.toString() ?? "");
  const [isSaving, startSaving] = useTransition();

  useEffect(() => {
    if (!open) return;
    setDetails(initial);
    setGuests(initial.guestCount?.toString() ?? "");
  }, [open, initial]);

  const update = (changes: MenuDetailsChanges) =>
    setDetails((current) => ({ ...current, ...changes }));

  const canSave = details.title.trim() !== "" && details.eventDate !== "";

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSave) return;
    const guestCount = parseInt(guests, 10);
    startSaving(async () => {
      const saved = await onSubmit({
        ...details,
        guestCount: Number.isNaN(guestCount) ? null : guestCount,
      });
      if (saved) onOpenChange(false);
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        <form onSubmit={submit} className="space-y-5">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>
              Only you can change a menu. Sharing lets the house see it.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor={nameId}>Name</Label>
            <Input
              id={nameId}
              value={details.title}
              onChange={(event) => update({ title: event.target.value })}
              placeholder="Christmas dinner"
              maxLength={MENU_TITLE_MAX}
              autoComplete="off"
              autoFocus
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={dateId}>Date</Label>
              <Input
                id={dateId}
                type="date"
                value={details.eventDate}
                onChange={(event) => update({ eventDate: event.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={guestsId}>Guests</Label>
              <Input
                id={guestsId}
                type="number"
                inputMode="numeric"
                min={1}
                max={MENU_GUESTS_MAX}
                value={guests}
                onChange={(event) => setGuests(event.target.value)}
                placeholder="8"
              />
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-sm font-medium">Colour</p>
            <SwatchPicker
              label="Menu colour"
              value={details.swatch}
              automaticSwatch={swatchFor(menuId)}
              onValueChange={(swatch) => update({ swatch })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={notesId}>Notes</Label>
            <Textarea
              id={notesId}
              value={details.notes ?? ""}
              onChange={(event) => update({ notes: event.target.value })}
              placeholder="Who's coming, allergies, what to borrow"
              maxLength={MENU_NOTES_MAX}
              rows={3}
            />
          </div>
          <VisibilityRadioGroup
            label="Who can see this menu"
            isPublic={details.isPublic}
            onChange={(isPublic) => update({ isPublic })}
          />
          <DialogFooter>
            <Button
              type="button"
              variant={ButtonVariant.OUTLINE}
              onClick={() => onOpenChange(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving || !canSave}>
              {isSaving ? "Saving…" : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
