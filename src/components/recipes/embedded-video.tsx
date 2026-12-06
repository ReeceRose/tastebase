"use client";

import { Play } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { videoPlayerUrl, videoSiteName } from "@/lib/utils/video-embed";

interface EmbeddedVideoFrameProps {
  url: string;
  title: string;
  autoPlay: boolean;
  className?: string;
}

interface EmbeddedVideoProps {
  url: string;
  title: string;
  thumbnailUrl: string | null;
  className?: string;
}

export function EmbeddedVideoFrame({
  url,
  title,
  autoPlay,
  className,
}: EmbeddedVideoFrameProps) {
  const src = videoPlayerUrl(url, autoPlay);
  if (!src) return null;
  return (
    <div
      className={cn(
        "aspect-video w-full overflow-hidden rounded-control bg-black",
        className,
      )}
    >
      <iframe
        src={src}
        title={title}
        allow="autoplay; fullscreen; picture-in-picture; encrypted-media; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        className="size-full border-0"
      />
    </div>
  );
}

// Shows the thumbnail until someone presses play, so a page of steps doesn't
// load a YouTube or Vimeo player for every video.
export function EmbeddedVideo({
  url,
  title,
  thumbnailUrl,
  className,
}: EmbeddedVideoProps) {
  const [playing, setPlaying] = useState(false);
  if (playing) {
    return (
      <EmbeddedVideoFrame
        url={url}
        title={title}
        autoPlay
        className={className}
      />
    );
  }
  const site = videoSiteName(url) ?? "the video site";

  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={`Play ${title} from ${site}`}
      className={cn(
        "group relative block aspect-video w-full overflow-hidden rounded-control bg-muted outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
        className,
      )}
    >
      {thumbnailUrl && (
        <Image
          src={thumbnailUrl}
          alt=""
          fill
          sizes="(min-width: 640px) 50vw, 100vw"
          className="object-cover"
          unoptimized
        />
      )}
      <span className="absolute inset-0 grid place-items-center">
        <span className="grid size-12 place-items-center rounded-full bg-white/90 text-ink-fixed transition-transform group-hover:scale-105">
          <Play className="size-5" />
        </span>
      </span>
      <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2.5 py-0.5 text-caption text-ink-fixed">
        {site}
      </span>
    </button>
  );
}
