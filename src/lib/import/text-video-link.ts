import { videoWatchUrl } from "@/lib/utils/video-embed";

export interface PluckedVideoLink {
  text: string;
  videoLink: string | null;
}

const VIDEO_URL =
  /(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com|youtu\.be|vimeo\.com)\/[^\s<>"'\]]+/gi;
const TRAILING_PUNCTUATION = /[.,;:!?)]+$/;
const EMPTY_MARKDOWN_LINK = /\[([^\]]*)\]\(\s*\)/g;
const LIST_MARKER = /^(?:[-*•]\s*|\d+[.)]\s+)/;
const MAX_LEAD_IN_WORDS = 3;

function watchUrl(candidate: string): string | null {
  const withScheme = /^https?:\/\//i.test(candidate)
    ? candidate
    : `https://${candidate}`;
  return videoWatchUrl(withScheme);
}

// What's left of a line once its link is gone. "Based on", "Video:" and the
// like only introduced the link, so they go with it.
function withoutLink(line: string, link: string): string | null {
  const rest = line
    .replace(link, "")
    .replace(EMPTY_MARKDOWN_LINK, "$1")
    .replace(/\(\s*\)|\[\s*\]|<\s*>/g, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .trim();
  const words = rest
    .replace(LIST_MARKER, "")
    .replace(/[\s.,;:!?–—-]+$/, "")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length <= MAX_LEAD_IN_WORDS && !/\d/.test(rest)) {
    return null;
  }
  return rest;
}

// Takes the first YouTube or Vimeo link out of pasted recipe text, for the
// recipe's video link. Other links stay where they are.
export function pluckVideoLink(text: string): PluckedVideoLink {
  let videoLink: string | null = null;
  const lines: string[] = [];
  for (const line of text.split("\n")) {
    let kept: string | null = line;
    for (const match of line.matchAll(VIDEO_URL)) {
      const candidate = match[0].replace(TRAILING_PUNCTUATION, "");
      const url = watchUrl(candidate);
      if (!url || (videoLink !== null && url !== videoLink)) continue;
      videoLink = url;
      kept = kept === null ? null : withoutLink(kept, candidate);
    }
    if (kept !== null) lines.push(kept);
  }
  return { text: lines.join("\n"), videoLink };
}
