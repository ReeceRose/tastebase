import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { backUpBeforeMigrating } from "@/db/migration-backup";

const MIGRATIONS = "./src/db/migrations";

let directory = "";
let databasePath = "";
let sqlite: Database.Database;

function rewindOneMigration() {
  sqlite.exec(
    "DELETE FROM __drizzle_migrations WHERE created_at = (SELECT MAX(created_at) FROM __drizzle_migrations)",
  );
}

beforeEach(async () => {
  directory = await mkdtemp(path.join(tmpdir(), "tastebase-backup-"));
  databasePath = path.join(directory, "tastebase.db");
  sqlite = new Database(databasePath);
});

afterEach(async () => {
  sqlite.close();
  await rm(directory, { recursive: true, force: true });
});

describe("backing up before an upgrade", () => {
  it("skips a new database and one that's up to date", async () => {
    const back = () => backUpBeforeMigrating(sqlite, databasePath, MIGRATIONS);
    expect(await back()).toBeNull();
    migrate(drizzle(sqlite), { migrationsFolder: MIGRATIONS });
    expect(await back()).toBeNull();
  });

  it("saves a readable copy and keeps the newest five", async () => {
    migrate(drizzle(sqlite), { migrationsFolder: MIGRATIONS });
    sqlite.exec(
      "INSERT INTO users (id, name, email) VALUES ('u1', 'Ree', 'ree@example.com')",
    );
    rewindOneMigration();
    let latest: string | null = null;
    for (let day = 1; day <= 7; day++) {
      latest = await backUpBeforeMigrating(
        sqlite,
        databasePath,
        MIGRATIONS,
        new Date(Date.UTC(2026, 0, day)),
      );
    }
    const files = await readdir(path.join(directory, "backups"));
    expect(files).toHaveLength(5);
    const copy = new Database(latest ?? "", { readonly: true });
    expect(copy.prepare("SELECT name FROM users").get()).toEqual({
      name: "Ree",
    });
    copy.close();
  });
});
