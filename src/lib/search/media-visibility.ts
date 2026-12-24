import { and, eq, or } from "drizzle-orm";
import { db } from "@/db";
import { journalEntries, journalPhotos } from "@/db/schema.journal";
import { recipeImages, recipes, recipeVideos } from "@/db/schema.recipes";
import { visibleTo } from "@/lib/search/recipe-summaries";

// A file nothing uses yet is an upload waiting on the editor. Only the person
// who made it knows its random name, so anyone signed in may load it.
export async function canViewImage(
  filename: string,
  viewerId: string,
): Promise<boolean> {
  const [onRecipe] = await db
    .select({ id: recipeImages.id })
    .from(recipeImages)
    .innerJoin(recipes, eq(recipeImages.recipeId, recipes.id))
    .where(and(eq(recipeImages.filename, filename), visibleTo(viewerId)))
    .limit(1);
  if (onRecipe) return true;
  const [inJournal] = await db
    .select({ id: journalPhotos.id })
    .from(journalPhotos)
    .innerJoin(journalEntries, eq(journalPhotos.entryId, journalEntries.id))
    .where(
      and(
        eq(journalPhotos.filename, filename),
        or(
          eq(journalEntries.isPrivate, false),
          eq(journalEntries.userId, viewerId),
        ),
      ),
    )
    .limit(1);
  if (inJournal) return true;
  const [[recipeUse], [journalUse]] = await Promise.all([
    db
      .select({ id: recipeImages.id })
      .from(recipeImages)
      .where(eq(recipeImages.filename, filename))
      .limit(1),
    db
      .select({ id: journalPhotos.id })
      .from(journalPhotos)
      .where(eq(journalPhotos.filename, filename))
      .limit(1),
  ]);
  return !recipeUse && !journalUse;
}

export async function canViewVideo(
  filename: string,
  viewerId: string,
): Promise<boolean> {
  const [visible] = await db
    .select({ id: recipeVideos.id })
    .from(recipeVideos)
    .innerJoin(recipes, eq(recipeVideos.recipeId, recipes.id))
    .where(and(eq(recipeVideos.filename, filename), visibleTo(viewerId)))
    .limit(1);
  if (visible) return true;
  const [used] = await db
    .select({ id: recipeVideos.id })
    .from(recipeVideos)
    .where(eq(recipeVideos.filename, filename))
    .limit(1);
  return !used;
}
