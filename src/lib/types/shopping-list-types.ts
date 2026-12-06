// One ingredient line from one dish, already scaled to the dish's servings
export interface ShoppingSource {
  id: string;
  dishId: string;
  dishTitle: string;
  name: string;
  amount: string | null;
  unit: string | null;
  notes: string | null;
  isOptional: boolean;
  factor: number;
}

export interface ShoppingPart {
  id: string;
  dishTitle: string;
  quantity: string;
  name: string;
  isOptional: boolean;
}

export interface ShoppingRow {
  key: string;
  label: string;
  total: string;
  parts: ShoppingPart[];
  // Keys of other rows the owner folded into this one
  mergedKeys: string[];
}

// The owner's changes, keyed by ingredient so they survive recipe edits
export interface ShoppingListEdits {
  merges: Record<string, string>;
  removed: string[];
}

export interface ShoppingList {
  rows: ShoppingRow[];
  removed: ShoppingRow[];
}

export interface MenuShoppingData {
  sources: ShoppingSource[];
  // Dishes with no recipe the viewer can see, so nothing to count
  uncounted: string[];
}
