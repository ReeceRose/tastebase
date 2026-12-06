const YOUTUBE_ID = /^[\w-]{11}$/;
const VIMEO_ID = /^\d+$/;
const VIMEO_HASH = /^[\da-f]{6,}$/i;

interface VimeoVideo {
  id: string;
  hash: string | null;
}

function parseUrl(value: string): URL | null {
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

function youtubeId(url: URL): string | null {
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, "");
  if (host === "youtu.be") {
    const id = url.pathname.split("/")[1] ?? "";
    return YOUTUBE_ID.test(id) ? id : null;
  }
  if (host !== "youtube.com" && host !== "youtube-nocookie.com") return null;

  const fromQuery = url.searchParams.get("v");
  if (fromQuery && YOUTUBE_ID.test(fromQuery)) return fromQuery;

  const [, kind, id] = url.pathname.split("/");
  if (["embed", "shorts", "live", "v"].includes(kind ?? "") && id) {
    return YOUTUBE_ID.test(id) ? id : null;
  }
  return null;
}

function youtubeStart(url: URL): number | null {
  const raw = url.searchParams.get("t") ?? url.searchParams.get("start");
  if (!raw) return null;
  const match = raw.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  if (!match) return null;
  const [, h, m, s] = match;
  const seconds =
    parseInt(h ?? "0", 10) * 3600 +
    parseInt(m ?? "0", 10) * 60 +
    parseInt(s ?? "0", 10);
  return seconds > 0 ? seconds : null;
}

// Unlisted Vimeo videos only play with their hash, which comes after the id
// in a page address (vimeo.com/123/abc) and as ?h= in a player address.
function vimeoVideo(url: URL): VimeoVideo | null {
  const host = url.hostname.replace(/^www\./, "");
  if (host !== "vimeo.com" && host !== "player.vimeo.com") return null;
  const parts = url.pathname.split("/").filter(Boolean);
  const index = parts.findIndex((part) => VIMEO_ID.test(part));
  if (index < 0) return null;
  const hash = url.searchParams.get("h") ?? parts[index + 1] ?? null;
  return {
    id: parts[index],
    hash: hash && VIMEO_HASH.test(hash) ? hash : null,
  };
}

export function videoEmbedUrl(value: string | null): string | null {
  return videoPlayerUrl(value, false);
}

// The player address for an embedded video, optionally set to start playing
// as soon as it loads, for players shown after someone presses play.
export function videoPlayerUrl(
  value: string | null,
  autoplay: boolean,
): string | null {
  if (!value) return null;
  const url = parseUrl(value);
  if (!url) return null;

  const youtube = youtubeId(url);
  if (youtube) {
    const query = new URLSearchParams();
    const start = youtubeStart(url);
    if (start) query.set("start", String(start));
    if (autoplay) query.set("autoplay", "1");
    const search = query.size > 0 ? `?${query}` : "";
    return `https://www.youtube-nocookie.com/embed/${youtube}${search}`;
  }

  const vimeo = vimeoVideo(url);
  if (!vimeo) return null;
  const query = new URLSearchParams();
  if (vimeo.hash) query.set("h", vimeo.hash);
  if (autoplay) query.set("autoplay", "1");
  const search = query.size > 0 ? `?${query}` : "";
  return `https://player.vimeo.com/video/${vimeo.id}${search}`;
}

export function safeVideoLink(value: string | null): string | null {
  if (!value) return null;
  return parseUrl(value)?.toString() ?? null;
}

// The page address for a video Tastebase can embed, so a link saved from an
// embedded player opens normally.
export function videoWatchUrl(value: string | null): string | null {
  if (!value) return null;
  const url = parseUrl(value);
  if (!url) return null;

  const youtube = youtubeId(url);
  if (youtube) return `https://www.youtube.com/watch?v=${youtube}`;

  const vimeo = vimeoVideo(url);
  if (!vimeo) return null;
  return vimeo.hash
    ? `https://vimeo.com/${vimeo.id}/${vimeo.hash}`
    : `https://vimeo.com/${vimeo.id}`;
}

const THUMBNAIL_HOSTS = new Set(["i.ytimg.com", "i.vimeocdn.com"]);

// Thumbnails are shown straight from the video site, so only its own image
// servers are trusted.
export function safeVideoThumbnail(value: string | null): string | null {
  if (!value) return null;
  const url = parseUrl(value);
  return url?.protocol === "https:" && THUMBNAIL_HOSTS.has(url.hostname)
    ? url.toString()
    : null;
}

export function videoSiteName(value: string | null): string | null {
  if (!value) return null;
  const url = parseUrl(value);
  if (!url) return null;
  if (youtubeId(url)) return "YouTube";
  return vimeoVideo(url) ? "Vimeo" : null;
}
