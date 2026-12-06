import { VideoEmbedStatus } from "@/lib/types";
import { videoWatchUrl } from "@/lib/utils/video-embed";

const REQUEST_TIMEOUT_MS = 8000;
const USER_AGENT =
  "Mozilla/5.0 (compatible; Tastebase/1.0; self-hosted recipe manager)";
// Vimeo's oEmbed thumbnails are tiny; its image server makes any size.
const VIMEO_THUMBNAIL_SIZE = /-d_\d+x\d+/;

export interface VideoEmbedDetails {
  title: string | null;
  durationSeconds: number | null;
  thumbnailUrl: string | null;
}

export interface VideoEmbedCheck {
  status: VideoEmbedStatus;
  details: VideoEmbedDetails | null;
}

type OEmbedField = string | number | boolean | null;
type OEmbedResponse = Record<string, OEmbedField>;

const UNKNOWN: VideoEmbedCheck = {
  status: VideoEmbedStatus.UNKNOWN,
  details: null,
};

function oEmbedAddress(watchUrl: string): string | null {
  const host = new URL(watchUrl).hostname;
  const encoded = encodeURIComponent(watchUrl);
  if (host.endsWith("youtube.com")) {
    return `https://www.youtube.com/oembed?format=json&url=${encoded}`;
  }
  if (host.endsWith("vimeo.com")) {
    return `https://vimeo.com/api/oembed.json?url=${encoded}`;
  }
  return null;
}

function largerThumbnail(url: OEmbedField): string | null {
  if (typeof url !== "string" || !url.startsWith("https://")) return null;
  return url.includes("vimeocdn.com")
    ? url.replace(VIMEO_THUMBNAIL_SIZE, "-d_640x360")
    : url;
}

// Both sites answer 404 for a deleted video, and 401 or 403 for one that is
// private or won't play on other sites. All of those can't be watched here.
function isGone(status: number): boolean {
  return status === 400 || status === 401 || status === 403 || status === 404;
}

// Asks YouTube or Vimeo whether a video still plays when embedded, and for
// its title, length and thumbnail. Network trouble gives UNKNOWN, never GONE,
// so a video isn't hidden because a site was slow to answer.
export async function checkVideoEmbed(url: string): Promise<VideoEmbedCheck> {
  const watchUrl = videoWatchUrl(url);
  const address = watchUrl ? oEmbedAddress(watchUrl) : null;
  if (!address) return UNKNOWN;

  const response = await fetch(address, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
  }).catch(() => null);
  if (!response) return UNKNOWN;
  if (isGone(response.status)) {
    return { status: VideoEmbedStatus.GONE, details: null };
  }
  if (!response.ok) return UNKNOWN;

  const body = (await response
    .json()
    .catch(() => null)) as OEmbedResponse | null;
  if (!body || typeof body !== "object") return UNKNOWN;
  return {
    status: VideoEmbedStatus.AVAILABLE,
    details: {
      title: typeof body.title === "string" ? body.title.slice(0, 200) : null,
      durationSeconds:
        typeof body.duration === "number" && body.duration > 0
          ? Math.round(body.duration)
          : null,
      thumbnailUrl: largerThumbnail(body.thumbnail_url),
    },
  };
}
