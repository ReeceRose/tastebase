"use client";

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
import { LeaveCookingReason } from "@/lib/types";

interface LeaveCookingDialogProps {
  open: boolean;
  reason: LeaveCookingReason;
  timerCount: number;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export function LeaveCookingDialog({
  open,
  reason,
  timerCount,
  onOpenChange,
  onConfirm,
}: LeaveCookingDialogProps) {
  const finishing = reason === LeaveCookingReason.FINISH;
  const several = timerCount > 1;
  const subject = several ? `${timerCount} timers are` : "A timer is";

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{subject} still running</AlertDialogTitle>
          <AlertDialogDescription>
            {finishing
              ? `Finishing now stops ${several ? "them" : "it"}.`
              : `You won't hear ${several ? "them" : "it"} outside cook mode. Come back in this tab to pick up where you left off.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep cooking</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>
            {finishing ? "Finish anyway" : "Leave cook mode"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
