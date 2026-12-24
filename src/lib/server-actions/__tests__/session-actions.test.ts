import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { sessions, users } from "@/db/schema.base";
import { revokeAllOtherSessions } from "@/lib/server-actions/session-actions";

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
    api: {
      getSession: async () => ({
        user: { id: "user-1" },
        session: { id: "this-laptop" },
      }),
    },
  },
}));

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));

function signedIn(id: string, userId: string) {
  return {
    id,
    userId,
    token: id,
    expiresAt: new Date(Date.now() + 60_000),
  };
}

describe("signing out everywhere else", () => {
  beforeEach(async () => {
    await db.delete(users);
    await db.insert(users).values([
      { id: "user-1", name: "Ree", email: "ree@example.com" },
      { id: "user-2", name: "Sam", email: "sam@example.com" },
    ]);
    await db
      .insert(sessions)
      .values([
        signedIn("this-laptop", "user-1"),
        signedIn("lost-phone", "user-1"),
        signedIn("sams-phone", "user-2"),
      ]);
  });

  it("keeps this session and other people's", async () => {
    const result = await revokeAllOtherSessions();
    expect(result).toMatchObject({ success: true, revokedCount: 1 });
    const left = await db.select({ id: sessions.id }).from(sessions);
    expect(left.map((row) => row.id).sort()).toEqual([
      "sams-phone",
      "this-laptop",
    ]);
  });
});
