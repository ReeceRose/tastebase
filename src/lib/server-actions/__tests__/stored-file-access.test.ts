import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import {
  recipeImages,
  recipeNotes,
  recipes,
  recipeVideos,
} from "@/db/schema.recipes";
import {
  deleteAccountFiles,
  rememberAccountFiles,
} from "@/lib/auth/account-files";
import { canViewImage, canViewVideo } from "@/lib/search/media-visibility";
import { recipeMatchesTerms } from "@/lib/search/recipe-text-search";
import {
  attachImagesToRecipe,
  attachImageToRecipe,
  deleteRecipeImage,
} from "@/lib/server-actions/recipe-image-actions";
import { attachVideosToRecipe } from "@/lib/server-actions/recipe-video-actions";

const deletedFiles = vi.hoisted(() => [] as string[]);
const session = vi.hoisted(() => ({ userId: "mallory" }));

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

vi.mock("@/lib/file-storage", async (original) => ({
  ...(await original<typeof import("@/lib/file-storage")>()),
  deleteRecipeImage: async (filename: string) => {
    deletedFiles.push(filename);
    return true;
  },
}));

vi.mock("@/lib/file-storage/media-files", async (original) => ({
  ...(await original<typeof import("@/lib/file-storage/media-files")>()),
  storedImageExists: async (filename: string) => filename !== "gone.jpg",
}));

function photo(filename: string) {
  return {
    filename,
    originalName: "photo.jpg",
    mimeType: "image/jpeg",
    fileSize: 1000,
  };
}

function pending(filename: string) {
  return {
    ...photo(filename),
    width: null,
    height: null,
    photoRole: null,
    stepNumbers: [],
  };
}

async function addPhoto(recipeId: string, filename: string) {
  await db.insert(recipeImages).values({
    ...photo(filename),
    id: `${recipeId}-${filename}`,
    recipeId,
    sortOrder: 0,
  });
}

describe("who can use and see stored files", () => {
  beforeEach(async () => {
    session.userId = "mallory";
    deletedFiles.length = 0;
    await db.delete(users);
    await db.insert(users).values([
      { id: "alice", name: "Alice", email: "alice@example.com" },
      { id: "mallory", name: "Mallory", email: "mallory@example.com" },
    ]);
    await db.insert(recipes).values([
      {
        id: "pie",
        slug: "pie",
        userId: "alice",
        title: "Pie",
        isPublic: true,
      },
      {
        id: "secret",
        slug: "secret",
        userId: "alice",
        title: "Secret",
        isPublic: false,
      },
      { id: "toast", slug: "toast", userId: "mallory", title: "Toast" },
    ]);
  });

  it.each([
    "../../data/tastebase.db",
    "../recipe-videos/a.jpg",
    "tastebase.db",
  ])("won't attach %s as a photo", async (filename) => {
    const one = await attachImageToRecipe({
      ...photo(filename),
      recipeId: "toast",
    });
    const many = await attachImagesToRecipe({
      recipeId: "toast",
      images: [pending(filename)],
    });
    expect([one.success, many.success]).toEqual([false, false]);
    expect(await db.select().from(recipeImages)).toHaveLength(0);
  });

  it("won't take a photo or video from someone else's recipe", async () => {
    await addPhoto("pie", "pie.jpg");
    await db.insert(recipeVideos).values({
      id: "v1",
      recipeId: "pie",
      filename: "pie.mp4",
      sortOrder: 0,
    });
    const one = await attachImageToRecipe({
      ...photo("pie.jpg"),
      recipeId: "toast",
    });
    const many = await attachImagesToRecipe({
      recipeId: "toast",
      images: [pending("pie.jpg")],
    });
    const video = await attachVideosToRecipe({
      recipeId: "toast",
      videos: [
        {
          filename: "pie.mp4",
          originalName: "pie.mp4",
          fileSize: 10,
          durationSeconds: null,
          title: null,
          stepNumbers: [],
        },
      ],
    });
    expect([one.success, many.success, video.success]).toEqual([
      false,
      false,
      false,
    ]);
  });

  it("accepts a repeated attach without adding the photo twice", async () => {
    const request = { recipeId: "toast", images: [pending("toast.jpg")] };
    expect((await attachImagesToRecipe(request)).success).toBe(true);
    expect((await attachImagesToRecipe(request)).success).toBe(true);
    expect(await db.select().from(recipeImages)).toHaveLength(1);
  });

  it("says so when a waiting photo is gone", async () => {
    const result = await attachImagesToRecipe({
      recipeId: "toast",
      images: [pending("gone.jpg")],
    });
    expect(result.success).toBe(false);
  });

  it("keeps a file another recipe still shows", async () => {
    await addPhoto("pie", "shared.jpg");
    await addPhoto("toast", "shared.jpg");
    await addPhoto("toast", "own.jpg");
    await deleteRecipeImage("toast-shared.jpg");
    await deleteRecipeImage("toast-own.jpg");
    expect(deletedFiles).toEqual(["own.jpg"]);
  });

  it("removes an account's files only after the account is gone", async () => {
    await addPhoto("toast", "toast.jpg");
    await rememberAccountFiles("mallory");
    expect(deletedFiles).toEqual([]);
    await db.delete(users).where(eq(users.id, "mallory"));
    await deleteAccountFiles("mallory");
    expect(deletedFiles).toEqual(["toast.jpg"]);
  });

  it("shows files only to people who can see where they're used", async () => {
    await addPhoto("pie", "pie.jpg");
    await addPhoto("secret", "secret.jpg");
    await db.insert(recipeVideos).values({
      id: "v2",
      recipeId: "secret",
      filename: "secret.mp4",
      sortOrder: 0,
    });
    expect(await canViewImage("pie.jpg", "mallory")).toBe(true);
    expect(await canViewImage("secret.jpg", "mallory")).toBe(false);
    expect(await canViewImage("secret.jpg", "alice")).toBe(true);
    expect(await canViewImage("just-uploaded.jpg", "mallory")).toBe(true);
    expect(await canViewVideo("secret.mp4", "mallory")).toBe(false);
    expect(await canViewVideo("secret.mp4", "alice")).toBe(true);
  });

  it("searches private notes for their author only", async () => {
    await db.insert(recipeNotes).values({
      id: "n1",
      recipeId: "pie",
      userId: "alice",
      content: "Grandma hates cardamom",
      isPrivate: true,
    });
    const search = (viewer: string) =>
      db
        .select({ id: recipes.id })
        .from(recipes)
        .where(recipeMatchesTerms(["cardamom"], viewer) ?? eq(recipes.id, ""));
    expect(await search("alice")).toEqual([{ id: "pie" }]);
    expect(await search("mallory")).toEqual([]);
  });
});
