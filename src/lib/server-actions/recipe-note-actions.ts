"use server";

import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { headers } from "next/headers";
import { db } from "@/db";
import { recipeNotes, recipes } from "@/db/schema.recipes";
import { auth } from "@/lib/auth/auth";
import { createOperationLogger, logError } from "@/lib/logging/logger";
import { visibleTo } from "@/lib/search/recipe-summaries";
import {
  type CreateRecipeNoteInput,
  createRecipeNoteSchema,
  type UpdateRecipeNoteInput,
  updateRecipeNoteSchema,
} from "@/lib/validations/recipe-schemas";

const logger = createOperationLogger("recipe-note-actions");

export async function addRecipeNote(rawData: CreateRecipeNoteInput) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user?.id) {
      return { success: false, error: "Authentication required" };
    }

    const validatedData = createRecipeNoteSchema.parse(rawData);

    const recipeExists = await db
      .select({ id: recipes.id })
      .from(recipes)
      .where(
        and(eq(recipes.id, validatedData.recipeId), visibleTo(session.user.id)),
      )
      .limit(1);

    if (!recipeExists.length) {
      return { success: false, error: "Recipe not found" };
    }

    const [note] = await db
      .insert(recipeNotes)
      .values({
        id: nanoid(),
        recipeId: validatedData.recipeId,
        userId: session.user.id,
        content: validatedData.content,
        rating: validatedData.rating,
        isPrivate: validatedData.isPrivate,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    logger.info(
      {
        noteId: note.id,
        recipeId: validatedData.recipeId,
        userId: session.user.id,
      },
      "Recipe note added successfully",
    );
    return { success: true, data: note };
  } catch (error) {
    logError(logger, "Failed to add recipe note", error);
    return { success: false, error: "Failed to add recipe note" };
  }
}

export async function updateRecipeNote(rawData: UpdateRecipeNoteInput) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user?.id) {
      return { success: false, error: "Authentication required" };
    }

    const validatedData = updateRecipeNoteSchema.parse(rawData);
    const { id: noteId, content, rating, isPrivate } = validatedData;

    if (!noteId) {
      return { success: false, error: "Note ID is required" };
    }

    const existingNote = await db
      .select({ id: recipeNotes.id })
      .from(recipeNotes)
      .where(
        and(
          eq(recipeNotes.id, noteId),
          eq(recipeNotes.userId, session.user.id),
        ),
      )
      .limit(1);

    if (!existingNote.length) {
      return { success: false, error: "Note not found" };
    }

    const [updatedNote] = await db
      .update(recipeNotes)
      .set({
        content,
        rating,
        isPrivate,
        ...(isPrivate ? { isPinned: false } : {}),
        updatedAt: new Date(),
      })
      .where(eq(recipeNotes.id, noteId))
      .returning();

    logger.info(
      { noteId, userId: session.user.id },
      "Recipe note updated successfully",
    );
    return { success: true, data: updatedNote };
  } catch (error) {
    logError(logger, "Failed to update recipe note", error);
    return { success: false, error: "Failed to update recipe note" };
  }
}

export async function deleteRecipeNote(noteId: string) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user?.id) {
      return { success: false, error: "Authentication required" };
    }

    const existingNote = await db
      .select({ id: recipeNotes.id })
      .from(recipeNotes)
      .where(
        and(
          eq(recipeNotes.id, noteId),
          eq(recipeNotes.userId, session.user.id),
        ),
      )
      .limit(1);

    if (!existingNote.length) {
      return { success: false, error: "Note not found" };
    }

    await db.delete(recipeNotes).where(eq(recipeNotes.id, noteId));

    logger.info(
      { noteId, userId: session.user.id },
      "Recipe note deleted successfully",
    );
    return { success: true };
  } catch (error) {
    logError(logger, "Failed to delete recipe note", error, { noteId });
    return { success: false, error: "Failed to delete recipe note" };
  }
}

// Only the recipe's owner can pin, only a note the whole house can read, and
// only one at a time. One transaction keeps those true together.
export async function setRecipeNotePinned(noteId: string, pinned: boolean) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session?.user?.id) {
      return { success: false, error: "Authentication required" };
    }
    const userId = session.user.id;

    const error = db.transaction((tx) => {
      const note = tx
        .select({
          recipeId: recipeNotes.recipeId,
          authorId: recipeNotes.userId,
          isPrivate: recipeNotes.isPrivate,
          ownerId: recipes.userId,
        })
        .from(recipeNotes)
        .innerJoin(recipes, eq(recipeNotes.recipeId, recipes.id))
        .where(eq(recipeNotes.id, noteId))
        .get();

      if (!note || (note.isPrivate && note.authorId !== userId)) {
        return "Note not found";
      }
      if (note.ownerId !== userId) {
        return "Only the recipe's owner can pin a note";
      }
      if (pinned && note.isPrivate) {
        return "Share the note with the house before pinning it";
      }

      if (pinned) {
        tx.update(recipeNotes)
          .set({ isPinned: false })
          .where(eq(recipeNotes.recipeId, note.recipeId))
          .run();
      }
      tx.update(recipeNotes)
        .set({ isPinned: pinned })
        .where(eq(recipeNotes.id, noteId))
        .run();
      return null;
    });
    if (error) return { success: false, error };

    logger.info({ noteId, pinned, userId }, "Changed pinned recipe note");
    return { success: true };
  } catch (error) {
    logError(logger, "Failed to pin recipe note", error, { noteId, pinned });
    return { success: false, error: "That note didn't change. Try again." };
  }
}
