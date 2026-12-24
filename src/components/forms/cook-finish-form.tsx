"use client";

import { Check } from "lucide-react";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { JournalPhotoPicker } from "@/components/forms/journal-photo-picker";
import { Button } from "@/components/ui/button";
import { CircleMotif } from "@/components/ui/circle-motif";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { InteractiveRating } from "@/components/ui/rating-display";
import { Switch } from "@/components/ui/switch";
import { saveJournalEntry } from "@/lib/server-actions/journal-actions";
import {
  ButtonVariant,
  ComponentSize,
  JournalEntryKind,
  type RecipeSwatch,
} from "@/lib/types";
import type { CookFinish, CookFinishChange } from "@/lib/types/cook-types";
import { cn } from "@/lib/utils";
import { isBlankFinish, timesCookedLine } from "@/lib/utils/cook-finish";
import { JOURNAL_CONTENT_MAX } from "@/lib/utils/journal";
import { swatchClasses } from "@/lib/utils/swatches";

const SETTLE_MS = 700;

interface CookFinishFormProps {
  recipeId: string;
  recipeTitle: string;
  swatch: RecipeSwatch;
  finish: CookFinish;
  onChange: (update: (current: CookFinish) => CookFinishChange) => void;
  onDone: () => void;
}

export function CookFinishForm({
  recipeId,
  recipeTitle,
  swatch,
  finish,
  onChange,
  onDone,
}: CookFinishFormProps) {
  const contentId = useId();
  const privateId = useId();
  const privateHintId = useId();
  const classes = swatchClasses(swatch);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownAt = useRef(0);
  const [uploading, setUploading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();
  const busy = isSaving || saved;

  useEffect(() => {
    shownAt.current = Date.now();
    headingRef.current?.focus();
  }, []);

  // The second tap of a double tap on "Finish cooking" lands on these buttons
  const justShown = () => Date.now() - shownAt.current < SETTLE_MS;

  const skip = () => {
    if (!justShown()) onDone();
  };

  const save = () => {
    if (justShown() || busy || uploading) return;
    if (isBlankFinish(finish)) {
      onDone();
      return;
    }
    setError(null);
    startSaving(async () => {
      const result = await saveJournalEntry(
        {
          id: null,
          kind: JournalEntryKind.COOKED,
          recipes: [{ recipeId, title: recipeTitle }],
          title: null,
          content: finish.content,
          rating: finish.rating,
          isPrivate: finish.onlyMe,
          happenedOn: finish.cookedOn,
          photos: finish.photos,
        },
        finish.entryId,
      ).catch(() => null);
      if (!result?.success) {
        setError(
          result?.error ??
            "That didn't save. Check your connection and try again.",
        );
        return;
      }
      setSaved(true);
      toast.success("Saved to the cook log");
      onDone();
    });
  };

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <main className="flex-1 overflow-y-auto">
        <header
          className={cn(
            "relative overflow-hidden px-5 pt-12 pb-9 sm:px-10 sm:pt-16 lg:px-20",
            classes.bg,
            classes.fg,
          )}
        >
          <CircleMotif
            className={cn("-top-16 -right-16 size-52 sm:size-64", classes.deep)}
          />
          <div className="relative z-10 mx-auto max-w-3xl">
            <p className="pr-28 text-meta wrap-break-word sm:pr-40">
              {recipeTitle}
            </p>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="mt-2 text-title outline-none sm:text-display"
            >
              Nicely done.
            </h1>
            <p className="mt-3 text-lead">
              {timesCookedLine(finish.timesCooked)}
            </p>
          </div>
        </header>

        <div className="px-5 py-7 sm:px-10 lg:px-20">
          <fieldset
            disabled={busy}
            className="mx-auto w-full max-w-3xl space-y-7"
          >
            <div className="space-y-2">
              <span className="block text-sm font-semibold">How was it?</span>
              <InteractiveRating
                rating={finish.rating ?? undefined}
                label="How was it?"
                size={ComponentSize.LG}
                onRatingChange={(value) =>
                  onChange(() => ({ rating: value ?? null }))
                }
                className="[&_[role=radio]]:p-1.5"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor={contentId}>One line for next time</Label>
              <Input
                id={contentId}
                value={finish.content}
                maxLength={JOURNAL_CONTENT_MAX}
                onChange={(event) => {
                  const content = event.target.value;
                  onChange(() => ({ content }));
                }}
                placeholder="What would you change?"
                autoComplete="off"
                className="h-11"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-semibold">Add a photo</span>
              <JournalPhotoPicker
                photos={finish.photos}
                onPhotosChange={(update) =>
                  onChange((current) => ({ photos: update(current.photos) }))
                }
                onUploadingChange={setUploading}
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor={privateId}
                className="flex min-h-11 items-center justify-between gap-3 text-sm font-semibold"
              >
                Only visible to me
                <Switch
                  id={privateId}
                  aria-describedby={privateHintId}
                  checked={finish.onlyMe}
                  onCheckedChange={(onlyMe) => onChange(() => ({ onlyMe }))}
                />
              </label>
              <p id={privateHintId} className="text-meta text-muted-foreground">
                {finish.onlyMe
                  ? "Nobody else sees this or your stars."
                  : "Shared entries may appear on everyone's Home."}
              </p>
            </div>
          </fieldset>
        </div>
      </main>

      <footer className="border-t-2 border-border bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-8">
        {error && (
          <p role="alert" className="mb-3 text-meta text-destructive">
            {error}
          </p>
        )}
        <div className="flex gap-3">
          <Button
            type="button"
            variant={ButtonVariant.GHOST}
            size="lg"
            onClick={skip}
            disabled={isSaving}
          >
            Skip
          </Button>
          <Button
            type="submit"
            size="lg"
            disabled={busy || uploading}
            className="flex-1 sm:ml-auto sm:flex-none"
          >
            <Check className="size-5" />
            {busy
              ? "Saving…"
              : uploading
                ? "Uploading…"
                : error
                  ? "Try again"
                  : "Save to the cook log"}
          </Button>
        </div>
      </footer>
    </form>
  );
}
