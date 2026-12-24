"use client";

import {
  type Dispatch,
  type SetStateAction,
  useState,
  useTransition,
} from "react";
import { useFormContext } from "react-hook-form";
import { toast } from "sonner";
import { EditorPhotoTagPicker } from "@/components/forms/recipe-editor/editor-photo-tag-picker";
import { EditorVideoEmbedSuggestions } from "@/components/forms/recipe-editor/editor-video-embed-suggestions";
import { EditorVideoSuggestions } from "@/components/forms/recipe-editor/editor-video-suggestions";
import {
  EditorVideoTile,
  type EditorVideoTileData,
} from "@/components/forms/recipe-editor/editor-video-tile";
import { EditorVideoUpload } from "@/components/forms/recipe-editor/editor-video-upload";
import { DeleteMediaDialog } from "@/components/modals/delete-media-dialog";
import {
  type VideoPreview,
  VideoPreviewDialog,
} from "@/components/modals/video-preview-dialog";
import {
  attachVideosToRecipe,
  deleteRecipeVideoAction,
} from "@/lib/server-actions/recipe-video-actions";
import { EditorMediaKind, PhotoRole } from "@/lib/types";
import type {
  ImportedVideo,
  ImportedVideoEmbed,
} from "@/lib/types/import-types";
import type {
  EditorPhotoTag,
  EditorStepOption,
  PendingVideo,
  PendingVideoEmbed,
  RecipeEditorValues,
  RecipeVideo,
} from "@/lib/types/recipe-types";
import { cn } from "@/lib/utils";
import { withPhotoTags } from "@/lib/utils/photo-tags";
import {
  formatVideoDuration,
  isEmbedGone,
  recipeVideoFileSrc,
} from "@/lib/utils/recipe-videos";
import { videoSiteName } from "@/lib/utils/video-embed";

interface EditorVideosProps {
  recipeId: string | null;
  videos: RecipeVideo[];
  onVideosChange: (videos: RecipeVideo[]) => void;
  pending: PendingVideo[];
  onPendingChange: Dispatch<SetStateAction<PendingVideo[]>>;
  suggestions: ImportedVideo[];
  pendingEmbeds: PendingVideoEmbed[];
  onPendingEmbedsChange: Dispatch<SetStateAction<PendingVideoEmbed[]>>;
  embedSuggestions: ImportedVideoEmbed[];
  steps: EditorStepOption[];
  tagsFor: (key: string) => EditorPhotoTag[];
  onTagsChange: (key: string, tags: EditorPhotoTag[]) => void;
}

function savedTile(
  video: RecipeVideo,
  remove: () => void,
): EditorVideoTileData {
  const name = video.title ?? video.originalName ?? "Video";
  const duration = formatVideoDuration(video.durationSeconds);
  if (video.filename) {
    return {
      key: video.id,
      src: recipeVideoFileSrc(video.filename),
      thumbnail: null,
      isEmbed: false,
      badge: duration,
      gone: false,
      name,
      remove,
    };
  }
  const gone = isEmbedGone(video);
  const site = videoSiteName(video.embedUrl) ?? "the video site";
  return {
    key: video.id,
    src: video.embedUrl ?? "",
    thumbnail: video.thumbnailUrl,
    isEmbed: true,
    badge: gone ? `Gone from ${site}` : duration,
    gone,
    name,
    remove,
  };
}

export function EditorVideos({
  recipeId,
  videos,
  onVideosChange,
  pending,
  onPendingChange,
  suggestions,
  pendingEmbeds,
  onPendingEmbedsChange,
  embedSuggestions,
  steps,
  tagsFor,
  onTagsChange,
}: EditorVideosProps) {
  const [isWorking, startWork] = useTransition();
  const [addedByUrl, setAddedByUrl] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<VideoPreview | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { getValues, setValue } = useFormContext<RecipeEditorValues>();
  const [importedStepKeys] = useState(() =>
    (getValues("instructions") ?? []).map((instruction) => instruction.key),
  );

  const pendingFilenames = new Set(pending.map((video) => video.filename));
  const addedUrls = new Set(
    Object.entries(addedByUrl)
      .filter(([, filename]) => pendingFilenames.has(filename))
      .map(([url]) => url),
  );

  const addedEmbedUrls = new Set(pendingEmbeds.map((embed) => embed.url));

  const tagImportedStep = (key: string, stepNumber: number | null) => {
    const stepKey = stepNumber ? importedStepKeys[stepNumber - 1] : null;
    if (!stepKey) return;
    setValue(
      "photoTags",
      withPhotoTags(getValues("photoTags") ?? [], key, [
        { photo: key, role: PhotoRole.STEP, stepKey },
      ]),
      { shouldDirty: true },
    );
  };

  const handleAdded = (suggestion: ImportedVideo, video: PendingVideo) => {
    setAddedByUrl((current) => ({
      ...current,
      [suggestion.url]: video.filename,
    }));
    onPendingChange((current) => [...current, video]);
    tagImportedStep(video.filename, suggestion.stepNumber);
  };

  const handleEmbedsAdded = (added: ImportedVideoEmbed[]) => {
    onPendingEmbedsChange((current) => [
      ...current,
      ...added.map(({ stepNumber: _, ...embed }) => embed),
    ]);
    for (const embed of added) tagImportedStep(embed.url, embed.stepNumber);
  };

  const handleUploaded = async (video: PendingVideo) => {
    if (!recipeId) {
      onPendingChange((current) => [...current, video]);
      return;
    }
    const result = await attachVideosToRecipe({
      recipeId,
      videos: [
        {
          filename: video.filename,
          originalName: video.originalName,
          fileSize: video.fileSize,
          durationSeconds: video.durationSeconds,
          title: video.title,
          stepNumbers: [],
        },
      ],
    }).catch(() => null);
    if (!result?.success) {
      toast.error(result?.error ?? "That video didn't attach. Try again.");
      return;
    }
    onVideosChange([...videos, ...result.data]);
  };

  const removeSaved = (videoId: string) =>
    startWork(async () => {
      const result = await deleteRecipeVideoAction(videoId).catch(() => null);
      if (!result?.success) {
        toast.error(result?.error ?? "That video didn't delete. Try again.");
        return;
      }
      onVideosChange(videos.filter((video) => video.id !== videoId));
    });

  const tiles: EditorVideoTileData[] = recipeId
    ? videos.map((video) => savedTile(video, () => setDeletingId(video.id)))
    : [
        ...pending.map((video) => ({
          key: video.filename,
          src: video.url,
          thumbnail: null,
          isEmbed: false,
          badge: formatVideoDuration(video.durationSeconds),
          gone: false,
          name: video.title ?? video.originalName,
          remove: () =>
            onPendingChange((current) =>
              current.filter((item) => item.filename !== video.filename),
            ),
        })),
        ...pendingEmbeds.map((embed) => ({
          key: embed.url,
          src: embed.url,
          thumbnail: embed.thumbnailUrl,
          isEmbed: true,
          badge: formatVideoDuration(embed.durationSeconds),
          gone: false,
          name: embed.title ?? "Video",
          remove: () =>
            onPendingEmbedsChange((current) =>
              current.filter((item) => item.url !== embed.url),
            ),
        })),
      ];

  const showSuggestions = !recipeId && suggestions.length > 0;

  return (
    <div className="mb-6 space-y-5 border-t border-border pt-5">
      <div>
        <h3 className="font-semibold">Videos</h3>
        <p className="text-meta text-muted-foreground">
          Step videos play on mute beside their step and in cook mode. Use the
          speaker button to hear them. Videos without a step go in the
          recipe&apos;s Video panel. Press play on any video to watch it here.
        </p>
      </div>
      {tiles.length > 0 && (
        <ul
          className={cn(
            "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3",
            isWorking && "opacity-60",
          )}
          aria-busy={isWorking}
        >
          {tiles.map((tile, index) => (
            <EditorVideoTile
              key={tile.key}
              tile={tile}
              number={index + 1}
              onWatch={() =>
                setPreview({
                  src: tile.src,
                  title: tile.name,
                  description: tile.badge,
                })
              }
            >
              <EditorPhotoTagPicker
                photo={tile.key}
                tags={tagsFor(tile.key)}
                steps={steps}
                photoNumber={index + 1}
                onChange={(tags) => onTagsChange(tile.key, tags)}
                forVideo
              />
            </EditorVideoTile>
          ))}
        </ul>
      )}
      <EditorVideoUpload onUploaded={handleUploaded} />
      {showSuggestions && (
        <EditorVideoSuggestions
          suggestions={suggestions}
          addedUrls={addedUrls}
          onAdded={handleAdded}
          onPreview={setPreview}
        />
      )}
      {!recipeId && (
        <EditorVideoEmbedSuggestions
          suggestions={embedSuggestions}
          addedUrls={addedEmbedUrls}
          onAdd={handleEmbedsAdded}
          onPreview={setPreview}
        />
      )}
      <DeleteMediaDialog
        kind={EditorMediaKind.VIDEO}
        open={deletingId !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingId(null);
        }}
        onConfirm={() => {
          if (deletingId) removeSaved(deletingId);
        }}
      />
      <VideoPreviewDialog preview={preview} onClose={() => setPreview(null)} />
    </div>
  );
}
