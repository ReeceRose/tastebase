import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import {
  recipeImages,
  recipeIngredients,
  recipeNotes,
  recipes,
} from "@/db/schema.recipes";
import {
  createRecipe,
  getRecipeBySlug,
  updateRecipe,
} from "@/lib/server-actions/recipe-actions";
import {
  deleteRecipeImage,
  reorderRecipeImages,
} from "@/lib/server-actions/recipe-image-actions";
import {
  addRecipeNote,
  updateRecipeNote,
} from "@/lib/server-actions/recipe-note-actions";

const session = vi.hoisted(() => ({ userId: "user-1" }));

vi.mock("@/db", async () => {
  const { default: Database } = await import("better-sqlite3");
  const { drizzle } = await import("drizzle-orm/better-sqlite3");
  const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
  const schema = await import("@/db/schema");

  const testDb = drizzle(new Database(":memory:"), { schema });
  migrate(testDb, { migrationsFolder: "./src/db/migrations" });
  return { db: testDb };
});

vi.mock("@/lib/auth/auth", () => ({
  auth: {
    api: { getSession: async () => ({ user: { id: session.userId } }) },
  },
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const input = {
  title: "Pesto",
  isPublic: true,
  ingredients: [{ name: "Basil", isOptional: false }],
  instructions: [{ instruction: "Blend." }],
};

async function createLoaded() {
  const created = await createRecipe(input);
  const loaded = await getRecipeBySlug(created.data?.slug ?? "");
  if (!loaded.data) throw new Error("Recipe wasn't created");
  return loaded.data;
}

async function savedTitle(id: string) {
  const [row] = await db.select().from(recipes).where(eq(recipes.id, id));
  return row.title;
}

beforeEach(async () => {
  session.userId = "user-1";
  await db.delete(recipes);
  await db.delete(users);
  await db.insert(users).values([
    { id: "user-1", name: "One", email: "one@example.com" },
    { id: "user-2", name: "Two", email: "two@example.com" },
  ]);
});

describe("saving over a newer version", () => {
  it("rejects the second of two edits made in the same second", async () => {
    const recipe = await createLoaded();
    const edit = {
      ...input,
      id: recipe.id,
      expectedUpdatedAt: recipe.updatedAt,
    };

    const first = await updateRecipe({ ...edit, title: "First" });
    const second = await updateRecipe({
      ...edit,
      title: "Second",
      ingredients: [{ name: "Parsley", isOptional: false }],
    });

    expect(first.success).toBe(true);
    expect(second.success).toBe(false);
    expect(second.conflict).toEqual({
      slug: "first",
      updatedAt: first.data?.updatedAt,
    });
    expect(await savedTitle(recipe.id)).toBe("First");
    const ingredients = await db.select().from(recipeIngredients);
    expect(ingredients.map((row) => row.name)).toEqual(["Basil"]);
  });

  it("saves over the newer version once its timestamp is sent back", async () => {
    const recipe = await createLoaded();
    const edit = {
      ...input,
      id: recipe.id,
      expectedUpdatedAt: recipe.updatedAt,
    };
    await updateRecipe({ ...edit, title: "First" });
    const rejected = await updateRecipe({ ...edit, title: "Second" });

    const replaced = await updateRecipe({
      ...edit,
      title: "Second",
      expectedUpdatedAt: rejected.conflict?.updatedAt,
    });

    expect(replaced.success).toBe(true);
    expect(await savedTitle(recipe.id)).toBe("Second");
  });

  it("allows edits in a row, each from the version before", async () => {
    const recipe = await createLoaded();
    const first = await updateRecipe({
      ...input,
      id: recipe.id,
      title: "First",
      expectedUpdatedAt: recipe.updatedAt,
    });

    const second = await updateRecipe({
      ...input,
      id: recipe.id,
      title: "Second",
      expectedUpdatedAt: first.data?.updatedAt,
    });

    expect(second.success).toBe(true);
  });

  it("ignores fractions of a second", async () => {
    const recipe = await createLoaded();

    const result = await updateRecipe({
      ...input,
      id: recipe.id,
      expectedUpdatedAt: new Date(recipe.updatedAt.getTime() + 450),
    });

    expect(result.success).toBe(true);
  });

  it("isn't set off by photo changes", async () => {
    const recipe = await createLoaded();
    await db.insert(recipeImages).values(
      ["a", "b"].map((id, sortOrder) => ({
        id,
        recipeId: recipe.id,
        filename: `${nanoid()}.jpg`,
        originalName: "photo.jpg",
        mimeType: "image/jpeg",
        fileSize: 1,
        isHero: sortOrder === 0,
        sortOrder,
      })),
    );
    expect((await reorderRecipeImages(recipe.id, ["b", "a"])).success).toBe(
      true,
    );
    expect((await deleteRecipeImage("a")).success).toBe(true);

    const result = await updateRecipe({
      ...input,
      id: recipe.id,
      expectedUpdatedAt: recipe.updatedAt,
    });

    expect(result.success).toBe(true);
  });
});

describe("creating with a chosen id", () => {
  it("returns the existing recipe when tried again", async () => {
    const id = nanoid();
    await createRecipe(input, id);

    const again = await createRecipe({ ...input, title: "Changed" }, id);

    expect(again).toMatchObject({
      success: true,
      alreadyExisted: true,
      data: { id, title: "Pesto" },
    });
    expect(await db.select().from(recipes)).toHaveLength(1);
  });

  it("gives nothing away about someone else's recipe with that id", async () => {
    const id = nanoid();
    await createRecipe(input, id);
    session.userId = "user-2";

    const result = await createRecipe(input, id);

    expect(result.success).toBe(false);
    expect(result.data).toBeUndefined();
  });
});

describe("private notes", () => {
  it("are only shown to the person who wrote them", async () => {
    const recipe = await createLoaded();
    await addRecipeNote({
      recipeId: recipe.id,
      content: "Shared",
      isPrivate: false,
    });
    await addRecipeNote({
      recipeId: recipe.id,
      content: "Secret",
      isPrivate: true,
    });
    const contents = async () =>
      (await getRecipeBySlug(recipe.slug)).data?.notes
        .map((note) => note.content)
        .sort();

    expect(await contents()).toEqual(["Secret", "Shared"]);
    session.userId = "user-2";
    expect(await contents()).toEqual(["Shared"]);
  });

  it("can't be moved to another recipe by an edit", async () => {
    const recipe = await createLoaded();
    const other = await createLoaded();
    const added = await addRecipeNote({
      recipeId: recipe.id,
      content: "Mine",
      isPrivate: true,
    });

    await updateRecipeNote({
      id: added.data?.id ?? "",
      recipeId: other.id,
      content: "Edited",
    });

    const [note] = await db.select().from(recipeNotes);
    expect(note).toMatchObject({
      recipeId: recipe.id,
      content: "Edited",
      isPrivate: true,
    });
  });
});
