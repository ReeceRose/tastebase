import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import { recipeNotes, recipes } from "@/db/schema.recipes";
import {
  addRecipeNote,
  deleteRecipeNote,
  setRecipeNotePinned,
  updateRecipeNote,
} from "@/lib/server-actions/recipe-note-actions";

const session = vi.hoisted(() => ({ userId: "sam" }));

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

function note(id: string, userId: string, isPrivate = false) {
  return { id, recipeId: "chili", userId, content: id, isPrivate };
}

async function pinnedIds(): Promise<string[]> {
  const rows = await db
    .select({ id: recipeNotes.id })
    .from(recipeNotes)
    .where(eq(recipeNotes.isPinned, true));
  return rows.map((row) => row.id);
}

describe("recipe notes", () => {
  beforeEach(async () => {
    session.userId = "sam";
    await db.delete(recipes);
    await db.delete(users);
    await db.insert(users).values(
      ["sam", "priya"].map((id) => ({
        id,
        name: id,
        email: `${id}@example.com`,
      })),
    );
    await db.insert(recipes).values([
      {
        id: "chili",
        slug: "chili",
        title: "Chili",
        userId: "sam",
        isPublic: true,
      },
      {
        id: "secret",
        slug: "secret",
        title: "Secret",
        userId: "sam",
        isPublic: false,
      },
    ]);
    await db
      .insert(recipeNotes)
      .values([
        note("tip", "priya"),
        note("own", "sam"),
        note("sam-private", "sam", true),
        note("priya-private", "priya", true),
      ]);
  });

  it("keeps one pin: a new one replaces the old", async () => {
    expect((await setRecipeNotePinned("tip", true)).success).toBe(true);
    expect((await setRecipeNotePinned("own", true)).success).toBe(true);
    expect(await pinnedIds()).toEqual(["own"]);
    expect((await setRecipeNotePinned("own", false)).success).toBe(true);
    expect(await pinnedIds()).toEqual([]);
  });

  it("only lets the recipe's owner pin and unpin", async () => {
    await setRecipeNotePinned("own", true);
    session.userId = "priya";
    expect((await setRecipeNotePinned("tip", true)).success).toBe(false);
    expect((await setRecipeNotePinned("own", false)).success).toBe(false);
    expect(await pinnedIds()).toEqual(["own"]);
  });

  it("refuses private notes, and doesn't admit other people's exist", async () => {
    await setRecipeNotePinned("tip", true);
    expect((await setRecipeNotePinned("sam-private", true)).success).toBe(
      false,
    );
    expect((await setRecipeNotePinned("priya-private", true)).error).toBe(
      "Note not found",
    );
    expect(await pinnedIds()).toEqual(["tip"]);
  });

  it("unpins a note its author makes private or deletes", async () => {
    await setRecipeNotePinned("tip", true);
    session.userId = "priya";
    const saved = { id: "tip", content: "Half the chili" };
    await updateRecipeNote({ ...saved, isPrivate: false });
    expect(await pinnedIds()).toEqual(["tip"]);
    await updateRecipeNote({ ...saved, isPrivate: true });
    expect(await pinnedIds()).toEqual([]);
    await updateRecipeNote({ ...saved, isPrivate: false });
    expect(await pinnedIds()).toEqual([]);

    session.userId = "sam";
    await setRecipeNotePinned("tip", true);
    session.userId = "priya";
    expect((await deleteRecipeNote("tip")).success).toBe(true);
    expect(await pinnedIds()).toEqual([]);
  });

  it("takes notes on any recipe the person can see", async () => {
    session.userId = "priya";
    const values = { content: "Good", isPrivate: false };
    expect(
      (await addRecipeNote({ ...values, recipeId: "chili" })).success,
    ).toBe(true);
    expect(
      (await addRecipeNote({ ...values, recipeId: "secret" })).success,
    ).toBe(false);
  });
});
