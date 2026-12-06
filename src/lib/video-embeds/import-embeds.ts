import { VideoEmbedStatus } from "@/lib/types";
import type { RecipeImportResult } from "@/lib/types/import-types";
import { mapWithLimit } from "@/lib/utils/map-with-limit";
import { checkVideoEmbed } from "@/lib/video-embeds/check-embed";

const CHECK_CONCURRENCY = 4;

// Asks the video site about each player found on the page: gone ones aren't
// offered, and the rest get their title, length and thumbnail.
export async function checkImportedEmbeds(
  result: RecipeImportResult,
): Promise<RecipeImportResult> {
  if (result.videoEmbeds.length === 0) return result;
  const checks = await mapWithLimit(
    result.videoEmbeds,
    CHECK_CONCURRENCY,
    (embed) => checkVideoEmbed(embed.url),
  );
  const videoEmbeds = result.videoEmbeds.flatMap((embed, index) => {
    const check = checks[index];
    if (check.status === VideoEmbedStatus.GONE) return [];
    return [{ ...embed, ...check.details }];
  });
  return { ...result, videoEmbeds };
}
