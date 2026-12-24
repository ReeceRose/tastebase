import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveNewRecipe } from "@/lib/recipes/save-recipe";
import {
  createRecipe,
  getRecipeBySlug,
  updateRecipe,
} from "@/lib/server-actions/recipe-actions";
import { attachImagesToRecipe } from "@/lib/server-actions/recipe-image-actions";
import { PhotoRole } from "@/lib/types";
import {
  type NewRecipeSaveAttempt,
  RecipeSaveStatus,
} from "@/lib/types/recipe-save-types";
import type { Recipe, RecipeWithRelations } from "@/lib/types/recipe-types";

vi.mock("@/lib/server-actions/recipe-actions", () => ({
  createRecipe: vi.fn(),
  getRecipeBySlug: vi.fn(),
  updateRecipe: vi.fn(),
}));
vi.mock("@/lib/server-actions/recipe-image-actions", () => ({
  attachImagesToRecipe: vi.fn(),
}));
vi.mock("@/lib/server-actions/recipe-video-actions", () => ({
  attachVideosToRecipe: vi.fn(),
  attachVideoEmbedsToRecipe: vi.fn(),
}));

const createdAt = new Date("2026-01-01T10:00:00Z");
const saved = {
  id: "new-recipe-id-12345",
  slug: "pesto",
  createdAt,
  updatedAt: createdAt,
} as Recipe;

const photo = (filename: string) => ({
  filename,
  originalName: filename,
  fileSize: 1,
  width: null,
  height: null,
  url: `/api/recipes/images/${filename}`,
});

const attempt: NewRecipeSaveAttempt = {
  recipeId: saved.id,
  data: {
    title: "Pesto",
    isPublic: false,
    ingredients: [{ name: "Basil", isOptional: false }],
    instructions: [{ instruction: "Blend." }],
  },
  photoTags: [{ photo: "one.jpg", role: PhotoRole.STEP, stepNumbers: [1] }],
  media: {
    images: [photo("one.jpg"), photo("two.jpg")],
    videos: [],
    embeds: [],
  },
  expectedUpdatedAt: null,
};

describe("saveNewRecipe", () => {
  beforeEach(() => vi.resetAllMocks());

  it("reports a lost connection instead of throwing", async () => {
    vi.mocked(createRecipe).mockRejectedValue(new TypeError("fetch failed"));

    expect(await saveNewRecipe(attempt)).toMatchObject({
      status: RecipeSaveStatus.FAILED,
      connectionLost: true,
      saved: null,
    });
  });

  it("keeps the saved recipe when attaching photos rejects", async () => {
    vi.mocked(createRecipe).mockResolvedValue({ success: true, data: saved });
    vi.mocked(attachImagesToRecipe).mockRejectedValue(new Error("dropped"));

    expect(await saveNewRecipe(attempt)).toMatchObject({
      status: RecipeSaveStatus.MEDIA_FAILED,
      saved: { id: saved.id },
    });
  });

  it("updates the first recipe on a retry and attaches only what's missing", async () => {
    const updatedAt = new Date("2026-01-01T10:01:00Z");
    vi.mocked(createRecipe).mockResolvedValue({
      success: true,
      data: saved,
      alreadyExisted: true,
    });
    vi.mocked(getRecipeBySlug).mockResolvedValue({
      success: true,
      data: {
        ...saved,
        images: [{ id: "image-1", filename: "one.jpg" }],
        videos: [],
      } as object as RecipeWithRelations,
    });
    vi.mocked(updateRecipe).mockResolvedValue({
      success: true,
      data: { ...saved, updatedAt },
    });
    vi.mocked(attachImagesToRecipe).mockResolvedValue({ success: true });

    const outcome = await saveNewRecipe(attempt);

    expect(outcome.status).toBe(RecipeSaveStatus.SAVED);
    expect(createRecipe).toHaveBeenCalledWith(attempt.data, saved.id);
    expect(updateRecipe).toHaveBeenCalledWith(
      expect.objectContaining({
        id: saved.id,
        expectedUpdatedAt: createdAt,
        photoTags: [
          { imageId: "image-1", role: PhotoRole.STEP, stepNumbers: [1] },
        ],
      }),
    );
    const [request] = vi.mocked(attachImagesToRecipe).mock.calls[0];
    expect(request.images.map((image) => image.filename)).toEqual(["two.jpg"]);
  });
});
