import { describe, expect, it } from "vitest";
import {
  safeVideoLink,
  safeVideoThumbnail,
  videoEmbedUrl,
  videoPlayerUrl,
  videoSiteName,
  videoWatchUrl,
} from "@/lib/utils/video-embed";

describe("videoEmbedUrl", () => {
  it.each([
    [
      "https://www.youtube.com/watch?v=B3pVIvNtnI8",
      "https://www.youtube-nocookie.com/embed/B3pVIvNtnI8",
    ],
    [
      "https://youtu.be/B3pVIvNtnI8?si=abc",
      "https://www.youtube-nocookie.com/embed/B3pVIvNtnI8",
    ],
    [
      "https://m.youtube.com/watch?v=B3pVIvNtnI8&t=1m30s",
      "https://www.youtube-nocookie.com/embed/B3pVIvNtnI8?start=90",
    ],
    [
      "https://www.youtube.com/shorts/B3pVIvNtnI8",
      "https://www.youtube-nocookie.com/embed/B3pVIvNtnI8",
    ],
    [
      "https://www.youtube.com/embed/B3pVIvNtnI8?start=42",
      "https://www.youtube-nocookie.com/embed/B3pVIvNtnI8?start=42",
    ],
    ["https://vimeo.com/76979871", "https://player.vimeo.com/video/76979871"],
    [
      "https://player.vimeo.com/video/76979871",
      "https://player.vimeo.com/video/76979871",
    ],
    [
      "https://vimeo.com/76979871/3a4b5c6d7e",
      "https://player.vimeo.com/video/76979871?h=3a4b5c6d7e",
    ],
    [
      "https://player.vimeo.com/video/76979871?h=3a4b5c6d7e&app_id=122963",
      "https://player.vimeo.com/video/76979871?h=3a4b5c6d7e",
    ],
    [
      "https://vimeo.com/channels/staffpicks/76979871",
      "https://player.vimeo.com/video/76979871",
    ],
  ])("embeds %s", (input, expected) => {
    expect(videoEmbedUrl(input)).toBe(expected);
  });

  it.each([
    null,
    "",
    "not a url",
    "https://www.recipetineats.com/chicken-sharwama-middle-eastern",
    "https://www.youtube.com/c/recipetineats",
    "https://www.youtube.com/watch?v=short",
    "javascript:alert(1)",
  ])("does not embed %s", (input) => {
    expect(videoEmbedUrl(input)).toBeNull();
  });
});

describe("videoPlayerUrl", () => {
  it("starts playing when asked", () => {
    expect(videoPlayerUrl("https://youtu.be/B3pVIvNtnI8?t=90", true)).toBe(
      "https://www.youtube-nocookie.com/embed/B3pVIvNtnI8?start=90&autoplay=1",
    );
    expect(videoPlayerUrl("https://vimeo.com/76979871/3a4b5c6d7e", true)).toBe(
      "https://player.vimeo.com/video/76979871?h=3a4b5c6d7e&autoplay=1",
    );
  });
});

describe("videoSiteName", () => {
  it("names the site a player comes from", () => {
    expect(videoSiteName("https://vimeo.com/76979871")).toBe("Vimeo");
    expect(videoSiteName("https://youtu.be/B3pVIvNtnI8")).toBe("YouTube");
    expect(videoSiteName("https://example.com/video")).toBeNull();
  });
});

describe("safeVideoThumbnail", () => {
  it("only trusts the video sites' image servers", () => {
    expect(safeVideoThumbnail("https://i.vimeocdn.com/video/1-d_640x360")).toBe(
      "https://i.vimeocdn.com/video/1-d_640x360",
    );
    expect(safeVideoThumbnail("https://i.ytimg.com/vi/x/hqdefault.jpg")).toBe(
      "https://i.ytimg.com/vi/x/hqdefault.jpg",
    );
    expect(safeVideoThumbnail("https://evil.example/x.jpg")).toBeNull();
    expect(safeVideoThumbnail("http://i.ytimg.com/vi/x.jpg")).toBeNull();
  });
});

describe("safeVideoLink", () => {
  it("keeps http and https links", () => {
    expect(safeVideoLink("https://www.tiktok.com/@cook/video/1")).toBe(
      "https://www.tiktok.com/@cook/video/1",
    );
  });

  it("drops other schemes", () => {
    expect(safeVideoLink("javascript:alert(1)")).toBeNull();
    expect(safeVideoLink(null)).toBeNull();
  });
});

describe("videoWatchUrl", () => {
  it.each([
    [
      "https://www.youtube.com/embed/dQw4w9WgXcQ?rel=0",
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    ],
    [
      "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    ],
    ["https://player.vimeo.com/video/76979871", "https://vimeo.com/76979871"],
    [
      "https://player.vimeo.com/video/76979871?h=3a4b5c6d7e",
      "https://vimeo.com/76979871/3a4b5c6d7e",
    ],
  ])("turns %s into a watch page", (input, expected) => {
    expect(videoWatchUrl(input)).toBe(expected);
  });

  it("ignores other players", () => {
    expect(
      videoWatchUrl("https://cdn.jwplayer.com/players/abc.html"),
    ).toBeNull();
    expect(videoWatchUrl(null)).toBeNull();
  });
});
