import { MeasurementUnit } from "@/lib/types";
import type {
  ShoppingList,
  ShoppingListEdits,
  ShoppingPart,
  ShoppingRow,
  ShoppingSource,
} from "@/lib/types/shopping-list-types";
import { ingredientKeys } from "@/lib/utils/ingredient-matching";
import { displayIngredientAmount } from "@/lib/utils/ingredient-scaling";
import { shoppingTotal } from "@/lib/utils/shopping-totals";

const MAX_MERGE_HOPS = 20;

export const EMPTY_SHOPPING_EDITS: ShoppingListEdits = {
  merges: {},
  removed: [],
};

interface Group {
  label: string;
  sources: ShoppingSource[];
}

function resolveKey(
  key: string,
  merges: Record<string, string>,
  groups: Map<string, Group>,
): string {
  let current = key;
  for (let hop = 0; hop < MAX_MERGE_HOPS; hop += 1) {
    const next = merges[current];
    if (!next || next === key || !groups.has(next)) return current;
    current = next;
  }
  return current;
}

function partFor(
  source: ShoppingSource,
  system: MeasurementUnit,
): ShoppingPart {
  const shown = displayIngredientAmount(
    source.amount,
    source.unit,
    source.factor,
    system,
    source.name,
  );
  return {
    id: source.id,
    dishTitle: source.dishTitle,
    quantity: [shown.amount, shown.unit].filter(Boolean).join(" "),
    name: shown.name.trim(),
    isOptional: source.isOptional,
  };
}

export function buildShoppingList(
  sources: ShoppingSource[],
  edits: ShoppingListEdits,
  system: MeasurementUnit,
): ShoppingList {
  const groups = new Map<string, Group>();
  for (const source of sources) {
    if (!source.name.trim()) continue;
    const keys = ingredientKeys(source.name);
    const group = groups.get(keys.loose) ?? { label: keys.label, sources: [] };
    group.sources.push(source);
    groups.set(keys.loose, group);
  }

  const merged = new Map<
    string,
    { sources: ShoppingSource[]; keys: string[] }
  >();
  for (const [key, group] of groups) {
    const target = resolveKey(key, edits.merges, groups);
    const entry = merged.get(target) ?? { sources: [], keys: [] };
    entry.sources.push(...group.sources);
    if (target !== key) entry.keys.push(key);
    merged.set(target, entry);
  }

  const removed = new Set(edits.removed);
  const rows: ShoppingRow[] = [...merged].map(([key, entry]) => ({
    key,
    label: groups.get(key)?.label ?? key,
    total: shoppingTotal(entry.sources, system),
    parts: entry.sources.map((source) => partFor(source, system)),
    mergedKeys: entry.keys,
  }));
  rows.sort((a, b) => a.label.localeCompare(b.label));

  return {
    rows: rows.filter((row) => !removed.has(row.key)),
    removed: rows.filter((row) => removed.has(row.key)),
  };
}

// Folds the other rows into the first one, along with anything already
// folded into them
export function combineShoppingRows(
  edits: ShoppingListEdits,
  keys: string[],
): ShoppingListEdits {
  const [target, ...others] = keys;
  if (!target || others.length === 0) return edits;
  const folded = new Set(others);
  const merges = Object.fromEntries(
    Object.entries(edits.merges).map(([from, to]) => [
      from,
      folded.has(to) ? target : to,
    ]),
  );
  for (const key of others) merges[key] = target;
  delete merges[target];
  return {
    merges,
    removed: edits.removed.filter((key) => !folded.has(key)),
  };
}

export function separateShoppingRow(
  edits: ShoppingListEdits,
  key: string,
): ShoppingListEdits {
  return {
    ...edits,
    merges: Object.fromEntries(
      Object.entries(edits.merges).filter(([, to]) => to !== key),
    ),
  };
}

export function removeShoppingRows(
  edits: ShoppingListEdits,
  keys: string[],
): ShoppingListEdits {
  return { ...edits, removed: [...new Set([...edits.removed, ...keys])] };
}

export function restoreShoppingRow(
  edits: ShoppingListEdits,
  key: string,
): ShoppingListEdits {
  return {
    ...edits,
    removed: edits.removed.filter((removedKey) => removedKey !== key),
  };
}

export function shoppingListText(title: string, list: ShoppingList): string {
  const lines = list.rows.map((row) =>
    row.total ? `- ${row.label}: ${row.total}` : `- ${row.label}`,
  );
  return [`${title}: shopping list`, "", ...lines].join("\n");
}

// A recipe's shopping list follows the servings the reader picked
export function scaleShoppingSources(
  sources: ShoppingSource[],
  factor: number,
): ShoppingSource[] {
  if (factor === 1) return sources;
  return sources.map((source) => ({
    ...source,
    factor: source.factor * factor,
  }));
}

export function recipeShoppingSubtitle(servings: number | null): string {
  if (!servings) return "";
  return servings === 1 ? "1 serving" : `${servings} servings`;
}

// How much each row calls for, the same whichever units the list is shown in.
// Lines with no amount are counted, so another "salt" still registers.
export function shoppingNeeds(
  sources: ShoppingSource[],
  edits: ShoppingListEdits,
): Map<string, string> {
  const { rows } = buildShoppingList(sources, edits, MeasurementUnit.METRIC);
  return new Map(
    rows.map((row) => {
      const unmeasured = row.parts.filter((part) => !part.quantity).length;
      return [row.key, `${row.total}|${unmeasured}`];
    }),
  );
}

function partText(part: ShoppingPart): string {
  const line = [part.quantity, part.name].filter(Boolean).join(" ");
  const text = part.dishTitle ? `${part.dishTitle}: ${line}` : line;
  return `${text}${part.isOptional ? " (optional)" : ""}`;
}

// Where a row's amount comes from. One line straight from the recipe would
// only repeat the row, unless it says the ingredient is optional.
export function shoppingPartLines(row: ShoppingRow): string[] {
  const [first] = row.parts;
  if (row.parts.length > 1 || first?.dishTitle) return row.parts.map(partText);
  return first?.isOptional ? ["Optional"] : [];
}
