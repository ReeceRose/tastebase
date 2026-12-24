"use client";

import { ArrowLeft, RefreshCw } from "lucide-react";
import { nanoid } from "nanoid";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import { EditorBasics } from "@/components/forms/recipe-editor/editor-basics";
import { EditorDetails } from "@/components/forms/recipe-editor/editor-details";
import { EditorDraftBanner } from "@/components/forms/recipe-editor/editor-draft-banner";
import { EditorIngredients } from "@/components/forms/recipe-editor/editor-ingredients";
import { EditorMethod } from "@/components/forms/recipe-editor/editor-method";
import { EditorNutrition } from "@/components/forms/recipe-editor/editor-nutrition";
import { EditorPhotos } from "@/components/forms/recipe-editor/editor-photos";
import { EditorSectionJump } from "@/components/forms/recipe-editor/editor-section-jump";
import { EditorSectionNav } from "@/components/forms/recipe-editor/editor-section-nav";
import { EditorSharing } from "@/components/forms/recipe-editor/editor-sharing";
import { RecipeConflictDialog } from "@/components/modals/recipe-conflict-dialog";
import { RecipeRefreshDialog } from "@/components/modals/recipe-refresh-dialog";
import { Button } from "@/components/ui/button";
import { useEditorErrors } from "@/hooks/use-editor-errors";
import { useRecipeDraft } from "@/hooks/use-recipe-draft";
import { useStickyBarHeight } from "@/hooks/use-sticky-bar-height";
import { dropMissingMedia, mediaCount } from "@/lib/recipes/draft-media";
import { isDraftOutdated } from "@/lib/recipes/recipe-drafts";
import { saveExistingRecipe, saveNewRecipe } from "@/lib/recipes/save-recipe";
import {
  ButtonVariant,
  EditorMediaKind,
  EditorSection,
  RecipeEditorMode,
} from "@/lib/types";
import type {
  ImportedVideo,
  ImportedVideoEmbed,
  PhotoSuggestion,
} from "@/lib/types/import-types";
import { RecipeSaveStatus } from "@/lib/types/recipe-save-types";
import type {
  EditorPhotoRef,
  PendingImage,
  PendingMedia,
  PendingVideo,
  PendingVideoEmbed,
  RecipeEditorValues,
  RecipeImage,
  RecipeSaveConflict,
  RecipeVideo,
  RecipeWithRelations,
} from "@/lib/types/recipe-types";
import { withEditorKeys } from "@/lib/utils/photo-tags";
import { cleanEditorValues } from "@/lib/utils/recipe-editor-values";
import { recipeVideoFileSrc } from "@/lib/utils/recipe-videos";
import { swatchFor } from "@/lib/utils/swatches";
import { createRecipeSchema } from "@/lib/validations/recipe-schemas";

interface RecipeEditorProps {
  mode: RecipeEditorMode;
  userId: string;
  recipe: RecipeWithRelations | null;
  initialValues: RecipeEditorValues;
  notice: string | null;
  initialPhotos?: PendingImage[];
  photoSuggestions?: PhotoSuggestion[];
  videoSuggestions?: ImportedVideo[];
  embedSuggestions?: ImportedVideoEmbed[];
  onStartOver?: () => void;
  openRefresh?: boolean;
  // An import nobody has saved yet, which is worth keeping before any edits.
  startsUnsaved?: boolean;
}

// A newer version of the recipe gets a fresh editor, so nothing from the old
// one is left in the form.
export function RecipeEditor(props: RecipeEditorProps) {
  return (
    <RecipeEditorForm
      key={props.recipe?.updatedAt.getTime() ?? "new"}
      {...props}
    />
  );
}

function RecipeEditorForm({
  mode,
  userId,
  recipe,
  initialValues,
  notice,
  initialPhotos = [],
  photoSuggestions = [],
  videoSuggestions = [],
  embedSuggestions = [],
  onStartOver,
  openRefresh = false,
  startsUnsaved = false,
}: RecipeEditorProps) {
  const router = useRouter();
  const form = useForm<RecipeEditorValues>({ defaultValues: initialValues });
  const [isSaving, startSaving] = useTransition();
  const [images, setImages] = useState<RecipeImage[]>(recipe?.images ?? []);
  const [pending, setPending] = useState<PendingImage[]>(initialPhotos);
  const [videos, setVideos] = useState<RecipeVideo[]>(recipe?.videos ?? []);
  const [pendingVideos, setPendingVideos] = useState<PendingVideo[]>([]);
  const [pendingEmbeds, setPendingEmbeds] = useState<PendingVideoEmbed[]>([]);
  const { sectionErrors, errorSections, clearErrors, showErrors } =
    useEditorErrors(form);
  const [newRecipeId, setNewRecipeId] = useState(() => nanoid());
  const [isSaved, setIsSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedWithoutMedia, setSavedWithoutMedia] = useState<string | null>(
    null,
  );
  const [conflict, setConflict] = useState<RecipeSaveConflict | null>(null);
  const barRef = useStickyBarHeight();
  const version = useRef<Date | null>(recipe?.updatedAt ?? null);
  const [lostSave, setLostSave] = useState(false);

  const media: PendingMedia = {
    images: pending,
    videos: pendingVideos,
    embeds: pendingEmbeds,
  };
  const hasUnsavedWork =
    form.formState.isDirty ||
    (!isSaved && (startsUnsaved || mediaCount(media) > 0));
  const values = form.watch();
  const draftKey = `tastebase:draft:${userId}:${recipe?.id ?? "new"}`;
  const draft = useRecipeDraft(
    draftKey,
    {
      values,
      media,
      newRecipeId: recipe ? null : newRecipeId,
      baseUpdatedAt: recipe?.updatedAt.toISOString() ?? null,
    },
    hasUnsavedWork,
  );
  const automaticSwatch = swatchFor(recipe?.id ?? draftKey);
  const savedSourceUrl =
    recipe?.sourceUrl && /^https?:\/\//i.test(recipe.sourceUrl)
      ? recipe.sourceUrl
      : null;
  const [refreshOpen, setRefreshOpen] = useState(
    openRefresh && savedSourceUrl !== null,
  );

  useEffect(() => {
    if (!hasUnsavedWork) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsavedWork]);

  const removeMissingMedia = async (current: PendingMedia) => {
    const { missing } = await dropMissingMedia(current);
    if (missing.length === 0) return;
    const isStored = (file: PendingImage | PendingVideo) =>
      !missing.includes(file.filename);
    setPending((images) => images.filter(isStored));
    setPendingVideos((files) => files.filter(isStored));
    form.setValue(
      "photoTags",
      (form.getValues("photoTags") ?? []).filter(
        (tag) => !missing.includes(tag.photo),
      ),
      { shouldDirty: true },
    );
    toast.warning(
      missing.length === 1
        ? "1 photo or video is no longer stored, so it was taken out. Add it again if you still want it."
        : `${missing.length} photos and videos are no longer stored, so they were taken out. Add them again if you still want them.`,
    );
  };

  const restoreDraft = () => {
    const restored = draft.restore();
    if (!restored) return;
    const { snapshot, keptCurrent } = restored;
    form.reset(withEditorKeys(snapshot.values), { keepDefaultValues: true });
    setSaveError(null);
    if (!recipe) {
      setNewRecipeId(snapshot.newRecipeId ?? nanoid());
      version.current = null;
      setLostSave(false);
      setSavedWithoutMedia(null);
      setIsSaved(false);
      setPending(snapshot.media.images);
      setPendingVideos(snapshot.media.videos);
      setPendingEmbeds(snapshot.media.embeds);
      removeMissingMedia(snapshot.media);
    }
    toast.success(
      keptCurrent
        ? "Draft restored. What you had open is kept as a draft too."
        : "Draft restored",
    );
  };

  const openRecipe = (slug: string) => {
    draft.clear();
    router.push(`/recipes/${slug}`);
  };

  const openLatest = () => {
    if (!conflict) return;
    if (hasUnsavedWork && !draft.flush()) {
      toast.error(
        "Your edits couldn't be kept as a draft on this device, so the latest version wasn't opened.",
      );
      return;
    }
    setConflict(null);
    router.replace(`/recipes/${conflict.slug}/edit`);
    router.refresh();
  };

  const save = (replacing: Date | null = null) => {
    startSaving(async () => {
      clearErrors();
      setSaveError(null);

      const cleaned = cleanEditorValues(form.getValues());
      const parsed = createRecipeSchema.safeParse(cleaned.values);
      if (!parsed.success) {
        showErrors(parsed.error.issues, cleaned);
        toast.error("A few things need fixing before this can be saved.");
        return;
      }

      draft.flush();
      const attempt = {
        data: parsed.data,
        photoTags: cleaned.photoTags,
        expectedUpdatedAt: replacing ?? version.current,
      };
      const outcome = recipe
        ? await saveExistingRecipe({ ...attempt, recipeId: recipe.id })
        : await saveNewRecipe({ ...attempt, recipeId: newRecipeId, media });

      if (outcome.saved) version.current = outcome.saved.updatedAt;
      if (outcome.saved || outcome.connectionLost) {
        setLostSave(outcome.connectionLost);
      }

      if (outcome.status === RecipeSaveStatus.CONFLICT) {
        setConflict(outcome.conflict);
        return;
      }
      if (outcome.status === RecipeSaveStatus.MEDIA_FAILED) {
        setSaveError(outcome.error);
        setSavedWithoutMedia(outcome.saved?.slug ?? null);
        await removeMissingMedia(media);
        return;
      }
      if (!outcome.saved) {
        setSaveError(outcome.error);
        return;
      }

      form.reset(form.getValues());
      setIsSaved(true);
      setSavedWithoutMedia(null);
      toast.success(recipe ? "Changes saved" : "Recipe saved");
      openRecipe(outcome.saved.slug);
    });
  };

  const photoRefs: EditorPhotoRef[] = recipe
    ? [
        ...images.map((image) => ({
          photo: image.id,
          src: `/api/recipes/images/${image.filename}`,
          kind: EditorMediaKind.PHOTO,
        })),
        ...videos.map((video) =>
          video.filename
            ? {
                photo: video.id,
                src: recipeVideoFileSrc(video.filename),
                kind: EditorMediaKind.VIDEO,
              }
            : {
                photo: video.id,
                src: video.thumbnailUrl ?? "",
                kind: EditorMediaKind.EMBED,
              },
        ),
      ]
    : [
        ...pending.map((image) => ({
          photo: image.filename,
          src: image.url,
          kind: EditorMediaKind.PHOTO,
        })),
        ...pendingVideos.map((video) => ({
          photo: video.filename,
          src: video.url,
          kind: EditorMediaKind.VIDEO,
        })),
        ...pendingEmbeds.map((embed) => ({
          photo: embed.url,
          src: embed.thumbnailUrl ?? "",
          kind: EditorMediaKind.EMBED,
        })),
      ];

  const savedLabel = draft.lastSavedAt
    ? "Draft saved on this device"
    : hasUnsavedWork
      ? "Unsaved changes"
      : null;

  return (
    <FormProvider {...form}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        noValidate
        className="space-y-5"
      >
        <div
          ref={barRef}
          className="sticky top-0 z-30 -mx-5 flex flex-wrap items-center gap-3 bg-background/95 px-5 py-3 backdrop-blur lg:-mx-9 lg:px-9"
        >
          {recipe ? (
            <Link
              href={`/recipes/${recipe.slug}`}
              className="inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
            >
              <ArrowLeft className="size-4" />
              Back to recipe
            </Link>
          ) : (
            onStartOver && (
              <button
                type="button"
                onClick={onStartOver}
                className="inline-flex items-center gap-1.5 rounded-sm text-sm font-semibold outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                <ArrowLeft className="size-4" />
                Start over
              </button>
            )
          )}
          <div className="ml-auto flex items-center gap-3">
            {savedSourceUrl && (
              <Button
                type="button"
                variant={ButtonVariant.OUTLINE}
                onClick={() => setRefreshOpen(true)}
              >
                <RefreshCw />
                <span className="sr-only sm:not-sr-only">
                  Update from source
                </span>
              </Button>
            )}
            {savedLabel && (
              <span
                className="hidden text-meta font-normal text-muted-foreground sm:inline"
                aria-live="polite"
              >
                {savedLabel}
              </span>
            )}
            <Button type="submit" size="lg" disabled={isSaving}>
              {isSaving
                ? "Saving…"
                : mode === RecipeEditorMode.CREATE
                  ? "Save recipe"
                  : "Save changes"}
            </Button>
          </div>
          {saveError && (
            <div
              role="alert"
              className="flex w-full flex-wrap items-center gap-3 rounded-control bg-destructive/10 px-4 py-3 text-destructive"
            >
              <p className="min-w-0 flex-1 basis-64">{saveError}</p>
              <Button type="submit" size="sm" disabled={isSaving}>
                Try again
              </Button>
              {savedWithoutMedia && (
                <Button
                  type="button"
                  size="sm"
                  variant={ButtonVariant.GHOST}
                  disabled={isSaving}
                  onClick={() => openRecipe(savedWithoutMedia)}
                >
                  Open recipe
                </Button>
              )}
            </div>
          )}
          <EditorSectionJump sectionsWithErrors={errorSections} />
        </div>

        {notice && (
          <p className="rounded-control bg-accent px-4 py-3 text-accent-foreground">
            {notice}
          </p>
        )}

        {draft.savedDraft && (
          <EditorDraftBanner
            draft={draft.savedDraft}
            outdated={isDraftOutdated(
              draft.savedDraft,
              recipe?.updatedAt ?? null,
            )}
            onRestore={restoreDraft}
            onDiscard={draft.discard}
          />
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[200px_1fr]">
          <EditorSectionNav sectionsWithErrors={errorSections} />
          <div className="min-w-0 space-y-5">
            <EditorBasics />
            <EditorIngredients
              sectionError={sectionErrors[EditorSection.INGREDIENTS] ?? null}
              recipeId={recipe?.id ?? null}
            />
            <EditorMethod
              sectionError={sectionErrors[EditorSection.METHOD] ?? null}
              photos={photoRefs}
            />
            <EditorPhotos
              recipeId={recipe?.id ?? null}
              title={values.title}
              images={images}
              onImagesChange={setImages}
              pending={pending}
              onPendingChange={setPending}
              suggestions={photoSuggestions}
              videos={videos}
              onVideosChange={setVideos}
              pendingVideos={pendingVideos}
              onPendingVideosChange={setPendingVideos}
              videoSuggestions={videoSuggestions}
              pendingEmbeds={pendingEmbeds}
              onPendingEmbedsChange={setPendingEmbeds}
              embedSuggestions={embedSuggestions}
            />
            <EditorNutrition />
            <EditorDetails automaticSwatch={automaticSwatch} />
            <EditorSharing />
            <div className="flex justify-end">
              <Button type="submit" size="lg" disabled={isSaving}>
                {isSaving
                  ? "Saving…"
                  : mode === RecipeEditorMode.CREATE
                    ? "Save recipe"
                    : "Save changes"}
              </Button>
            </div>
          </div>
        </div>
      </form>
      <RecipeConflictDialog
        open={conflict !== null}
        afterLostSave={lostSave}
        onOpenChange={(open) => {
          if (!open) setConflict(null);
        }}
        onOpenLatest={openLatest}
        onSaveAnyway={() => {
          const newer = conflict?.updatedAt ?? null;
          setConflict(null);
          save(newer);
        }}
      />
      {savedSourceUrl && (
        <RecipeRefreshDialog
          open={refreshOpen}
          onOpenChange={setRefreshOpen}
          sourceUrl={savedSourceUrl}
          getValues={form.getValues}
          onApply={(next) => {
            form.reset(next, { keepDefaultValues: true });
            toast.success("Changes brought in. Check them, then save.");
          }}
        />
      )}
    </FormProvider>
  );
}
