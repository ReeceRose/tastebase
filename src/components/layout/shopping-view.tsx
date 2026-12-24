"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ShoppingTickList } from "@/components/lists/shopping-tick-list";
import { FinishShoppingDialog } from "@/components/modals/finish-shopping-dialog";
import { SendShoppingList } from "@/components/modals/send-shopping-list";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useInertBackground } from "@/hooks/use-inert-background";
import { useShoppingTicks } from "@/hooks/use-shopping-ticks";
import { useWakeLock } from "@/hooks/use-wake-lock";
import { ButtonVariant, WakeLockStatus } from "@/lib/types";
import type {
  ShoppingList,
  TickableRow,
} from "@/lib/types/shopping-list-types";
import type { ShoppingPdfChoices } from "@/lib/types/shopping-pdf-types";
import { serverReachable } from "@/lib/utils/server-reachable";
import { splitShoppingRows } from "@/lib/utils/shopping-ticks";

interface ShoppingViewProps {
  listId: string;
  slug: string;
  title: string;
  subtitle: string;
  list: ShoppingList;
  needs: Map<string, string>;
  uncounted: string[];
  emptyHint: string;
  backHref: string;
  backLabel: string;
  pdfUrlFor: (choices: ShoppingPdfChoices, download: boolean) => string;
  editor: React.ReactNode;
}

const SCREEN_NOTES: Record<WakeLockStatus, string> = {
  [WakeLockStatus.PENDING]: "",
  [WakeLockStatus.ON]: "Screen stays on.",
  [WakeLockStatus.UNAVAILABLE]: "Your screen may sleep.",
};

export function ShoppingView({
  listId,
  slug,
  title,
  subtitle,
  list,
  needs,
  uncounted,
  emptyHint,
  backHref,
  backLabel,
  pdfUrlFor,
  editor,
}: ShoppingViewProps) {
  const router = useRouter();
  const { ticks, isSaving, toggle, untickAll, forget } = useShoppingTicks(
    listId,
    needs,
  );
  const total = list.rows.length;
  const screenNote = SCREEN_NOTES[useWakeLock(total > 0)];
  const [editing, setEditing] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const layerRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const focusAfter = useRef<string | null>(null);
  useInertBackground(layerRef);

  const { toBuy, bought } = useMemo(
    () => splitShoppingRows(list.rows, needs, ticks),
    [list.rows, needs, ticks],
  );
  const status = `${bought.length} of ${total} in the basket`;

  // biome-ignore lint/correctness/useExhaustiveDependencies: a ticked row changes groups, so focus moves to its neighbour
  useEffect(() => {
    const key = focusAfter.current;
    if (key === null) return;
    focusAfter.current = null;
    const inputs =
      layerRef.current?.querySelectorAll<HTMLInputElement>("input[data-row]");
    const next = [...(inputs ?? [])].find((input) => input.dataset.row === key);
    (next ?? statusRef.current)?.focus({ preventScroll: true });
  }, [ticks]);

  const tap = (item: TickableRow, group: TickableRow[]) => {
    const index = group.indexOf(item);
    const neighbour = group[index + 1] ?? group[index - 1];
    focusAfter.current = neighbour?.row.key ?? "";
    toggle({ key: item.row.key, need: item.need, shown: item.row.total });
  };

  const leave = async (clearTicks: boolean) => {
    setFinishOpen(false);
    setIsLeaving(true);
    if (!(await serverReachable())) {
      setIsLeaving(false);
      toast.error(
        "Can't reach Tastebase from here, so your list is staying open. Try again when you're connected.",
      );
      return;
    }
    if (clearTicks) forget();
    router.push(backHref);
  };

  const finish = () => {
    if (toBuy.length > 0 && bought.length > 0) setFinishOpen(true);
    else void leave(bought.length > 0);
  };

  return (
    <div
      ref={layerRef}
      className="fixed inset-0 z-50 flex flex-col bg-background"
    >
      <header className="mx-auto w-full max-w-2xl px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3">
        <div className="flex items-center gap-2">
          <Link
            href={backHref}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey) return;
              event.preventDefault();
              if (!isLeaving) void leave(false);
            }}
            aria-label={backLabel}
            className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full outline-none hover:bg-foreground/5 focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            <X className="size-5" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="text-heading">
              {editing ? "Edit list" : "Shopping list"}
            </h1>
            <p className="truncate text-meta text-muted-foreground">
              {[title, subtitle].filter(Boolean).join(", ")}
            </p>
          </div>
          {editor && !editing && (
            <Button
              variant={ButtonVariant.OUTLINE}
              onClick={() => setEditing(true)}
            >
              Edit list
            </Button>
          )}
        </div>
        {!editing && total > 0 && (
          <div className="mt-3 space-y-2">
            <Progress
              value={(bought.length / total) * 100}
              aria-label="Shopping progress"
              aria-valuenow={Math.round((bought.length / total) * 100)}
              aria-valuetext={status}
              className="bg-foreground/10"
            />
            <p
              ref={statusRef}
              role="status"
              tabIndex={-1}
              className="text-meta outline-none"
            >
              {status}
            </p>
          </div>
        )}
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-1 pb-6">
        <div className="mx-auto max-w-2xl space-y-4">
          {editing ? (
            <div className="rounded-tile bg-card p-5">{editor}</div>
          ) : (
            <>
              {total === 0 && (
                <div className="rounded-tile bg-card px-6 py-10 text-center">
                  <h2 className="text-heading">Nothing to buy</h2>
                  <p className="mt-2 text-muted-foreground">{emptyHint}</p>
                </div>
              )}
              {total > 0 && toBuy.length === 0 && (
                <p className="rounded-tile bg-card p-5 text-lead font-semibold">
                  That's everything on the list.
                </p>
              )}
              {toBuy.length > 0 && (
                <section aria-label="Still to buy">
                  <ShoppingTickList
                    items={toBuy}
                    bought={false}
                    onToggle={(item) => tap(item, toBuy)}
                  />
                </section>
              )}
              {bought.length > 0 && (
                <section aria-label="In the basket">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-meta text-muted-foreground">
                      In the basket
                    </h2>
                    <Button variant={ButtonVariant.GHOST} onClick={untickAll}>
                      Untick all
                    </Button>
                  </div>
                  <ShoppingTickList
                    items={bought}
                    bought
                    onToggle={(item) => tap(item, bought)}
                  />
                </section>
              )}
              {uncounted.length > 0 && (
                <p className="text-meta text-muted-foreground">
                  Not counted, with no recipe: {uncounted.join(", ")}
                </p>
              )}
              {total > 0 && (
                <p className="text-meta text-muted-foreground">
                  {isSaving
                    ? "Ticks stay on this device, for up to a week."
                    : "This browser isn't saving ticks, so keep this page open."}{" "}
                  {screenNote}
                </p>
              )}
            </>
          )}
        </div>
      </main>

      <footer className="border-t-2 border-border bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-2xl gap-3">
          {editing ? (
            <Button
              size="lg"
              className="flex-1"
              onClick={() => setEditing(false)}
            >
              Back to shopping
            </Button>
          ) : (
            <>
              {total > 0 && (
                <SendShoppingList
                  slug={slug}
                  title={title}
                  list={list}
                  pdfUrlFor={pdfUrlFor}
                />
              )}
              <Button
                size="lg"
                className="min-w-0 flex-1"
                onClick={finish}
                disabled={isLeaving}
              >
                {total > 0 ? "Done shopping" : backLabel}
              </Button>
            </>
          )}
        </div>
      </footer>

      <FinishShoppingDialog
        open={finishOpen}
        remaining={toBuy.length}
        onOpenChange={setFinishOpen}
        onKeepTicks={() => void leave(false)}
        onClearTicks={() => void leave(true)}
      />
    </div>
  );
}
