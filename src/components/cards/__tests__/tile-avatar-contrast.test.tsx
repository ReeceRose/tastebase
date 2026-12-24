import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RecipeTile } from "@/components/cards/recipe-tile";
import type { RecipeSummary } from "@/lib/types";
import {
  memberRing,
  memberSwatch,
  SWATCH_ORDER,
  swatchClasses,
} from "@/lib/utils/swatches";

const css = readFileSync("src/app/globals.css", "utf8");
const RINGS: Record<string, string> = {
  "ring-white": "ffffff",
  "ring-ink-fixed": "172015",
};

function swatchHex(token: string): string {
  const hex = css.match(new RegExp(`--color-swatch-${token}: #(\\w{6})`))?.[1];
  if (!hex) throw new Error(`No colour for ${token}`);
  return hex;
}

function luminance(hex: string): number {
  const [r, g, b] = [0, 2, 4].map((start) => {
    const part = parseInt(hex.slice(start, start + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

describe("member avatars on recipe tiles", () => {
  it.each(SWATCH_ORDER)("keeps the initial readable on %s", (name) => {
    expect(
      contrast(swatchHex(name), swatchHex(`${name}-fg`)),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it.each(SWATCH_ORDER)("rings the avatar clearly on a %s tile", (name) => {
    const withPhoto = RINGS[memberRing(name, true)];
    const onCircle = RINGS[memberRing(name, false)];
    expect(contrast(withPhoto, swatchHex(name))).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(onCircle, swatchHex(`${name}-deep`)),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it("uses the cook's own colour", () => {
    const recipe = {
      id: "recipe-1",
      slug: "chili",
      title: "Chili",
      swatch: SWATCH_ORDER[0],
      author: { id: "priya", name: "Priya" },
      totalMinutes: 30,
      isPublic: true,
      isFavourite: false,
      heroImage: null,
    } as RecipeSummary;
    const html = renderToStaticMarkup(
      <RecipeTile recipe={recipe} currentUserId="me" />,
    );
    const avatar = html.match(/data-slot="member-avatar"[^>]*/)?.[0];
    expect(avatar).toContain(swatchClasses(memberSwatch("priya")).bg);
    expect(avatar).toContain(memberRing(recipe.swatch, false));
    expect(html).toContain("Added by Priya");
  });
});
