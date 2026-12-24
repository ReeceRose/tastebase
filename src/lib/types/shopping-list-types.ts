import type { MenuPrintTheme } from "@/lib/types";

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

export interface ShoppingData {
  sources: ShoppingSource[];
  // Dishes with no recipe the viewer can see, so nothing to count
  uncounted: string[];
}

export interface ShoppingIngredientRow {
  id: string;
  recipeId: string;
  name: string;
  amount: string | null;
  unit: string | null;
  notes: string | null;
  isOptional: boolean;
  linkedRecipeId: string | null;
}

export interface ShoppingLinkedRecipe {
  title: string;
}

// Ingredients by recipe, and the linked recipes the viewer may see
export interface ShoppingRecipeData {
  ingredients: Map<string, ShoppingIngredientRow[]>;
  linked: Map<string, ShoppingLinkedRecipe>;
}

export interface ShoppingDish {
  dishId: string;
  dishTitle: string;
  factor: number;
}

// A recipe someone is shopping for on its own
export interface ShoppingRecipe {
  id: string;
  slug: string;
  title: string;
  servings: number | null;
  authorName: string;
}

// A recipe's list on its own page, before scaling
export interface RecipeShopping {
  recipe: ShoppingRecipe;
  data: ShoppingData;
}

// The parts of a menu its shopping page needs
export interface ShoppingMenu {
  id: string;
  slug: string;
  title: string;
  eventDate: string;
  printTheme: MenuPrintTheme;
  shoppingEdits: ShoppingListEdits;
  isOwner: boolean;
}

export interface MenuShopping {
  menu: ShoppingMenu;
  data: ShoppingData;
}

// Something in the basket. `need` is how much was called for, in units that
// don't follow the reader's, and `shown` is the amount they saw.
export interface ShoppingTick {
  key: string;
  need: string;
  shown: string;
}

export interface TickableRow {
  row: ShoppingRow;
  need: string;
  // The tick from before the amount changed
  outdated: ShoppingTick | null;
}

export interface ShoppingProgress {
  toBuy: TickableRow[];
  bought: TickableRow[];
}
