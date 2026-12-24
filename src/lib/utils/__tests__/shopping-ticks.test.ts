import { describe, expect, it } from "vitest";
import { MeasurementUnit } from "@/lib/types";
import type {
  ShoppingSource,
  ShoppingTick,
} from "@/lib/types/shopping-list-types";
import {
  buildShoppingList,
  EMPTY_SHOPPING_EDITS,
  scaleShoppingSources,
  shoppingNeeds,
} from "@/lib/utils/shopping-list";
import {
  outdatedTickNote,
  parseShoppingTicks,
  SHOPPING_TICKS_MAX_AGE_MS,
  splitShoppingRows,
  toggleShoppingTick,
} from "@/lib/utils/shopping-ticks";

function source(
  name: string,
  amount: string | null,
  unit: string | null,
): ShoppingSource {
  return {
    id: `${name}-${amount}`,
    dishId: "dish",
    dishTitle: "",
    name,
    amount,
    unit,
    notes: null,
    isOptional: false,
    factor: 1,
  };
}

const SOURCES = [
  source("limes", "2", null),
  source("milk", "2", "cups"),
  source("onions", "3", null),
  source("salt", null, null),
];

function list(sources: ShoppingSource[], system = MeasurementUnit.IMPERIAL) {
  return {
    rows: buildShoppingList(sources, EMPTY_SHOPPING_EDITS, system).rows,
    needs: shoppingNeeds(sources, EMPTY_SHOPPING_EDITS),
  };
}

function tickAll(sources: ShoppingSource[]): ShoppingTick[] {
  const { rows, needs } = list(sources);
  return rows.reduce<ShoppingTick[]>(
    (ticks, row) =>
      toggleShoppingTick(ticks, {
        key: row.key,
        need: needs.get(row.key) ?? "",
        shown: row.total,
      }),
    [],
  );
}

function split(
  sources: ShoppingSource[],
  ticks: ShoppingTick[],
  system = MeasurementUnit.IMPERIAL,
) {
  const { rows, needs } = list(sources, system);
  const { toBuy, bought } = splitShoppingRows(rows, needs, ticks);
  return {
    toBuy,
    left: toBuy.map((item) => item.row.label.toLowerCase()),
    bought: bought.map((item) => item.row.label.toLowerCase()),
  };
}

describe("shopping ticks", () => {
  it("sinks what's bought, latest first, and keeps the rest in order", () => {
    const all = split(SOURCES, []);
    expect(all.left).toHaveLength(4);
    const ticks = tickAll(SOURCES);
    expect(split(SOURCES, ticks).bought).toEqual([...all.left].reverse());

    const two = split(SOURCES, ticks.slice(1, 3));
    expect(two.left).toEqual([all.left[0], all.left[3]]);
    expect(two.bought).toEqual([all.left[2], all.left[1]]);
  });

  it("puts back things whose amount changed, with the old amount", () => {
    const { toBuy, bought } = split(
      scaleShoppingSources(SOURCES, 2),
      tickAll(SOURCES),
    );
    expect(bought).toHaveLength(1);
    const onions = toBuy.find((item) => item.row.total === "6");
    expect(onions?.outdated?.shown).toBe("3");
    expect(
      onions?.outdated && outdatedTickNote(onions.outdated, onions.row.total),
    ).toBe("You ticked 3. It's 6 now.");
  });

  it("notices another line that has no amount", () => {
    const more = [...SOURCES, { ...source("salt", null, null), id: "salt-2" }];
    expect(split(more, tickAll(SOURCES)).left).toHaveLength(1);
  });

  it("keeps ticks when only the units change", () => {
    expect(
      split(SOURCES, tickAll(SOURCES), MeasurementUnit.METRIC).left,
    ).toEqual([]);
  });

  it("ignores ticks for things no longer listed", () => {
    const { left, bought } = split(SOURCES.slice(1), tickAll(SOURCES));
    expect(left).toEqual([]);
    expect(bought).toHaveLength(3);
  });

  it("accepts the new amount, then unticks", () => {
    const old = [{ key: "onion", need: "3|0", shown: "3" }];
    const now = { key: "onion", need: "6|0", shown: "6" };
    const accepted = toggleShoppingTick(old, now);
    expect(accepted).toEqual([now]);
    expect(toggleShoppingTick(accepted, now)).toEqual([]);
  });

  it("drops saved ticks that are old or unreadable", () => {
    const ticks = tickAll(SOURCES);
    const raw = JSON.stringify({ savedAt: 1000, ticks });
    expect(parseShoppingTicks(raw, 1000 + SHOPPING_TICKS_MAX_AGE_MS)).toEqual(
      ticks,
    );
    expect(parseShoppingTicks(raw, 1001 + SHOPPING_TICKS_MAX_AGE_MS)).toEqual(
      [],
    );
    for (const bad of [null, "", "{", "[]", '{"savedAt":1,"ticks":[1]}']) {
      expect(parseShoppingTicks(bad, 1000)).toEqual([]);
    }
  });
});
