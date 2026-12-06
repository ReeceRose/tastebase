"use client";

import { Play, Plus } from "lucide-react";
import Image from "next/image";
import type { VideoPreview } from "@/components/modals/video-preview-dialog";
import { Button } from "@/components/ui/button";
import { ButtonVariant } from "@/lib/types";
import type { ImportedVideoEmbed } from "@/lib/types/import-types";
import { formatVideoDuration } from "@/lib/utils/recipe-videos";
import { videoSiteName } from "@/lib/utils/video-embed";

interface EditorVideoEmbedSuggestionsProps {
  suggestions: ImportedVideoEmbed[];
  addedUrls: Set<string>;
  onAdd: (suggestions: ImportedVideoEmbed[]) => void;
  onPreview: (preview: VideoPreview) => void;
}

function suggestionLabel(embed: ImportedVideoEmbed): string {
  const parts = [
    embed.stepNumber ? `Step ${embed.stepNumber}` : "Whole recipe",
    formatVideoDuration(embed.durationSeconds),
  ];
  return parts.filter(Boolean).join(" · ");
}

export function EditorVideoEmbedSuggestions({
  suggestions,
  addedUrls,
  onAdd,
  onPreview,
}: EditorVideoEmbedSuggestionsProps) {
  const visible = suggestions.filter((embed) => !addedUrls.has(embed.url));
  if (visible.length === 0) return null;
  const sites = [...new Set(visible.map((embed) => videoSiteName(embed.url)))];
  const siteLabel =
    sites.length === 1 && sites[0] ? sites[0] : "the video site";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h4 className="font-semibold">Players on the recipe page</h4>
          <p className="text-meta text-muted-foreground">
            These can&apos;t be saved here. They play from {siteLabel}, and stop
            working if it takes them down.
          </p>
        </div>
        {visible.length > 1 && (
          <Button
            type="button"
            size="sm"
            variant={ButtonVariant.OUTLINE}
            onClick={() => onAdd(visible)}
          >
            <Plus />
            Add all {visible.length}
          </Button>
        )}
      </div>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((embed) => (
          <li key={embed.url} className="space-y-2">
            <div className="relative aspect-video overflow-hidden rounded-control bg-muted">
              {embed.thumbnailUrl && (
                <Image
                  src={embed.thumbnailUrl}
                  alt=""
                  fill
                  sizes="320px"
                  className="object-cover opacity-80"
                  unoptimized
                />
              )}
              <span className="absolute top-2 left-2 rounded-full bg-white/90 px-2.5 py-0.5 text-caption text-ink-fixed">
                {suggestionLabel(embed)}
              </span>
              <button
                type="button"
                onClick={() =>
                  onPreview({
                    src: embed.url,
                    title: embed.title ?? "Video from the recipe page",
                    description: suggestionLabel(embed),
                  })
                }
                aria-label={`Watch ${suggestionLabel(embed)} video`}
                className="absolute right-2 bottom-2 grid size-9 place-items-center rounded-full bg-white/90 text-ink-fixed outline-none hover:bg-white focus-visible:ring-[3px] focus-visible:ring-ring"
              >
                <Play className="size-4" />
              </button>
            </div>
            <Button
              type="button"
              size="sm"
              variant={ButtonVariant.OUTLINE}
              className="w-full"
              onClick={() => onAdd([embed])}
            >
              <Plus />
              Add player
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
