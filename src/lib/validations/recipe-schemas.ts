import { z } from "zod";
import {
  PhotoRole,
  RecipeDifficulty,
  RecipeSwatch,
  SortOrder,
} from "@/lib/types";
import { RECIPE_CONSTANTS } from "@/lib/utils/recipe-constants";
import { isStoredImageName } from "@/lib/utils/stored-image-name";

export const slugSchema = z
  .string()
  .min(1, "Slug is required")
  .max(50, "Slug must be 50 characters or less")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Slug must contain only lowercase letters, numbers, and hyphens",
  );

const recipeIngredientSchema = z.object({
  name: z
    .string()
    .min(
      RECIPE_CONSTANTS.VALIDATION_LIMITS.INGREDIENT_NAME.MIN_LENGTH,
      "Ingredient name is required",
    )
    .max(
      RECIPE_CONSTANTS.VALIDATION_LIMITS.INGREDIENT_NAME.MAX_LENGTH,
      "Ingredient name must be 100 characters or less",
    ),
  amount: z.string().max(20, "Amount must be 20 characters or less").optional(),
  unit: z.string().max(50, "Unit must be 50 characters or less").optional(),
  notes: z.string().max(200, "Notes must be 200 characters or less").optional(),
  groupName: z
    .string()
    .max(50, "Group name must be 50 characters or less")
    .optional(),
  isOptional: z.boolean(),
  linkedRecipeId: z.string().min(1).nullable().optional(),
});

const recipeInstructionSchema = z.object({
  instruction: z
    .string()
    .min(
      RECIPE_CONSTANTS.VALIDATION_LIMITS.INSTRUCTION.MIN_LENGTH,
      "Instruction is required",
    )
    .max(
      RECIPE_CONSTANTS.VALIDATION_LIMITS.INSTRUCTION.MAX_LENGTH,
      "Instruction must be 1000 characters or less",
    ),
  timeMinutes: z
    .number()
    .min(0, "Time must be positive")
    .max(RECIPE_CONSTANTS.TIME_LIMITS.MAX_COOK_TIME, "Time is too long")
    .optional(),
  temperature: z
    .string()
    .max(50, "Temperature must be 50 characters or less")
    .optional(),
  notes: z.string().max(200, "Notes must be 200 characters or less").optional(),
  groupName: z
    .string()
    .max(50, "Group name must be 50 characters or less")
    .optional(),
});

const nutrientAmountSchema = z
  .number()
  .min(0, "Nutrition values can't be negative")
  .max(100000, "That value is too large")
  .nullable();

const nutritionSchema = z.object({
  servingSize: z
    .string()
    .max(100, "Serving size must be 100 characters or less")
    .nullable(),
  calories: nutrientAmountSchema,
  fat: nutrientAmountSchema,
  saturatedFat: nutrientAmountSchema,
  carbohydrates: nutrientAmountSchema,
  sugar: nutrientAmountSchema,
  fibre: nutrientAmountSchema,
  protein: nutrientAmountSchema,
  sodium: nutrientAmountSchema,
  cholesterol: nutrientAmountSchema,
});

export const createRecipeSchema = z.object({
  title: z
    .string()
    .min(
      RECIPE_CONSTANTS.VALIDATION_LIMITS.TITLE.MIN_LENGTH,
      "Recipe title is required",
    )
    .max(
      RECIPE_CONSTANTS.VALIDATION_LIMITS.TITLE.MAX_LENGTH,
      "Title must be 200 characters or less",
    )
    .trim(),
  description: z
    .string()
    .max(
      RECIPE_CONSTANTS.VALIDATION_LIMITS.DESCRIPTION.MAX_LENGTH,
      "Description must be 2000 characters or less",
    )
    .optional(),
  servings: z
    .number()
    .int("Servings must be a whole number")
    .min(
      RECIPE_CONSTANTS.SERVING_LIMITS.MIN_SERVINGS,
      "Servings must be at least 1",
    )
    .max(
      RECIPE_CONSTANTS.SERVING_LIMITS.MAX_SERVINGS,
      "Servings must be 100 or less",
    )
    .optional(),
  prepTimeMinutes: z
    .number()
    .int("Prep time must be a whole number of minutes")
    .min(
      RECIPE_CONSTANTS.TIME_LIMITS.MIN_PREP_TIME,
      "Prep time must be positive",
    )
    .max(RECIPE_CONSTANTS.TIME_LIMITS.MAX_PREP_TIME, "Prep time is too long")
    .optional(),
  cookTimeMinutes: z
    .number()
    .int("Cook time must be a whole number of minutes")
    .min(
      RECIPE_CONSTANTS.TIME_LIMITS.MIN_COOK_TIME,
      "Cook time must be positive",
    )
    .max(RECIPE_CONSTANTS.TIME_LIMITS.MAX_COOK_TIME, "Cook time is too long")
    .optional(),
  totalTimeMinutes: z
    .number()
    .int("Total time must be a whole number of minutes")
    .min(0, "Total time must be positive")
    .max(RECIPE_CONSTANTS.TIME_LIMITS.MAX_TOTAL_TIME, "Total time is too long")
    .optional(),
  difficulty: z.nativeEnum(RecipeDifficulty).optional(),
  cuisine: z
    .string()
    .max(50, "Cuisine must be 50 characters or less")
    .optional(),
  swatch: z.nativeEnum(RecipeSwatch).nullable().optional(),
  sourceUrl: z
    .string()
    .max(
      RECIPE_CONSTANTS.VALIDATION_LIMITS.SOURCE_URL.MAX_LENGTH,
      "Source URL must be 500 characters or less",
    )
    .refine(
      (value) => !value || z.string().url().safeParse(value).success,
      "Source URL must be a valid URL when provided",
    )
    .optional(),
  sourceName: z
    .string()
    .max(
      RECIPE_CONSTANTS.VALIDATION_LIMITS.SOURCE_NAME.MAX_LENGTH,
      "Source name must be 100 characters or less",
    )
    .optional(),
  extraNotes: z
    .string()
    .max(
      RECIPE_CONSTANTS.VALIDATION_LIMITS.EXTRA_NOTES.MAX_LENGTH,
      "Recipe notes must be 5000 characters or less",
    )
    .optional(),
  videoUrl: z
    .string()
    .max(
      RECIPE_CONSTANTS.VALIDATION_LIMITS.VIDEO_URL.MAX_LENGTH,
      "Video link must be 500 characters or less",
    )
    .refine(
      (value) => !value || /^https?:\/\//i.test(value),
      "Video link must start with http:// or https://",
    )
    .refine(
      (value) => !value || z.string().url().safeParse(value).success,
      "Video link must be a valid URL when provided",
    )
    .optional(),
  nutrition: nutritionSchema.nullable().optional(),
  isPublic: z.boolean(),
  ingredients: z
    .array(recipeIngredientSchema)
    .min(1, "At least one ingredient is required"),
  instructions: z
    .array(recipeInstructionSchema)
    .min(1, "At least one instruction is required"),
  tags: z
    .array(
      z
        .string()
        .max(
          RECIPE_CONSTANTS.VALIDATION_LIMITS.TAG_NAME.MAX_LENGTH,
          "Tag must be 50 characters or less",
        ),
    )
    .optional(),
});

// Internal schema with slug for server-side operations
export const createRecipeWithSlugSchema = createRecipeSchema.extend({
  slug: slugSchema,
});

export const photoTagSchema = z.object({
  imageId: z.string().min(1),
  role: z.nativeEnum(PhotoRole),
  stepNumbers: z.array(z.number().int().min(1)),
});

export const updateRecipeSchema = createRecipeSchema.partial().extend({
  id: z.string().min(1, "Recipe ID is required"),
  photoTags: z.array(photoTagSchema).optional(),
  // The updatedAt the editor loaded. Null saves over whatever is there.
  expectedUpdatedAt: z.date().nullable().optional(),
});

export const createRecipeNoteSchema = z.object({
  recipeId: z.string().min(1, "Recipe ID is required"),
  content: z
    .string()
    .min(1, "Note content is required")
    .max(
      RECIPE_CONSTANTS.VALIDATION_LIMITS.NOTE_CONTENT.MAX_LENGTH,
      "Note must be 2000 characters or less",
    ),
  rating: z
    .number()
    .int()
    .min(1, "Rating must be at least 1")
    .max(5, "Rating must be 5 or less")
    .optional(),
  isPrivate: z.boolean(),
});

export const updateRecipeNoteSchema = createRecipeNoteSchema.partial().extend({
  id: z.string().min(1, "Note ID is required"),
});

export const recipeSearchSchema = z.object({
  query: z
    .string()
    .min(
      RECIPE_CONSTANTS.SEARCH_LIMITS.MIN_QUERY_LENGTH,
      "Search query too short",
    )
    .optional(),
  tags: z.array(z.string()).optional(),
  difficulty: z.array(z.nativeEnum(RecipeDifficulty)).optional(),
  maxPrepTime: z.number().min(0, "Max prep time must be positive").optional(),
  maxCookTime: z.number().min(0, "Max cook time must be positive").optional(),
  maxTotalTime: z.number().int().min(1).optional(),
  authorId: z.string().optional(),
  recipeIds: z.array(z.string()).optional(),
  servings: z.number().int().min(1).optional(),
  cuisine: z.array(z.string()).optional(),
  isPublic: z.boolean().optional(),
  minRating: z
    .number()
    .min(0, "Min rating must be positive")
    .max(5, "Rating must be 5 or less")
    .optional(),
  sortBy: z
    .enum([
      "title",
      "createdAt",
      "updatedAt",
      "prepTimeMinutes",
      "cookTimeMinutes",
      "averageRating",
      "relevance",
      "difficulty",
      "totalTime",
    ])
    .default("updatedAt"),
  sortOrder: z.nativeEnum(SortOrder).default(SortOrder.DESC),
  limit: z
    .number()
    .int()
    .min(1, "Limit must be at least 1")
    .max(
      RECIPE_CONSTANTS.SEARCH_LIMITS.MAX_RESULTS_PER_PAGE,
      "Limit must be 50 or less",
    )
    .default(RECIPE_CONSTANTS.SEARCH_LIMITS.DEFAULT_RESULTS_PER_PAGE),
  offset: z.number().int().min(0, "Offset must be positive").default(0),
});

export const uploadRecipeImageSchema = z.object({
  recipeId: z.string().min(1, "Recipe ID is required"),
  altText: z
    .string()
    .max(200, "Alt text must be 200 characters or less")
    .optional(),
  isHero: z.boolean().default(false),
  photoRole: z.nativeEnum(PhotoRole).nullable().optional(),
  stepNumbers: z.array(z.number().int().min(1)).optional(),
});

const storedImageName = z
  .string()
  .refine(isStoredImageName, "That photo isn't valid");

export const attachRecipeImageSchema = uploadRecipeImageSchema.extend({
  filename: storedImageName,
  originalName: z.string(),
  mimeType: z.string().min(1),
  fileSize: z.number().int().min(0),
  width: z.number().int().optional(),
  height: z.number().int().optional(),
});

export const attachRecipeImagesSchema = z.object({
  recipeId: z.string().min(1, "Recipe ID is required"),
  altText: z
    .string()
    .max(200, "Alt text must be 200 characters or less")
    .optional(),
  images: z
    .array(
      z.object({
        filename: storedImageName,
        originalName: z.string(),
        mimeType: z.string().min(1),
        fileSize: z.number().int().min(0),
        width: z.number().int().nullable(),
        height: z.number().int().nullable(),
        photoRole: z.nativeEnum(PhotoRole).nullable(),
        stepNumbers: z.array(z.number().int().min(1)),
      }),
    )
    .min(1),
});

export const attachRecipeVideosSchema = z.object({
  recipeId: z.string().min(1, "Recipe ID is required"),
  videos: z
    .array(
      z.object({
        filename: z.string().regex(/^[a-zA-Z0-9-]+\.(mp4|webm)$/),
        originalName: z.string().max(200),
        fileSize: z.number().int().min(0),
        durationSeconds: z.number().int().min(0).nullable(),
        title: z.string().max(200).nullable(),
        stepNumbers: z.array(z.number().int().min(1)),
      }),
    )
    .min(1),
});

export const attachRecipeVideoEmbedsSchema = z.object({
  recipeId: z.string().min(1, "Recipe ID is required"),
  embeds: z
    .array(
      z.object({
        url: z.string().url().max(500),
        title: z.string().max(200).nullable(),
        durationSeconds: z.number().int().min(0).nullable(),
        thumbnailUrl: z.string().url().max(1000).nullable(),
        stepNumbers: z.array(z.number().int().min(1)),
      }),
    )
    .min(1),
});

export type CreateRecipeInput = z.infer<typeof createRecipeSchema>;
export type UpdateRecipeInput = z.infer<typeof updateRecipeSchema>;
export type PhotoTagInput = z.infer<typeof photoTagSchema>;
export type CreateRecipeNoteInput = z.infer<typeof createRecipeNoteSchema>;
export type UpdateRecipeNoteInput = z.infer<typeof updateRecipeNoteSchema>;
export type RecipeSearchParams = z.infer<typeof recipeSearchSchema>;
export type UploadRecipeImageInput = z.infer<typeof uploadRecipeImageSchema>;
export type AttachRecipeImageInput = z.input<typeof attachRecipeImageSchema>;
export type AttachRecipeImagesInput = z.infer<typeof attachRecipeImagesSchema>;
export type AttachRecipeVideosInput = z.infer<typeof attachRecipeVideosSchema>;
export type AttachRecipeVideoEmbedsInput = z.infer<
  typeof attachRecipeVideoEmbedsSchema
>;
