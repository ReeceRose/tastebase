import * as cheerio from "cheerio";
import type { PageVideoEmbed } from "@/lib/types/import-types";
import { videoWatchUrl } from "@/lib/utils/video-embed";

const LAZY_SOURCES = ["src", "data-src", "data-lazy-src"];
const MIN_CONTEXT_LENGTH = 20;
const MAX_ANCESTORS = 4;

function absolute(value: string, pageUrl: string): URL | null {
  try {
    return new URL(value, pageUrl);
  } catch {
    return null;
  }
}

// A player's address can be YouTube's or Vimeo's own, or the site's player
// wrapped around one (King Arthur's /media/oembed?url=https://vimeo.com/…).
function embeddedWatchUrl(src: string, pageUrl: string): string | null {
  const url = absolute(src, pageUrl);
  if (!url) return null;
  const direct = videoWatchUrl(url.toString());
  if (direct) return direct;
  for (const value of url.searchParams.values()) {
    const wrapped = videoWatchUrl(value);
    if (wrapped) return wrapped;
  }
  return null;
}

function squash(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

// YouTube and Vimeo players on the page, with the text around each so they
// can be matched to the steps. Players that aren't beside any text are left
// out, since they're usually unrelated videos elsewhere on the page.
export function findPageVideoEmbeds(
  html: string,
  pageUrl: string,
): PageVideoEmbed[] {
  const $ = cheerio.load(html);
  const seen = new Set<string>();
  const embeds: PageVideoEmbed[] = [];
  $("iframe").each((_, frame) => {
    const player = $(frame);
    const src = LAZY_SOURCES.map((name) => player.attr(name)).find(Boolean);
    const url = src ? embeddedWatchUrl(src, pageUrl) : null;
    if (!url || seen.has(url)) return;

    // The text a player sits with: its list item when the steps are a list,
    // or otherwise the paragraph just before it.
    let text = squash(player.closest("li").text());
    let node = player;
    for (let depth = 0; !text && depth < MAX_ANCESTORS; depth++) {
      const before = squash(node.prevAll().first().text());
      if (before.length >= MIN_CONTEXT_LENGTH) text = before;
      node = node.parent();
    }
    if (!text) return;
    seen.add(url);
    embeds.push({ url, text });
  });
  return embeds;
}
