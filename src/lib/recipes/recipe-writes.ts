import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import type { db } from "@/db";
import {
  recipeImages,
  recipeIngredients,
  recipeInstructions,
  recipeTagRelations,
  recipeTags,
  recipeVideos,
} from "@/db/schema.recipes";
import { PhotoRole } from "@/lib/types";
import type {
  CreateRecipeInput,
  PhotoTagInput,
} from "@/lib/validations/recipe-schemas";

type IngredientInput = CreateRecipeInput["ingredients"][number];
type InstructionInput = CreateRecipeInput["instructions"][number];
type RecipeTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export function insertIngredients(
  tx: RecipeTransaction,
  recipeId: string,
  ingredients: IngredientInput[],
) {
  if (ingredients.length === 0) return;
  tx.insert(recipeIngredients)
    .values(
      ingredients.map((ingredient, index) => ({
        id: nanoid(),
        recipeId,
        name: ingredient.name,
        amount: ingredient.amount,
        unit: ingredient.unit,
        notes: ingredient.notes,
        groupName: ingredient.groupName,
        sortOrder: index,
        isOptional: ingredient.isOptional,
        linkedRecipeId: ingredient.linkedRecipeId ?? null,
      })),
    )
    .run();
}

export function insertInstructions(
  tx: RecipeTransaction,
  recipeId: string,
  instructions: InstructionInput[],
) {
  if (instructions.length === 0) return;
  tx.insert(recipeInstructions)
    .values(
      instructions.map((instruction, index) => ({
        id: nanoid(),
        recipeId,
        stepNumber: index + 1,
        instruction: instruction.instruction,
        timeMinutes: instruction.timeMinutes || null,
        temperature: instruction.temperature || null,
        notes: instruction.notes || null,
        groupName: instruction.groupName || null,
      })),
    )
    .run();
}

export function saveRecipeTags(
  tx: RecipeTransaction,
  recipeId: string,
  tags: string[],
) {
  for (const tagName of tags) {
    const [existingTag] = tx
      .select({ id: recipeTags.id })
      .from(recipeTags)
      .where(eq(recipeTags.name, tagName))
      .limit(1)
      .all();
    const tagId = existingTag?.id ?? nanoid();

    if (!existingTag) {
      tx.insert(recipeTags)
        .values({ id: tagId, name: tagName, createdAt: new Date() })
        .run();
    }

    tx.insert(recipeTagRelations)
      .values({ recipeId, tagId })
      .onConflictDoNothing()
      .run();
  }
}

// The editor sends every tagged photo, so anything it leaves out is untagged.
export function savePhotoTags(
  tx: RecipeTransaction,
  recipeId: string,
  photoTags: PhotoTagInput[],
  stepCount: number | null,
) {
  tx.update(recipeImages)
    .set({ photoRole: null, stepNumbers: [] })
    .where(eq(recipeImages.recipeId, recipeId))
    .run();
  for (const tag of photoTags) {
    const isStep = tag.role === PhotoRole.STEP;
    const stepNumbers = isStep
      ? tag.stepNumbers.filter(
          (stepNumber) => stepCount === null || stepNumber <= stepCount,
        )
      : [];
    if (isStep && stepNumbers.length === 0) continue;
    tx.update(recipeImages)
      .set({ photoRole: tag.role, stepNumbers })
      .where(
        and(
          eq(recipeImages.id, tag.imageId),
          eq(recipeImages.recipeId, recipeId),
        ),
      )
      .run();
  }
  saveVideoSteps(tx, recipeId, photoTags, stepCount);
}

// Videos share the editor's photo tags but only use the step ones; a video
// with no steps covers the whole recipe.
function saveVideoSteps(
  tx: RecipeTransaction,
  recipeId: string,
  photoTags: PhotoTagInput[],
  stepCount: number | null,
) {
  tx.update(recipeVideos)
    .set({ stepNumbers: [] })
    .where(eq(recipeVideos.recipeId, recipeId))
    .run();
  for (const tag of photoTags) {
    if (tag.role !== PhotoRole.STEP) continue;
    const stepNumbers = tag.stepNumbers.filter(
      (stepNumber) => stepCount === null || stepNumber <= stepCount,
    );
    if (stepNumbers.length === 0) continue;
    tx.update(recipeVideos)
      .set({ stepNumbers })
      .where(
        and(
          eq(recipeVideos.id, tag.imageId),
          eq(recipeVideos.recipeId, recipeId),
        ),
      )
      .run();
  }
}
