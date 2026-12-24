import { z } from "zod";
import type {
  ShoppingProgress,
  ShoppingRow,
  ShoppingTick,
  TickableRow,
} from "@/lib/types/shopping-list-types";

export const SHOPPING_TICKS_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

const KEY_PREFIX = "tastebase:shopping:";

const storedTicksSchema = z.object({
  savedAt: z.number(),
  ticks: z.array(
    z.object({ key: z.string(), need: z.string(), shown: z.string() }),
  ),
});

export function shoppingTicksKey(listId: string): string {
  return `${KEY_PREFIX}${listId}`;
}

export function parseShoppingTicks(
  raw: string | null,
  now: number,
): ShoppingTick[] {
  if (!raw) return [];
  try {
    const { data } = storedTicksSchema.safeParse(JSON.parse(raw));
    if (!data || now - data.savedAt > SHOPPING_TICKS_MAX_AGE_MS) return [];
    return data.ticks;
  } catch {
    return [];
  }
}

export function readShoppingTicks(listId: string): ShoppingTick[] {
  try {
    return parseShoppingTicks(
      window.localStorage.getItem(shoppingTicksKey(listId)),
      Date.now(),
    );
  } catch {
    return [];
  }
}

// False when the browser won't keep them, as in some private windows
export function saveShoppingTicks(
  listId: string,
  ticks: ShoppingTick[],
): boolean {
  try {
    const key = shoppingTicksKey(listId);
    if (ticks.length === 0) window.localStorage.removeItem(key);
    else {
      window.localStorage.setItem(
        key,
        JSON.stringify({ savedAt: Date.now(), ticks }),
      );
    }
    return true;
  } catch {
    return false;
  }
}

export function dropExpiredShoppingTicks(): void {
  try {
    const storage = window.localStorage;
    const keys = Array.from({ length: storage.length }, (_, index) =>
      storage.key(index),
    );
    for (const key of keys) {
      if (!key?.startsWith(KEY_PREFIX)) continue;
      if (parseShoppingTicks(storage.getItem(key), Date.now()).length === 0) {
        storage.removeItem(key);
      }
    }
  } catch {
    return;
  }
}

export function keepListedTicks(
  ticks: ShoppingTick[],
  needs: Map<string, string>,
): ShoppingTick[] {
  return ticks.filter((tick) => needs.has(tick.key));
}

// Ticking puts a row at the front. A row whose amount has changed counts as
// unticked, so tapping it accepts the new amount.
export function toggleShoppingTick(
  ticks: ShoppingTick[],
  tapped: ShoppingTick,
): ShoppingTick[] {
  const others = ticks.filter((tick) => tick.key !== tapped.key);
  const current = ticks.find((tick) => tick.key === tapped.key);
  return current?.need === tapped.need ? others : [tapped, ...others];
}

// What's left keeps the list's order. What's bought has the latest tick
// first, so a slip of the thumb is easy to find and undo.
export function splitShoppingRows(
  rows: ShoppingRow[],
  needs: Map<string, string>,
  ticks: ShoppingTick[],
): ShoppingProgress {
  const order = new Map(ticks.map((tick, index) => [tick.key, index]));
  const toBuy: TickableRow[] = [];
  const bought: TickableRow[] = [];
  for (const row of rows) {
    const need = needs.get(row.key) ?? "";
    const tick = ticks[order.get(row.key) ?? -1] ?? null;
    if (tick?.need === need) bought.push({ row, need, outdated: null });
    else toBuy.push({ row, need, outdated: tick });
  }
  bought.sort(
    (a, b) => (order.get(a.row.key) ?? 0) - (order.get(b.row.key) ?? 0),
  );
  return { toBuy, bought };
}

export function outdatedTickNote(tick: ShoppingTick, total: string): string {
  return tick.shown && total && tick.shown !== total
    ? `You ticked ${tick.shown}. It's ${total} now.`
    : "This changed after you ticked it.";
}
