# Testing guide

Tests use Vitest and Testing Library, and live in a `__tests__/` folder beside the code they cover. This folder holds only the shared setup.

```bash
pnpm run test                   # everything, once
pnpm run test:watch
pnpm run test:coverage
pnpm exec vitest run <file>     # one file
```

## Shared setup

`setup.ts` runs before every test file. It:

- replaces `next/navigation`, `next/headers` and `@/db` with stubs
- starts an MSW server that rejects unexpected network requests, and exports it as `server`
- clears mocks after each test

## Component tests

Tests run in Node by default. Start a component test with:

```tsx
// @vitest-environment jsdom
```

`src/components/layout/__tests__/keyboard-shortcut-provider.test.tsx` is an example.

## Database tests

Replace the stubbed `@/db` with an in-memory SQLite database that has the real migrations:

```ts
vi.mock("@/db", async () => {
  const { default: Database } = await import("better-sqlite3");
  const { drizzle } = await import("drizzle-orm/better-sqlite3");
  const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
  const schema = await import("@/db/schema");

  const testDb = drizzle(new Database(":memory:"), { schema });
  migrate(testDb, { migrationsFolder: "./src/db/migrations" });
  return { db: testDb };
});
```

`src/lib/server-actions/__tests__/journal-actions.test.ts` shows this with a mocked session.

## Import tests

`CLAUDE.md` describes the recipe import tests, including when it's right to accept a snapshot change.
