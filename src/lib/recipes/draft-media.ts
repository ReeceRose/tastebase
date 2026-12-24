import type { MediaCheck } from "@/lib/types/recipe-save-types";
import type { PendingMedia } from "@/lib/types/recipe-types";

export function emptyMedia(): PendingMedia {
  return { images: [], videos: [], embeds: [] };
}

export function mediaCount(media: PendingMedia): number {
  return media.images.length + media.videos.length + media.embeds.length;
}

async function isGone(url: string): Promise<boolean> {
  const response = await fetch(url, { method: "HEAD" }).catch(() => null);
  return response?.status === 404;
}

// The server deletes uploads no recipe uses after a while, so an old draft can
// point at files that are gone. Anything that can't be checked is kept.
export async function dropMissingMedia(
  media: PendingMedia,
): Promise<MediaCheck> {
  const files = [...media.images, ...media.videos];
  const gone = await Promise.all(files.map((file) => isGone(file.url)));
  const missing = files
    .filter((_, index) => gone[index])
    .map((file) => file.filename);
  return {
    media: {
      images: media.images.filter((file) => !missing.includes(file.filename)),
      videos: media.videos.filter((file) => !missing.includes(file.filename)),
      embeds: media.embeds,
    },
    missing,
  };
}
