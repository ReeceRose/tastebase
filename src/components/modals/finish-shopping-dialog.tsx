"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ButtonVariant } from "@/lib/types";

interface FinishShoppingDialogProps {
  open: boolean;
  remaining: number;
  onOpenChange: (open: boolean) => void;
  onKeepTicks: () => void;
  onClearTicks: () => void;
}

export function FinishShoppingDialog({
  open,
  remaining,
  onOpenChange,
  onKeepTicks,
  onClearTicks,
}: FinishShoppingDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {remaining === 1
              ? "1 item isn't ticked yet"
              : `${remaining} items aren't ticked yet`}
          </DialogTitle>
          <DialogDescription>
            Keep your ticks to pick up the rest later, or clear them so the list
            starts fresh next time.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant={ButtonVariant.OUTLINE} onClick={onClearTicks}>
            Clear ticks and finish
          </Button>
          <Button onClick={onKeepTicks}>Keep ticks for later</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
