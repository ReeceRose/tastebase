import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isDarkSwatch, SWATCH_ORDER } from "@/lib/utils/swatches";

const css = readFileSync("src/app/globals.css", "utf8");
const hero = readFileSync("src/components/cards/recipe-hero.tsx", "utf8");

function channels(token: string): number[] {
  const hex = css.match(new RegExp(`--color-swatch-${token}: #(\\w{6})`))?.[1];
  if (!hex) throw new Error(`No colour for ${token}`);
  return [0, 2, 4].map((start) => parseInt(hex.slice(start, start + 2), 16));
}

function luminance(colour: number[]): number {
  const [r, g, b] = colour.map((value) => {
    const part = value / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: number[], b: number[]): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

describe("recipe hero contrast", () => {
  it.each(SWATCH_ORDER)("keeps text and fact labels readable on %s", (name) => {
    const background = channels(name);
    const text = channels(`${name}-fg`);
    const shade = isDarkSwatch(name) ? 0.15 : 0.1;
    const chip = background.map((value) => value * (1 - shade));
    expect(contrast(background, text)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(chip, text)).toBeGreaterThanOrEqual(4.5);
  });

  it("uses those chip shades and never fades its text", () => {
    expect(hero).toContain('dark ? "bg-black/15" : "bg-black/10"');
    expect(hero).not.toMatch(/opacity-/);
  });
});
