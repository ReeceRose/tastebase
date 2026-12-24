#!/bin/bash

# Makes a timestamped copy of the development database in backups/.
# Uses SQLite's online backup, so it's safe while the dev server is running
# and includes anything still in the write-ahead log.

set -euo pipefail

cd "$(dirname "$0")/.."

DB_FILE="${1:-tastebase.db}"
BACKUP_DIR="${2:-backups}"
KEEP=10

if [ ! -f "$DB_FILE" ]; then
    echo "❌ Database file '$DB_FILE' not found" >&2
    exit 1
fi

mkdir -p "$BACKUP_DIR"
BACKUP_FILE="$BACKUP_DIR/tastebase_$(date +%Y%m%d_%H%M%S).db"

# Written under a temporary name first, so a failed copy never looks like a
# good backup and never pushes an older one out.
PARTIAL="$BACKUP_FILE.partial"
trap 'rm -f "$PARTIAL"' EXIT

node -e '
const Database = require("better-sqlite3");
const [source, target] = process.argv.slice(1);

async function main() {
  const db = new Database(source, { readonly: true, fileMustExist: true });
  await db.backup(target);
  db.close();

  // Out of write-ahead mode, so the backup is a single file.
  const copy = new Database(target);
  copy.pragma("journal_mode = DELETE");
  const result = copy.pragma("quick_check", { simple: true });
  copy.close();
  if (result !== "ok") throw new Error(`Backup is damaged: ${result}`);
}

main().catch((error) => {
  console.error(`❌ Backup failed: ${error.message}`);
  process.exit(1);
});
' "$DB_FILE" "$PARTIAL"

mv "$PARTIAL" "$BACKUP_FILE"
echo "✅ Backed up $DB_FILE to $BACKUP_FILE ($(du -h "$BACKUP_FILE" | cut -f1 | tr -d ' '))"

# Names sort by date, so everything after the newest $KEEP is old.
ls -1r "$BACKUP_DIR"/tastebase_*.db | tail -n "+$((KEEP + 1))" | while IFS= read -r old; do
    rm -f -- "$old"
    echo "🧹 Removed old backup $old"
done
