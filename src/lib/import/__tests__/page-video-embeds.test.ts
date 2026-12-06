import { describe, expect, it } from "vitest";
import { findPageVideoEmbeds } from "@/lib/import/page-video-embeds";
import { matchVideoEmbeds } from "@/lib/import/step-photos";
import type { ParsedInstruction } from "@/lib/types/import-types";

const PAGE_URL = "https://www.example.com/recipes/focaccia";

function steps(...texts: string[]): ParsedInstruction[] {
  return texts.map((instruction, index) => ({
    step: index + 1,
    instruction,
    timeMinutes: null,
    temperature: null,
    groupName: null,
  }));
}

describe("findPageVideoEmbeds", () => {
  it("finds players in step list items, including ones a site wraps", () => {
    const html = `
      <ol>
        <li><p>Mix the flour, salt and yeast in a large bowl.</p></li>
        <li><p>Press your fingertips into the dough to make dimples.</p>
          <div class="embedded-entity">
            <iframe src="/media/oembed?url=https%3A//vimeo.com/1032505149&amp;max_width=854&amp;hash=abc"></iframe>
          </div>
        </li>
        <li><p>Bake until golden brown, about 25 minutes.</p>
          <iframe data-src="https://www.youtube.com/embed/B3pVIvNtnI8?rel=0"></iframe>
        </li>
      </ol>`;
    expect(findPageVideoEmbeds(html, PAGE_URL)).toEqual([
      {
        url: "https://vimeo.com/1032505149",
        text: "Press your fingertips into the dough to make dimples.",
      },
      {
        url: "https://www.youtube.com/watch?v=B3pVIvNtnI8",
        text: "Bake until golden brown, about 25 minutes.",
      },
    ]);
  });

  it("uses the paragraph before a player outside a list", () => {
    const html = `
      <div><p>Press your fingertips into the dough to make dimples.</p>
      <figure><iframe src="https://player.vimeo.com/video/76979871"></iframe></figure></div>`;
    expect(findPageVideoEmbeds(html, PAGE_URL)).toEqual([
      {
        url: "https://vimeo.com/76979871",
        text: "Press your fingertips into the dough to make dimples.",
      },
    ]);
  });

  it("skips other players and ones with no text around them", () => {
    const html = `
      <iframe src="https://www.youtube.com/embed/B3pVIvNtnI8"></iframe>
      <ol><li>Stir well until everything comes together.
        <iframe src="https://cdn.jwplayer.com/players/abc.html"></iframe></li></ol>`;
    expect(findPageVideoEmbeds(html, PAGE_URL)).toEqual([]);
  });
});

describe("matchVideoEmbeds", () => {
  it("keeps only players beside a step", () => {
    const instructions = steps(
      "Mix the flour, salt and yeast in a large bowl.",
      "Press your fingertips into the dough to make dimples.",
    );
    expect(
      matchVideoEmbeds(
        [
          {
            url: "https://vimeo.com/1",
            text: "Press your fingertips into the dough to make dimples.",
          },
          {
            url: "https://vimeo.com/2",
            text: "Subscribe to our channel for more baking videos!",
          },
        ],
        instructions,
      ),
    ).toEqual([
      {
        url: "https://vimeo.com/1",
        title: null,
        durationSeconds: null,
        thumbnailUrl: null,
        stepNumber: 2,
      },
    ]);
  });
});
