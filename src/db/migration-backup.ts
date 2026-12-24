import { mkdir, readdir, rename, unlink } from "node:fs/promises";
import path from "node:path";
import type Database from "better-sqlite3";
import { readMigrationFiles } from "drizzle-orm/migrator";

const BACKUPS_KEPT = 5;
const BACKUP_NAME = /^before-upgrade-.*\.db$/;

interface AppliedMigration {
  created_at: number | null;
}

function hasPendingMigrations(
  sqlite: Database.Database,
  migrationsFolder: string,
): boolean {
  const table = sqlite
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = '__drizzle_migrations'",
    )
    .get();
  // A new database has nothing to lose
  if (!table) return false;
  const last = sqlite
    .prepare(
      "SELECT created_at FROM __drizzle_migrations ORDER BY created_at DESC LIMIT 1",
    )
    .get() as AppliedMigration | null;
  if (!last) return false;
  const appliedUpTo = Number(last.created_at ?? 0);
  return readMigrationFiles({ migrationsFolder }).some(
    (migration) => migration.folderMillis > appliedUpTo,
  );
}

// Copies the database next to itself before an upgrade changes it, and keeps
// the newest few. Photos aren't included, because migrations never touch them.
export async function backUpBeforeMigrating(
  sqlite: Database.Database,
  databasePath: string,
  migrationsFolder: string,
  now: Date = new Date(),
): Promise<string | null> {
  if (!hasPendingMigrations(sqlite, migrationsFolder)) return null;

  const directory = path.join(path.dirname(databasePath), "backups");
  await mkdir(directory, { recursive: true });
  const stamp = now.toISOString().replace(/[:.]/g, "-");
  const target = path.join(directory, `before-upgrade-${stamp}.db`);
  await sqlite.backup(`${target}.part`);
  await rename(`${target}.part`, target);

  const backups = (await readdir(directory))
    .filter((name) => BACKUP_NAME.test(name))
    .sort()
    .reverse();
  for (const name of backups.slice(BACKUPS_KEPT)) {
    await unlink(path.join(directory, name));
  }
  return target;
}
