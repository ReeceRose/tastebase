import { type SQL, sql } from "drizzle-orm";
import { journalEntries, journalEntryRecipes } from "@/db/schema.journal";
import { recipeNotes, recipes } from "@/db/schema.recipes";

// The one definition of a recipe's rating: the average of the stars on its
// notes and in its cook log. A private rating counts only for the person who
// gave it, or the average would give away how other people rated a recipe.
// Stars on a journal entry are about the whole meal, so they count only when
// the entry has exactly one recipe.
//
// For queries on the recipes table. As a selected column it needs a join in
// the query, because Drizzle drops table names from single-table selects.
export function averageRatingFor(userId: string): SQL<number | null> {
  return sql<number | null>`(
    SELECT AVG(stars) FROM (
      SELECT ${recipeNotes.rating} AS stars FROM ${recipeNotes}
      WHERE ${recipeNotes.recipeId} = ${recipes.id}
      AND (${recipeNotes.isPrivate} = 0 OR ${recipeNotes.userId} = ${userId})
      UNION ALL
      SELECT ${journalEntries.rating} AS stars FROM ${journalEntryRecipes}
      INNER JOIN ${journalEntries}
        ON ${journalEntries.id} = ${journalEntryRecipes.entryId}
      WHERE ${journalEntryRecipes.recipeId} = ${recipes.id}
      AND (${journalEntries.isPrivate} = 0 OR ${journalEntries.userId} = ${userId})
      AND (
        SELECT COUNT(*) FROM ${journalEntryRecipes} AS entry_recipes
        WHERE entry_recipes.entry_id = ${journalEntries.id}
      ) = 1
    )
  )`;
}
