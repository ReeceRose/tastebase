import { MeasurementUnit } from "@/lib/types";
import type { ComparableAmount } from "@/lib/types/recipe-compare-types";
import type { ShoppingSource } from "@/lib/types/shopping-list-types";
import {
  displayIngredientAmount,
  matchUnitToAmount,
} from "@/lib/utils/ingredient-scaling";
import { parseQuantity, parseRange } from "@/lib/utils/quantity-parsing";
import { comparableAmount } from "@/lib/utils/recipe-compare";
import { formatAmount, normalizeUnit } from "@/lib/utils/unit-conversions";

const GRAMS: Record<string, number> = { g: 1, kg: 1000, oz: 28.35, lb: 453.6 };
const MILLILITRES: Record<string, number> = {
  tsp: 5,
  tbsp: 15,
  "fl oz": 30,
  cup: 250,
  pt: 500,
  qt: 1000,
  gal: 4000,
  ml: 1,
  l: 1000,
};

const COUNT_NOUNS: Record<string, string> = {
  clove: "cloves",
  head: "heads",
  bunch: "bunches",
  sprig: "sprigs",
  can: "cans",
  tin: "tins",
  jar: "jars",
  stalk: "stalks",
  sheet: "sheets",
  slice: "slices",
  stick: "sticks",
  package: "packages",
  packet: "packets",
  bag: "bags",
  lemon: "lemons",
  lime: "limes",
  orange: "oranges",
};

const UNIT_IN_NAME =
  /^(?:(?:(?:lightly|firmly|loosely|tightly|well)[- ])?packed\s+|heaping\s+|level\s+)?(cups?|tablespoons?|teaspoons?|tbsp|tsp|ounces?|oz|pounds?|lbs?|grams?|g)\s+(?=\S)/i;
const FRUIT_PART =
  /^(?:the\s+)?(?:juice|zest|juice and zest|zest and juice)\s+of\s+(?:(an?|one|half an?|\d[\d/.\s]*|[½⅓¼¾])\s+)?(lemon|lime|orange)s?\b/i;

function fruitCount(word: string | null): string {
  const lower = word?.trim().toLowerCase() ?? "";
  if (!lower || lower === "a" || lower === "an" || lower === "one") return "1";
  if (lower.startsWith("half")) return "1/2";
  return lower;
}

// Older imports left the unit in the name ("1" of "packed cups basil"), and
// "juice of 1 lemon" has its amount in the name: both still add up
function tidySource(source: ShoppingSource): ShoppingSource {
  const name = source.name.trim();
  if (!source.unit?.trim() && source.amount?.trim()) {
    const unit = name.match(UNIT_IN_NAME);
    if (unit) {
      return { ...source, unit: unit[1], name: name.slice(unit[0].length) };
    }
  }
  if (!source.amount?.trim()) {
    const fruit = name.match(FRUIT_PART);
    if (fruit) {
      return {
        ...source,
        amount: fruitCount(fruit[1] ?? null),
        unit: fruit[2].toLowerCase(),
      };
    }
  }
  return source;
}

const SIZE_WORDS = new Set([
  "small",
  "medium",
  "large",
  "extra-large",
  "jumbo",
  "big",
  "whole",
]);

interface Measured {
  source: ShoppingSource;
  amount: ComparableAmount;
}

enum Dimension {
  WEIGHT = "weight",
  VOLUME = "volume",
}

function rounded(value: number, step: number): string {
  if (value < step) return formatAmount(value);
  return formatAmount(Math.round(value / step) * step);
}

function decimal(value: number, places: number): string {
  return Number(value.toFixed(places)).toString();
}

function withUnit(amount: string, unit: string): string {
  return `${amount} ${matchUnitToAmount(amount, unit)}`;
}

function formatWeight(grams: number, system: MeasurementUnit): string {
  if (system === MeasurementUnit.IMPERIAL) {
    return grams < GRAMS.lb
      ? `${rounded(grams / GRAMS.oz, 0.25)} oz`
      : `${rounded(grams / GRAMS.lb, 0.25)} lb`;
  }
  if (grams >= 1000) return `${decimal(grams / 1000, 2)} kg`;
  return `${decimal(grams, grams < 10 ? 1 : 0)} g`;
}

function formatVolume(millilitres: number, system: MeasurementUnit): string {
  if (system === MeasurementUnit.IMPERIAL) {
    if (millilitres < MILLILITRES.tbsp) {
      return withUnit(rounded(millilitres / MILLILITRES.tsp, 0.25), "tsp");
    }
    if (millilitres < MILLILITRES.cup / 4) {
      return withUnit(rounded(millilitres / MILLILITRES.tbsp, 0.5), "tbsp");
    }
    return withUnit(rounded(millilitres / MILLILITRES.cup, 0.25), "cup");
  }
  if (millilitres >= 1000) return `${decimal(millilitres / 1000, 2)} l`;
  return `${decimal(millilitres, millilitres < 10 ? 1 : 0)} ml`;
}

function baseValue(item: Measured, dimension: Dimension): number {
  return (
    (dimension === Dimension.WEIGHT
      ? item.amount.weight
      : item.amount.volume) ?? 0
  );
}

function measureText(
  items: Measured[],
  dimension: Dimension,
  system: MeasurementUnit,
): string {
  const total = items.reduce(
    (sum, item) => sum + baseValue(item, dimension),
    0,
  );
  const units = new Set(
    items.map((item) => normalizeUnit(item.source.unit ?? "")),
  );
  const [unit] = [...units];
  const perUnit =
    dimension === Dimension.WEIGHT && GRAMS[unit]
      ? GRAMS[unit]
      : dimension === Dimension.VOLUME
        ? MILLILITRES[unit]
        : null;

  if (units.size === 1 && perUnit) {
    const shown = displayIngredientAmount(
      formatAmount(total / perUnit),
      items[0].source.unit,
      1,
      system,
    );
    return [shown.amount, shown.unit].filter(Boolean).join(" ");
  }
  return dimension === Dimension.WEIGHT
    ? formatWeight(total, system)
    : formatVolume(total, system);
}

// The kind of unit the dish's own line shows: "⅓ cup flour (40 g)" shows
// grams to a metric reader, so its total should be grams too
interface ShownMeasure {
  dimension: Dimension | null;
  grams: number | null;
}

function shownMeasure(item: Measured, system: MeasurementUnit): ShownMeasure {
  const { source } = item;
  const shown = displayIngredientAmount(
    source.amount,
    source.unit,
    source.factor,
    system,
    source.name,
  );
  const unit = normalizeUnit(shown.unit);
  const range = parseRange(shown.amount);
  const quantity = range
    ? (range.low + range.high) / 2
    : parseQuantity(shown.amount);
  if (GRAMS[unit]) {
    return {
      dimension: Dimension.WEIGHT,
      grams: quantity === null ? null : quantity * GRAMS[unit],
    };
  }
  return {
    dimension: MILLILITRES[unit] ? Dimension.VOLUME : null,
    grams: null,
  };
}

function measuredPieces(
  measured: Measured[],
  system: MeasurementUnit,
): string[] {
  if (measured.length === 0) return [];
  const shown = measured.map((item) => shownMeasure(item, system));
  if (shown.every((measure) => measure.grams !== null)) {
    const grams = shown.reduce((sum, measure) => sum + (measure.grams ?? 0), 0);
    return [formatWeight(grams, system)];
  }
  if (measured.every((item) => item.amount.weight !== null)) {
    const sameVolumeUnit =
      measured.every((item) => item.amount.volume !== null) &&
      new Set(measured.map((item) => normalizeUnit(item.source.unit ?? "")))
        .size === 1;
    return [
      measureText(
        measured,
        sameVolumeUnit ? Dimension.VOLUME : Dimension.WEIGHT,
        system,
      ),
    ];
  }
  const weights = measured.filter((item) => item.amount.volume === null);
  const volumes = measured.filter((item) => item.amount.volume !== null);
  return [
    ...(weights.length > 0
      ? [measureText(weights, Dimension.WEIGHT, system)]
      : []),
    ...(volumes.length > 0
      ? [measureText(volumes, Dimension.VOLUME, system)]
      : []),
  ];
}

function countNoun(word: string): string | null {
  const lower = word.toLowerCase();
  const found = Object.entries(COUNT_NOUNS).find(
    ([single, plural]) => lower === single || lower === plural,
  );
  return found ? found[0] : null;
}

// What a count is of: the unit, or for "3 medium cloves garlic" with
// "medium" as its unit, the noun in the name
function countUnitFor(source: ShoppingSource, fallback: string): string {
  const unit = source.unit?.trim() ?? "";
  const fromUnit = countNoun(unit);
  if (fromUnit) return fromUnit;
  if (unit && !SIZE_WORDS.has(unit.toLowerCase())) return fallback;
  const fromName = source.name
    .split(/[^a-zA-Z]+/)
    .map(countNoun)
    .find((noun) => noun !== null);
  return fromName ?? "";
}

// Things are bought whole, so 5 ⅓ egg yolks means 6
function countPieces(counts: Map<string, Measured[]>): string[] {
  return [...counts.entries()].map(([unit, items]) => {
    const total = items.reduce(
      (sum, item) => sum + (item.amount.count ?? 0),
      0,
    );
    const amount = String(Math.max(1, Math.ceil(total - 0.001)));
    if (!unit) return amount;
    const plural = COUNT_NOUNS[unit];
    if (plural) return `${amount} ${amount === "1" ? unit : plural}`;
    return withUnit(amount, items[0].source.unit?.trim() ?? unit);
  });
}

function asWritten(source: ShoppingSource, system: MeasurementUnit): string {
  const shown = displayIngredientAmount(
    source.amount,
    source.unit,
    source.factor,
    system,
    source.name,
  );
  return [shown.amount, shown.unit].filter(Boolean).join(" ");
}

// "385 ml + 2 + to taste": what to buy, adding up whatever adds up
export function shoppingTotal(
  written: ShoppingSource[],
  system: MeasurementUnit,
): string {
  const sources = written.map(tidySource);
  const measured: Measured[] = [];
  const counts = new Map<string, Measured[]>();
  const unmeasured = new Set<string>();

  for (const source of sources) {
    const amount = comparableAmount(
      source.amount,
      source.unit,
      source.name,
      source.factor,
    );
    if (sources.length === 1 && amount?.count === null) {
      return asWritten(source, system);
    }
    if (!amount) {
      const text = [source.amount?.trim(), source.unit?.trim()]
        .filter(Boolean)
        .join(" ");
      if (text) unmeasured.add(text.toLowerCase());
      continue;
    }
    if (amount.count !== null) {
      const unit = countUnitFor(source, amount.countUnit);
      const group = counts.get(unit) ?? [];
      group.push({ source, amount });
      counts.set(unit, group);
      continue;
    }
    measured.push({ source, amount });
  }

  return [
    ...measuredPieces(measured, system),
    ...countPieces(counts),
    ...unmeasured,
  ].join(" + ");
}
