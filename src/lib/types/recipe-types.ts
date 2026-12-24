import type {
  recipeImages,
  recipeIngredients,
  recipeInstructions,
  recipeNotes,
  recipes,
  recipeTags,
  recipeVideos,
} from "@/db/schema.recipes";
import type {
  EditorMediaKind,
  HouseholdMember,
  LibraryScope,
  LibrarySort,
  LibraryVisibility,
  PhotoRole,
  RecipeChangeType,
  RecipeDifficulty,
  RecipeSwatch,
  SortOrder,
  ViewMode,
} from "@/lib/types";
import type { ImportedVideoEmbed } from "@/lib/types/import-types";
import type { RecipeNutrition } from "@/lib/types/nutrition-types";

export type Recipe = typeof recipes.$inferSelect;
export interface LinkedRecipe {
  id: string;
  slug: string;
  title: string;
}

export type RecipeIngredient = typeof recipeIngredients.$inferSelect & {
  linkedRecipe?: LinkedRecipe | null;
};
export type RecipeInstruction = typeof recipeInstructions.$inferSelect;

export type RecipeTag = typeof recipeTags.$inferSelect;

export type RecipeImage = typeof recipeImages.$inferSelect;
export type RecipeVideo = typeof recipeVideos.$inferSelect;
export type LightboxPhoto = Pick<
  RecipeImage,
  "id" | "filename" | "altText" | "photoRole" | "stepNumbers"
>;
export type RecipeNote = typeof recipeNotes.$inferSelect;
export interface RecipeNoteWithAuthor extends RecipeNote {
  authorName: string;
}

export interface RecipeWithRelations extends Recipe {
  ingredients: RecipeIngredient[];
  instructions: RecipeInstruction[];
  images: RecipeImage[];
  videos: RecipeVideo[];
  notes: RecipeNoteWithAuthor[];
  tags: RecipeTag[];
  author: RecipeAuthor;
  averageRating: number | null;
}

export interface RecipeListItem extends Recipe {
  heroImage?: RecipeImage;
  ingredientCount: number;
  instructionCount: number;
  imageCount: number;
  averageRating?: number;
  images?: RecipeImage[];
  tags?: RecipeTag[];
  lastViewedAt?: Date | null;
  isFavorited?: boolean;
  viewCount?: number;
}

interface RecipeFormIngredient {
  name: string;
  amount?: string;
  unit?: string;
  notes?: string;
  groupName?: string;
  isOptional: boolean;
  linkedRecipeId?: string | null;
  linkedRecipeTitle?: string | null;
}

export interface RecipeFormInstruction {
  instruction: string;
  timeMinutes?: number | null;
  temperature?: string;
  notes?: string;
  groupName?: string;
}

// Blank numbers are null rather than undefined: values passed from a server
// page to the editor lose undefined keys, which makes the form look edited.
export interface RecipeFormData {
  title: string;
  description?: string;
  servings?: number | null;
  prepTimeMinutes?: number | null;
  cookTimeMinutes?: number | null;
  totalTimeMinutes?: number | null;
  difficulty?: RecipeDifficulty | null;
  cuisine?: string;
  sourceUrl?: string;
  sourceName?: string;
  videoUrl?: string;
  extraNotes?: string;
  nutrition?: RecipeNutrition | null;
  isPublic: boolean;
  ingredients: RecipeFormIngredient[];
  instructions: RecipeFormInstruction[];
  tags?: string[];
}

export interface RecipeSearchParams {
  query?: string;
  tags?: string[];
  difficulty?: RecipeDifficulty[];
  maxPrepTime?: number;
  maxCookTime?: number;
  maxTotalTime?: number;
  authorId?: string;
  recipeIds?: string[];
  servings?: number;
  cuisine?: string[];
  isPublic?: boolean;
  minRating?: number;
  favorites?: boolean;
  sortBy?:
    | "title"
    | "createdAt"
    | "updatedAt"
    | "prepTimeMinutes"
    | "cookTimeMinutes"
    | "averageRating"
    | "relevance"
    | "difficulty"
    | "totalTime";
  sortOrder?: SortOrder;
  limit?: number;
  offset?: number;
}

// Ids in sort order; pages load the recipes they show from these.
export interface RecipeSearchResult {
  ids: string[];
  total: number;
}

export interface RecipeAuthor {
  id: string;
  name: string;
}

export interface RecipeHeroImage {
  filename: string;
  altText: string | null;
}

export interface RecipeSummary {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  swatch: RecipeSwatch;
  totalMinutes: number | null;
  difficulty: RecipeDifficulty | null;
  cuisine: string | null;
  isPublic: boolean;
  source: string | null;
  author: RecipeAuthor;
  heroImage: RecipeHeroImage | null;
  isFavourite: boolean;
  createdAt: Date;
  lastViewedAt: Date | null;
}

export interface NavCounts {
  recipes: number;
  favourites: number;
}

export interface LibraryFilters {
  scope: LibraryScope;
  query: string | null;
  authorId: string | null;
  difficulty: RecipeDifficulty | null;
  cuisine: string | null;
  source: string | null;
  tags: string[];
  listId: string | null;
  maxTime: number | null;
  sort: LibrarySort | null;
  visibility: LibraryVisibility;
  view: ViewMode;
  page: number;
}

export interface LibraryResult {
  recipes: RecipeSummary[];
  total: number;
  hasMore: boolean;
  error: string | null;
}

// error is set when the recipes couldn't be read, so an empty list only ever
// means there are none.
export interface RecipeSummariesResult {
  recipes: RecipeSummary[];
  error: string | null;
}

export interface LibraryFacets {
  members: HouseholdMember[];
  cuisines: string[];
  sources: string[];
  tags: string[];
  lists: LibraryListFacet[];
}

export interface LibraryListFacet {
  id: string;
  name: string;
}

export type LibraryFilterUpdate = Partial<LibraryFilters>;

export interface RecipeCookSummary {
  count: number;
  // How many different people have cooked it
  people: number;
  lastCookedAt: Date | null;
  lastCookedBy: RecipeAuthor | null;
}

export interface StepTimer {
  stepId: string;
  label: string;
  endsAt: number;
}

export interface EditorInstruction extends RecipeFormInstruction {
  // Stays with the step while it moves, so photo tags follow it.
  key: string;
}

// A tagged photo in the editor. `photo` is a saved image's id, or the
// filename of a photo that isn't attached yet. A photo on several steps has
// one tag per step.
export interface EditorPhotoTag {
  photo: string;
  role: PhotoRole;
  stepKey: string | null;
}

export interface RecipeEditorValues extends RecipeFormData {
  nutrition: RecipeNutrition;
  instructions: EditorInstruction[];
  photoTags: EditorPhotoTag[];
  swatch: RecipeSwatch | null;
}

export interface EditorStepOption {
  key: string;
  number: number;
  preview: string;
  text: string;
}

// A photo or video in the editor, saved or waiting to be attached. For an
// embedded player, src is its thumbnail, or empty when it has none.
export interface EditorPhotoRef {
  photo: string;
  src: string;
  kind: EditorMediaKind;
}

// A photo tag ready to save, with the steps it points at as step numbers.
export interface SavedPhotoTag {
  photo: string;
  role: PhotoRole;
  stepNumbers: number[];
}

export interface PendingImage {
  filename: string;
  originalName: string;
  fileSize: number;
  width: number | null;
  height: number | null;
  url: string;
}

// A video saved to disk while the recipe is still being written.
export interface PendingVideo {
  filename: string;
  originalName: string;
  fileSize: number;
  durationSeconds: number | null;
  title: string | null;
  url: string;
}

// A YouTube or Vimeo player picked from an import, keyed by its address.
// Its steps come from the editor's photo tags like any other video.
export type PendingVideoEmbed = Omit<ImportedVideoEmbed, "stepNumber">;

// Photos and videos stored on the server that no recipe has yet.
export interface PendingMedia {
  images: PendingImage[];
  videos: PendingVideo[];
  embeds: PendingVideoEmbed[];
}

export interface RecipeDraftContent {
  values: RecipeEditorValues;
  media: PendingMedia;
  // The id a new recipe is created with, so saving a restored draft can't
  // make a second copy of a recipe that did reach the server.
  newRecipeId: string | null;
  // The saved recipe's updatedAt when the editor opened.
  baseUpdatedAt: string | null;
}

export interface RecipeDraftSnapshot extends RecipeDraftContent {
  savedAt: string;
}

export interface StoredRecipeDraft {
  storageKey: string;
  snapshot: RecipeDraftSnapshot;
}

export interface RecipeSaveConflict {
  slug: string;
  updatedAt: Date;
}

export interface RecipeCreateResult {
  success: boolean;
  data?: Recipe;
  // The recipe was already created with this id by an earlier attempt, and
  // nothing in this request was saved.
  alreadyExisted?: boolean;
  error?: string;
}

export interface RecipeUpdateResult {
  success: boolean;
  data?: Recipe;
  // Set when the recipe changed after the editor loaded it.
  conflict?: RecipeSaveConflict;
  error?: string;
}

// Saved without nutrition when every value was left blank.
export type CleanedRecipeValues = Omit<RecipeEditorValues, "nutrition"> & {
  nutrition: RecipeNutrition | null;
};

export interface CleanedEditorValues {
  values: CleanedRecipeValues;
  ingredientRows: number[];
  instructionRows: number[];
  photoTags: SavedPhotoTag[];
}

export type EditorIngredient = RecipeEditorValues["ingredients"][number];

export interface TagTileData {
  id: string;
  name: string;
  category: string | null;
  swatch: RecipeSwatch;
  recipeCount: number;
  previewTitles: string[];
}

export interface RecipeListTileData {
  id: string;
  href: string;
  name: string;
  swatch: RecipeSwatch;
  recipeCount: number;
  previewTitles: string[];
  photoFilename: string | null;
}

export interface TagTilesResult {
  tags: TagTileData[];
  error: string | null;
}

export interface RecipeListsResult {
  lists: RecipeListTileData[];
  error: string | null;
}

export interface RecipeListDetail {
  id: string;
  name: string;
  swatch: RecipeSwatch;
  chosenSwatch: RecipeSwatch | null;
}

export interface RecipeListInput {
  name: string;
  swatch: RecipeSwatch | null;
}

export interface RecipeListOption extends RecipeListDetail {
  containsRecipe: boolean;
}

export interface HouseholdMemberOverview {
  id: string;
  name: string;
  joinedAt: Date;
  sharedRecipes: number;
}

export interface ComparableIngredient {
  name: string;
  amount?: string | null;
  unit?: string | null;
  notes?: string | null;
  groupName?: string | null;
  isOptional?: boolean;
}

export interface ComparableInstruction {
  instruction: string;
  timeMinutes?: number | null;
  temperature?: string | null;
  notes?: string | null;
  groupName?: string | null;
}

export interface ComparableRecipeFields {
  title?: string;
  description?: string | null;
  servings?: number | null;
  prepTimeMinutes?: number | null;
  cookTimeMinutes?: number | null;
  totalTimeMinutes?: number | null;
  difficulty?: string | null;
  cuisine?: string | null;
  sourceUrl?: string | null;
  sourceName?: string | null;
  videoUrl?: string | null;
  extraNotes?: string | null;
  swatch?: string | null;
  isPublic?: boolean;
  nutrition?: RecipeNutrition | null;
}

// Fields compared as plain values; nutrition is compared on its own.
export type ComparableDetailField = Exclude<
  keyof ComparableRecipeFields,
  "nutrition"
>;

export interface RecipeChangeInput {
  before: ComparableRecipeFields;
  after: ComparableRecipeFields;
  ingredientsBefore: ComparableIngredient[];
  ingredientsAfter: ComparableIngredient[] | null;
  instructionsBefore: ComparableInstruction[];
  instructionsAfter: ComparableInstruction[] | null;
}

export interface RecipeChangeSummary {
  type: RecipeChangeType;
  description: string;
}
