import { backUpBeforeMigrating } from "@/db/migration-backup";
import { createOperationLogger, logError } from "@/lib/logging/logger";

const logger = createOperationLogger("auto-migration");

let migrationPromise: Promise<void> | null = null;

export async function runMigrations() {
  if (migrationPromise) {
    return migrationPromise;
  }

  migrationPromise = (async () => {
    try {
      logger.info("Running auto migrations");

      const { drizzle } = await import("drizzle-orm/better-sqlite3");
      const Database = (await import("better-sqlite3")).default;
      const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");

      const databasePath = (process.env.DATABASE_URL || "tastebase.db").replace(
        "file:",
        "",
      );
      const sqlite = new Database(databasePath);
      const db = drizzle(sqlite);
      const migrationsFolder = "./src/db/migrations";

      try {
        const backup = await backUpBeforeMigrating(
          sqlite,
          databasePath,
          migrationsFolder,
        );
        if (backup) logger.info({ backup }, "Backed up before upgrading");
        migrate(db, { migrationsFolder });
      } finally {
        sqlite.close();
      }
      logger.info("Auto migrations completed successfully");
    } catch (error) {
      logError(logger, "Auto migration failed", error);
      // Throw in production too - if migrations fail, the app shouldn't start
      throw error;
    }
  })();

  return migrationPromise;
}
