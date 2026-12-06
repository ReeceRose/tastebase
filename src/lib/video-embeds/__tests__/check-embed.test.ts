import { afterEach, describe, expect, it, vi } from "vitest";
import { VideoEmbedStatus } from "@/lib/types";
import { checkVideoEmbed } from "@/lib/video-embeds/check-embed";

function answer(status: number, body: object | null) {
  return vi.fn(
    async (_input: string) =>
      new Response(body ? JSON.stringify(body) : "", { status }),
  );
}

describe("checkVideoEmbed", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reads the title, length and a larger Vimeo thumbnail", async () => {
    const fetchMock = answer(200, {
      title: "Focaccia Steps 12",
      duration: 7,
      thumbnail_url:
        "https://i.vimeocdn.com/video/1953440362-abc-d_295x166?region=us",
    });
    vi.stubGlobal("fetch", fetchMock);

    expect(await checkVideoEmbed("https://vimeo.com/1032505149")).toEqual({
      status: VideoEmbedStatus.AVAILABLE,
      details: {
        title: "Focaccia Steps 12",
        durationSeconds: 7,
        thumbnailUrl:
          "https://i.vimeocdn.com/video/1953440362-abc-d_640x360?region=us",
      },
    });
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain(
      "vimeo.com/api/oembed.json",
    );
  });

  it.each([404, 403, 401])("treats HTTP %i as gone", async (status) => {
    vi.stubGlobal("fetch", answer(status, null));
    const check = await checkVideoEmbed(
      "https://www.youtube.com/watch?v=B3pVIvNtnI8",
    );
    expect(check.status).toBe(VideoEmbedStatus.GONE);
  });

  it("doesn't call a video gone when the site can't be reached", async () => {
    vi.stubGlobal("fetch", answer(503, null));
    expect((await checkVideoEmbed("https://vimeo.com/1032505149")).status).toBe(
      VideoEmbedStatus.UNKNOWN,
    );

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline");
      }),
    );
    expect((await checkVideoEmbed("https://vimeo.com/1032505149")).status).toBe(
      VideoEmbedStatus.UNKNOWN,
    );
  });

  it("ignores addresses that aren't YouTube or Vimeo", async () => {
    const fetchMock = answer(200, {});
    vi.stubGlobal("fetch", fetchMock);
    expect((await checkVideoEmbed("https://example.com/v")).status).toBe(
      VideoEmbedStatus.UNKNOWN,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
