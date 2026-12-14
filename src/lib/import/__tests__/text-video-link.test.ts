import { describe, expect, it } from "vitest";
import { pluckVideoLink } from "@/lib/import/text-video-link";

const WATCH = "https://www.youtube.com/watch?v=gTgu-myoaeI";

describe("pluckVideoLink", () => {
  it.each([
    ["Based on https://www.youtube.com/watch?v=gTgu-myoaeI"],
    ["Video: https://youtu.be/gTgu-myoaeI"],
    ["- https://m.youtube.com/watch?v=gTgu-myoaeI&t=30s"],
    ["Watch it here (youtube.com/shorts/gTgu-myoaeI)."],
    ["[Video](https://www.youtube.com/watch?v=gTgu-myoaeI)"],
  ])("takes the link and its lead-in out of %s", (line) => {
    expect(pluckVideoLink(`Notes\nServe cold.\n${line}`)).toEqual({
      text: "Notes\nServe cold.",
      videoLink: WATCH,
    });
  });

  it("keeps the rest of a longer line", () => {
    expect(
      pluckVideoLink(
        "Adapted from Ethan Chlebowski's video https://youtu.be/gTgu-myoaeI with less sugar",
      ),
    ).toEqual({
      text: "Adapted from Ethan Chlebowski's video with less sugar",
      videoLink: WATCH,
    });
  });

  it("tidies the punctuation the link leaves behind", () => {
    expect(
      pluckVideoLink("Adapted from his weeknight video (youtu.be/gTgu-myoaeI).")
        .text,
    ).toBe("Adapted from his weeknight video.");
  });

  it("reads Vimeo links", () => {
    expect(pluckVideoLink("Video: https://vimeo.com/76979871").videoLink).toBe(
      "https://vimeo.com/76979871",
    );
  });

  it("keeps a second, different video in the text", () => {
    const { text, videoLink } = pluckVideoLink(
      `Video: ${WATCH}\nAlso see https://youtu.be/dQw4w9WgXcQ`,
    );
    expect(videoLink).toBe(WATCH);
    expect(text).toBe("Also see https://youtu.be/dQw4w9WgXcQ");
  });

  it("leaves other links and channel pages alone", () => {
    const text =
      "From https://smittenkitchen.com/2024/pots-de-creme\nhttps://www.youtube.com/@somechannel";
    expect(pluckVideoLink(text)).toEqual({ text, videoLink: null });
  });
});
