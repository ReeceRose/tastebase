import { eq } from "drizzle-orm";
import { db } from "@/db";
import { recipeVideos } from "@/db/schema.recipes";
import { createOperationLogger, logError } from "@/lib/logging/logger";
import { VideoEmbedStatus } from "@/lib/types";
import type { RecipeVideo } from "@/lib/types/recipe-types";
import { checkVideoEmbed } from "@/lib/video-embeds/check-embed";

const logger = createOperationLogger("video-embed-recheck");
const RECHECK_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

function isDue(video: RecipeVideo, now: number): boolean {
  if (!video.embedUrl) return false;
  const checkedAt = video.embedCheckedAt?.getTime() ?? 0;
  return now - checkedAt > RECHECK_AFTER_MS;
}

// Embedded players can be taken down at any time, so a recipe's players are
// asked about again when the recipe is viewed, at most once a week each. A
// gone one is hidden from the recipe and flagged in the editor; one that
// comes back is shown again. Runs after the page is sent.
export async function recheckRecipeVideoEmbeds(
  videos: RecipeVideo[],
): Promise<void> {
  const now = Date.now();
  const due = videos.filter((video) => isDue(video, now));
  for (const video of due) {
    try {
      const check = await checkVideoEmbed(video.embedUrl ?? "");
      if (check.status === VideoEmbedStatus.UNKNOWN) continue;
      const gone = check.status === VideoEmbedStatus.GONE;
      await db
        .update(recipeVideos)
        .set({
          embedCheckedAt: new Date(now),
          embedGoneAt: gone ? (video.embedGoneAt ?? new Date(now)) : null,
        })
        .where(eq(recipeVideos.id, video.id));
      if (gone !== (video.embedGoneAt !== null)) {
        logger.info(
          { videoId: video.id, recipeId: video.recipeId, gone },
          "Embedded video availability changed",
        );
      }
    } catch (error) {
      logError(logger, "Failed to recheck embedded video", error, {
        videoId: video.id,
      });
    }
  }
}
