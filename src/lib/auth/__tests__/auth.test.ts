import { eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { users } from "@/db/schema.base";
import { recipeImages, recipes } from "@/db/schema.recipes";
import { auth } from "@/lib/auth/auth";

const deletedFiles = vi.hoisted(() => [] as string[]);

vi.mock("@/db", async () => {
  const { default: Database } = await import("better-sqlite3");
  const { drizzle } = await import("drizzle-orm/better-sqlite3");
  const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
  const schema = await import("@/db/schema");

  const testDb = drizzle(new Database(":memory:"), { schema });
  migrate(testDb, { migrationsFolder: "./src/db/migrations" });
  return { db: testDb };
});

vi.mock("@/lib/config/env", () => ({
  env: {
    BETTER_AUTH_SECRET: "a-test-secret-that-is-long-enough-to-use",
    BETTER_AUTH_URL: "http://localhost:3000",
    ALLOW_SIGN_UPS: "true",
  },
}));

vi.mock("@/lib/file-storage", async (original) => ({
  ...(await original<typeof import("@/lib/file-storage")>()),
  deleteRecipeImage: async (filename: string) => {
    deletedFiles.push(filename);
    return true;
  },
}));

const PASSWORD = "a-good-password";

function signIn(email: string, password: string) {
  return auth.handler(
    new Request("http://localhost:3000/api/auth/sign-in/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:3000",
      },
      body: JSON.stringify({ email, password }),
    }),
  );
}

function signUp(email: string) {
  return auth.api.signUpEmail({
    body: { email, password: PASSWORD, name: "Zoë O'Brien" },
    asResponse: true,
  });
}

describe("auth", () => {
  it("pauses sign-in for an account after repeated wrong passwords", async () => {
    await signUp("zoe@example.com");
    for (let attempt = 0; attempt < 10; attempt++) {
      const wrong = await signIn("zoe@example.com", "not-the-password");
      expect(wrong.status).toBe(401);
    }
    expect((await signIn("zoe@example.com", PASSWORD)).status).toBe(429);
  });

  it("deletes an account's photos along with it", async () => {
    const response = await signUp("kim@example.com");
    const cookie = response.headers
      .getSetCookie()
      .map((value) => value.split(";")[0])
      .join("; ");
    const [kim] = await db
      .select()
      .from(users)
      .where(eq(users.email, "kim@example.com"));
    await db
      .insert(recipes)
      .values({ id: "soup", slug: "soup", userId: kim.id, title: "Soup" });
    await db.insert(recipeImages).values({
      id: "photo",
      recipeId: "soup",
      filename: "soup.jpg",
      mimeType: "image/jpeg",
      fileSize: 1,
      sortOrder: 0,
    });

    const deleted = await auth.api.deleteUser({
      body: { password: PASSWORD },
      headers: new Headers({ cookie }),
      asResponse: true,
    });
    expect(deleted.status).toBe(200);
    expect(await db.select().from(recipes)).toHaveLength(0);
    expect(deletedFiles).toEqual(["soup.jpg"]);
  });
});
