import { EmbeddedVideo } from "@/components/recipes/embedded-video";
import { RecipeVideoPlayer } from "@/components/recipes/recipe-video-player";
import type { RecipeVideo } from "@/lib/types/recipe-types";
import { recipeVideoFileSrc } from "@/lib/utils/recipe-videos";

interface RecipeVideoItemProps {
  video: RecipeVideo;
  title: string;
  clip: boolean;
}

// A saved video file, or a YouTube or Vimeo player for an embedded one.
export function RecipeVideoItem({ video, title, clip }: RecipeVideoItemProps) {
  if (video.filename) {
    return (
      <RecipeVideoPlayer
        src={recipeVideoFileSrc(video.filename)}
        title={title}
        clip={clip}
      />
    );
  }
  if (!video.embedUrl) return null;
  return (
    <EmbeddedVideo
      url={video.embedUrl}
      title={title}
      thumbnailUrl={video.thumbnailUrl}
    />
  );
}
