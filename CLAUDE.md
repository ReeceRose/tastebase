# CLAUDE.md

Guidance for Claude Code (claude.ai/code) in this repository. `AGENTS.md` is the short version for other agents; keep the two consistent.

## What this is

Tastebase is a local-first recipe manager for a shared instance: a household, flatmates, a cooking club. It runs in Docker with SQLite and local file storage, with no cloud services. Everyone sees all public recipes plus their own private ones.

**Stack**: Next.js 16 (App Router, Server Actions), BetterAuth (email and password), SQLite with Drizzle and better-sqlite3, Tailwind CSS with ShadCN/UI, Zod, Pino, Vitest, Biome, pnpm. Environment variables are validated in `src/lib/config/env.ts` with `@t3-oss/env-nextjs`.

Next.js 16 differs from older versions. Check `node_modules/next/dist/docs/` before relying on an API or file convention from memory.

## Working rules

- **Never run `pnpm run dev` or `pnpm run build`** unless the user asks. They control the server.
- **Don't run type checking, linting or formatting** unless the user asks.
- Don't put secrets, `.env.local` or database files in commits.

## Commands

```bash
pnpm install && cp .env.example .env.local   # first-time setup, then fill in .env.local

pnpm run dev | build | start
pnpm run test                 # all tests once; test:watch, test:coverage
pnpm exec vitest run <file>   # one test file
pnpm run lint                 # Biome with --write: changes files
pnpm run lint:check           # Biome without changes, as CI runs it
pnpm run type-check

pnpm run db:generate          # migration from schema changes (read the migration notes below first)
pnpm run db:migrate           # apply migrations; the server also does this on start
pnpm run db:seed              # example household; replaces only @example.com members
pnpm run db:studio
pnpm run db:backup            # safe copy of tastebase.db into backups/, keeps the newest 10
pnpm run db:reset             # backs up, deletes and rebuilds the dev database, then seeds it
pnpm run dev:reset            # deletes EVERY recipe and tag, and the @example.com users
pnpm run dev:generate-test-data

pnpm run import:survey        # import real pages over the network and report problems
./scripts/release.sh          # tag a release (see Releases)
```

## Where code goes

```
src/app/(public)/            signed-out pages (sign-in, sign-up, password reset)
src/app/(dashboard)/         signed-in pages
src/app/api/                 route handlers: auth, health check, PDFs, image and video upload and serving
src/components/<purpose>/    ui, layout, auth, forms, lists, cards, modals, navigation, skeletons, pdf, recipes, theme
src/db/                      schema.<feature>.ts re-exported by schema.ts, migrations/, seed-data/
src/lib/server-actions/      <resource>-actions.ts
src/lib/auth/                BetterAuth config, client, auth and profile actions
src/lib/types/               types; shared enums in index.ts
src/lib/validations/         Zod schemas
src/lib/config/ logging/ utils/ and feature folders (import, menus, pdf, search, shopping, file-storage, video-embeds)
src/hooks/                   use-<name>.ts
src/proxy.ts                 route protection
```

- Route folders hold only route files (`page.tsx`, `layout.tsx`, `loading.tsx`, `route.ts`). Components, actions and helpers never live there.
- Group components by purpose, not feature: `forms/profile-form.tsx`, not `profile/profile-form.tsx`.
- **Always import through `@/`**, including in index files and re-exports. Never use `./` or `../`.
- Use `import type` for type-only imports.
- Create a directory before writing files into it.

**Adding a feature**: schema file, export it from `src/db/schema.ts`, migration, types and Zod schemas, server actions, components with skeletons, `page.tsx`, navigation link, tests.

### File sizes

Aim for 50–200 lines, so a file can be read in one go. Components 100–300, server action files 150–400, pages 50–150, utilities 50–200, type files 20–100. Split anything heading past 400, and don't let a file reach 1,000. Each file should have one purpose.

## Code standards

- **Never use `any`.** Avoid `unknown` too: define a proper type, and accept `unknown` only at a boundary such as a caught error, then narrow it.
- **Use `null` for "no value" in our own types**, not `undefined`. `undefined` is fine where React, Zod, Drizzle or another library needs it, for optional properties, and for the `.catch(() => undefined)` pattern below.
- **No inline string unions.** Any set of string values is an enum in `src/lib/types/index.ts` (`RecipeStatus.DRAFT`, `ButtonVariant.ACCENT`).
- **No inline `Pick` or `Omit`.** Export a named alias (`export type UserUpdateData = Pick<User, "name" | "email">`).
- **No static class methods.** Export functions.
- **No comments in JSX or UI components**, not even `{/* Header */}`.
- **`useId()` for element ids**, never a fixed string.
- `parseInt(value, 10)`: always pass the radix.
- Validate server action input with Zod.

### Loading and failure

Pages check the session, render the shell and stream the rest. Wrap every component that loads data in `Suspense` with a matching skeleton from `src/components/skeletons/`:

```tsx
export default async function RecipesPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/auth/sign-in");

  return (
    <Suspense fallback={<RecipeListSkeleton />}>
      <RecipeList />
    </Suspense>
  );
}
```

**A failed load must never look like an empty one.** When a page's main content can't load, return the failure and show it, so nobody thinks their recipes are gone. Quiet fallbacks are only for secondary panels, where the page still makes sense without them:

```ts
const [recipe, relatedRecipes] = await Promise.all([
  getRecipe(slug), // main content: let its failure show
  getRelatedRecipes(slug).catch(() => undefined), // side panel: leave it out
]);
```

### Skeleton keys

These patterns keep Biome's index-key rule happy. Use a literal array for a fixed count and `Array.from` for a variable one, with a key that says what it is, never `skeleton-${i}`:

```tsx
{[0, 1, 2].map((index) => (
  <Skeleton key={`history-item-${index}`} className="h-4 w-24" />
))}

{Array.from({ length: count }, (_, i) => (
  <Skeleton key={`plan-skeleton-${i + 1}`} className="h-5 w-24" />
))}
```

### Logging

Server code (actions, route handlers, proxy) logs with Pino, object first and message second. Client components use `console.error` and `console.warn`; Biome rejects other `console` calls outside `scripts/`. More in `docs/server-logging-guide.md`.

```ts
import { createOperationLogger, logError } from "@/lib/logging/logger"; // also createUserLogger(userId)

const logger = createOperationLogger("recipe-actions");
logger.info({ recipeId }, "Recipe saved");
logError(logger, "Failed to save recipe", error, { recipeId });
```

## Design system: Market Crate

Read `docs/design-system.md` and `docs/design-patterns.md` before building UI. (`docs/redesign/implementation-plan.md` records how the finished redesign was built.) Paper and ink neutrals, a leek-green sidebar, one turmeric accent, and a produce-colour **swatch** for every recipe and person.

- **Colour is identity**: swatches mark recipes, people and tags. UI chrome stays neutral.
- **One loud thing per screen**: a hero or tile grid; everything around it stays quiet.
- **Flat and solid**: no shadows on surfaces (floating layers only use `shadow-float`), 2px ink outlines for interactive things on paper.
- **Big type, few words**: Bricolage Grotesque, sentence case, Canadian English (favourite, colour).

```tsx
// ✅ Recipe and member colours come from the swatch helpers
const classes = swatchClasses(resolveSwatch(recipe.id, recipe.swatch));
<div className={cn("rounded-tile p-5", classes.bg, classes.fg)}>…</div>
<MemberAvatar userId={user.id} name={user.name} />

// ✅ Tokens and type scale
<h1 className="text-title">Recipes</h1>
<Panel title="Ingredients">…</Panel>
<Button variant={ButtonVariant.ACCENT}>Add a recipe</Button>

// ❌ Never hard-code colours or build class names at runtime
<Badge className="bg-red-600 text-white">Status</Badge>
<div className={`bg-${colour}-500`}>…</div>
```

- **Colours**: CSS variables and swatch classes only (`bg-background`, `text-muted-foreground`, `bg-swatch-tomato`)
- **Type**: `text-hero`, `text-display`, `text-title`, `text-heading`, `text-tile`, `text-lead`, `text-body`, `text-meta`, `text-caption`
- **Shape**: `rounded-hero` (28px), `rounded-tile` (22px), `rounded-control` (14px), `rounded-full` for chips and avatars
- **Spacing**: `px-5 lg:px-9` page gutter, `p-6` panels, `gap-4` grids, `space-y-8` between sections
- **Icons**: Lucide `h-4 w-4` inline, `h-5 w-5` in navigation; drop icons that only repeat their label
- **ShadCN**: check `src/components/ui/` first, then add official components with `npx shadcn@latest add <name>`

## Database

- Schema files: `schema.base.ts` (BetterAuth tables and user preferences), `schema.recipes.ts`, `schema.journal.ts`, `schema.menus.ts`, `schema.storage.ts`, all in `src/db/`.
- Migrations run on every server start, from `src/instrumentation.ts`.
- **Before pending migrations run, `src/db/migration-backup.ts` copies the database to `backups/` beside it** and keeps the newest five.
- Drizzle leaves `ON DELETE` out of `ALTER TABLE … ADD` for a new foreign key. Add it to the SQL by hand, as `0038_journal_cook_links.sql` does.
- **Stored files**: a photo or video belongs to one row. Check names with `isStoredImageName`, refuse ones already used, and delete through `deleteUnreferencedImages`/`deleteUnreferencedVideos` in `src/lib/file-storage/media-files.ts`. Unattached uploads are kept for 7 days. The image and video routes check `media-visibility.ts`.
- Server requests to addresses users supply go through `src/lib/import/fetch-page.ts`, which blocks private networks when connecting.
- **Migrations run inside a transaction with foreign keys on**, so `PRAGMA foreign_keys=OFF` in a generated migration does nothing. When Drizzle rebuilds a table (`__new_<table>`), dropping the old one cascades deletes to child tables: back the children up first and restore them, as `0031_journal_entry_recipes.sql` does. The running dev server applies new migrations as soon as `db:generate` writes them, so stop it before generating one you'll need to edit
- If better-sqlite3 can't find its bindings: `cd node_modules/.pnpm/better-sqlite3@*/node_modules/better-sqlite3 && pnpm run build-release`

## Features

- **Recipes**: public (whole instance) or private (author only). Ingredients, steps, photos, videos, notes, nutrition, cuisine and difficulty.
- **Organization**: private per-user lists and favourites, and instance-wide tags. Lists, favourites, tags, cuisine and difficulty all filter the recipe library. Search covers names, ingredients, steps, notes and tags. The search bar (⌘K) also finds menus by name or dish (`src/lib/search/menu-search.ts`) and pages by name.
- **Photos**: up to 10 MB each, JPEG, PNG or WebP, resized into variants in `uploads/recipe-images`.
- **Cooking Journal**: `/journal` is each person's timeline of things they made (tied to a recipe, with photos, date and rating) and notes (recipe optional). Entries are shared unless marked "only me"; a recipe's page merges its entries and house notes into one "From the house" feed (`house-feed.ts`), where the recipe's owner can pin one shared note (`recipe_notes.is_pinned`). Anyone who can see a recipe can add notes to it. Tables live in `src/db/schema.journal.ts` (an entry's recipes are rows in `journal_entry_recipes`, which keep the title after a recipe is deleted), actions in `journal-actions.ts`. Journal photos use the recipe image storage, so the unused-photo cleanup and account deletion must keep counting `journal_photos`. Look-back features (on this day, `/journal/[year]` review, `/journal/photos` wall, recipe history, old favourites) live in `journal-lookback-actions.ts`, and the `/journal/[year]/[month]` recap in `journal-month-actions.ts`; cook counts come from `recipe_cooks`, which journal cooks also write (with `journal_entry_id` set, so editing or deleting the entry corrects them). Cook moments are bucketed by the viewer's time zone from the `tz` cookie (`TimeZoneCookie` in the app shell); journal entries are stored as noon UTC on their day
- **Finishing in cook mode**: `recordRecipeCook` runs before the "How was it?" screen, so skipping loses nothing. The entry saved there isn't linked to that cook, so deleting the entry keeps the cook. A recipe's average has one definition, `averageRatingFor` in `src/lib/search/recipe-ratings.ts`: note stars plus the stars of single-recipe journal entries, with private ones counting only for their author
- **Other people's cooks and entries**: go through `src/lib/search/journal-visibility.ts` (`sharedByOthers`, `cookVisibleTo`) wherever they're listed or counted, so a private entry or recipe never shows
- **Home**: three dinner picks (rules in `src/lib/utils/dinner-picks.ts`, fixed per person per day; `/?picks=n` shows others), the next menu within 14 days, and "Around the house" (`src/lib/home/`)
- **Menus**: `/menus` plans a dated meal (Christmas, Thanksgiving). Tables in `src/db/schema.menus.ts`: `menus` (`event_date` is a plain `YYYY-MM-DD`), `menu_courses` (a fixed `MenuCourseKind` with its own serve time; `label` is reserved for custom courses later), `menu_items` (a recipe or just a name; keeps its title after the recipe is deleted) and `menu_tasks` (hand-written prep tasks, never generated, at a day offset from the event). Only the owner edits; shared menus are read-only for everyone else. A task links to a dish's steps by **step number**, because saving a recipe re-inserts its instructions with new ids; `step_snapshot` stores the steps' text so the page can flag "recipe changed". Actions are in `menu-actions.ts`, `menu-item-actions.ts` and `menu-task-actions.ts`, and loading in `src/lib/menus/menu-detail.ts`. `/api/menu-pdf/[slug]` renders the printed menu card (themes in `MenuPrintTheme`, one component each in `src/components/pdf/menu-card-*.tsx`, Cormorant Garamond for fine dining) and the prep sheet (`kind=prep`). Shopping lists exist for a menu and for one recipe (the ingredient panel's button, at its servings and units, via `/api/recipe-shopping-pdf/[slug]`); both load recipes and their linked recipes through `src/lib/shopping/shopping-recipe-data.ts`, share `ShoppingPrintDialog`, and render through `src/lib/pdf/render-shopping-pdf.tsx` (standard or simple style). Only a menu's list keeps combine and remove edits, behind its owner's "Edit list". `/recipes/[slug]/shopping` and `/menus/[slug]/shopping` are the tick-as-you-shop pages; ticks live in localStorage (`shopping-ticks.ts`), and a changed amount unticks its row

## Recipe import and video

English recipes only. `src/lib/import/import-recipe.ts` tries JSON-LD, then microdata, then page text, and page text must pass `pageTextIsRecipe` or nothing is filled in. `ingredient-parser.ts` reads each line in stages (amount, unit, second measures, adjustments, then name and notes via `ingredient-notes-split.ts`). `import-quality.ts` holds the row checks behind confidence scores and warnings.

Pasted text and photos go through `text-recipe-parser.ts`, which also reads headings it doesn't know ("Items", "What to do") from the lines that follow them (`text-line-kinds.ts`). Only these imports keep "Notes"/"Storage" sections (as recipe notes, via `tips`) and the first YouTube or Vimeo link (`text-video-link.ts`, as the video link); web pages ignore both.

Videos come from JSON-LD `VideoObject`s with a `contentUrl` (on a step or the recipe). The editor offers them next to the suggested photos; adding one downloads it (500 MB cap from `src/lib/config/video-limits.ts`, MP4 or WebM checked by its bytes) to `uploads/recipe-videos`, served with range support by `/api/recipes/videos/[filename]`. Rows live in `recipe_videos`: a video with `step_numbers` plays muted on that step and in cook mode, one without goes in the recipe's Video panel. Step tags share the editor's `photoTags`. Uploads go to `/api/recipes/videos/upload` as the raw file body. Downloads and uploads stream to disk through `saveRecipeVideo` and never sit whole in memory, and the upload path is left out of `src/proxy.ts`'s matcher because the proxy buffers request bodies and cuts them off at `proxyClientMaxBodySize`. The unused-file cleanup, recipe deletion and account deletion must keep counting `recipe_videos`.

YouTube and Vimeo players in the page itself (`page-video-embeds.ts`, including ones a site wraps, like King Arthur's `/media/oembed?url=`) are offered as embeds when they sit beside a step. They're saved as `recipe_videos` rows with `embed_url` and no `filename`, so code that touches video files must skip rows without one. `src/lib/video-embeds/check-embed.ts` asks the site's oEmbed endpoint whether a video still plays: at import (gone ones aren't offered) and again from the recipe page with `after()`, at most weekly. A gone embed gets `embed_gone_at`, is hidden from the recipe and cook mode, and is flagged in the editor. Network trouble never marks one gone.

A recipe-level `VideoObject` with no file but a YouTube or Vimeo `embedUrl`/`url` fills the recipe's video link (`videoWatchUrl`). `HowToTip`s are matched to the step they follow like step photos (`matchTips`) and land in that step's notes; tips before the first step or after the last, and any that won't fit the 200-character step notes, go in the recipe's notes. `totalTime` is stored in `recipes.total_time_minutes` only when it's longer than prep and cook together (resting, rising), and is never turned into a cook time; read a recipe's total through `recipeTotalMinutes`, or `TOTAL_MINUTES` in `recipe-search.ts`.

Nutrition comes only from structured data: `nutrition-parser.ts` reads schema.org `NutritionInformation` (JSON-LD or microdata) into per-serving numbers (kcal, g, mg) stored as JSON in `recipes.nutrition`; `src/lib/utils/nutrition.ts` lists the nutrients. Page text never fills it, and `html-to-text.ts` keeps stripping nutrition blocks so they don't become ingredients.

"Update from source" (editor header, or `/recipes/[slug]/edit?refresh=1`) re-reads `sourceUrl` without downloading anything and diffs it against the editor in `recipe-refresh.ts`. `list-alignment.ts` pairs similar lines in order; matched steps keep their key, so photo and video step tags follow them, and matched ingredients keep their linked recipe. Nothing saves until the user saves the editor.

An author's second measure and an adjustment stay in the ingredient name, as in `flour (125 g), plus 2 tbsp`, because `ingredient-scaling.ts` reads and scales them there. Everything else goes in `notes`.

The parser is split by stage: `ingredient-cleaning.ts` (clutter and amount spelling), `ingredient-measures.ts` (amounts, sizes and what follows the unit), `ingredient-vocabulary.ts` (the unit table), `ingredient-parser.ts` (one line) and `ingredient-list.ts` (sections and lists).

Tests that guard it:
- `ingredient-parser.test.ts`: exact cases. When a line parses badly, add it to "lines that have gone wrong before".
- `ingredient-grid.test.ts`: every combination of amount, unit, name, second measure and note.
- `real-ingredient-lines.test.ts`: about 1,900 real lines from about 30 sites. It checks rules (no broken rows, amounts the scaler can read, editor limits) and compares every line's output with `fixtures/real-ingredient-lines.snapshot.txt`. When a change is meant to alter output, read the snapshot diff line by line before accepting it with `pnpm exec vitest run -u`.
- `pnpm run import:survey`: imports real pages over the network and reports problems. It isn't run in CI, so run it after changing the parser or the page checks.

## Auth and environment

`src/proxy.ts` redirects signed-out visitors; new public routes need adding there. It only looks for a session cookie, so every page, action and route handler must check the session itself. BetterAuth's config is in `src/lib/auth/auth.ts`.

| Variable | |
| --- | --- |
| `DATABASE_URL` | Required. SQLite path |
| `BETTER_AUTH_SECRET` | Required. `openssl rand -base64 48`; never commit it |
| `BETTER_AUTH_URL` | Required. The address people use |
| `BETTER_AUTH_TRUSTED_ORIGINS` | Other addresses, comma-separated without spaces |
| `ALLOW_SIGN_UPS` | `false` stops new accounts; the first account always works (default `true`) |

## Testing

Test server actions, utilities and full workflows. Tests live in `__tests__/` beside the code and run in Node by default; start a component test with `// @vitest-environment jsdom`. `src/__tests__/setup.ts` replaces `@/db` with stubs, so database tests mock `@/db` with an in-memory SQLite database and run the real migrations (see `journal-actions.test.ts`). Mock external services.

## CI

`.github/workflows/ci.yml` runs on pull requests to `main`, pushes to `main` and `v*.*.*` tags.

1. **App**: `pnpm install --frozen-lockfile`, `pnpm run lint:check`, `pnpm run type-check`, `pnpm run test`
2. **Docker** (runs alongside App, one native runner per architecture, no layer cache):
   - PRs: builds `linux/amd64` to prove it builds. Nothing is pushed.
   - `main`: builds `linux/amd64` + `linux/arm64`. Nothing is pushed.
   - Tags: builds both and pushes untagged digests to GHCR using `GITHUB_TOKEN`
3. **Publish** (tags only, needs App and Docker): combines the digests and applies `ghcr.io/reecerose/tastebase:<version>` and `:latest`

Changes that only touch `site/`, `docs/`, Markdown files or `LICENSE` skip CI (tags always run). The `Release vX.Y.Z` commit on `main` skips its jobs because the tag's run tests the same code.

pnpm's version comes from the `packageManager` field in `package.json` (CI and the Dockerfile both read it), so bump it there. Dependabot (`.github/dependabot.yml`) opens weekly grouped PRs for npm packages and GitHub Actions.

Husky runs lint-staged (Biome) before each commit, and the type check and tests before each push. To match CI locally: `pnpm run lint:check && pnpm run type-check && pnpm run test`, then `docker build -t tastebase:test .`.

## Deployment

The published image is `ghcr.io/reecerose/tastebase`, run with `docker compose up -d` from `docker-compose.yml` and `.env.docker.example`. It's a multi-stage Node.js 24 Alpine build that runs as uid 1001, so host folders mounted into it must be owned by 1001. Volumes: `/app/data` (database) and `/app/uploads` (photos and videos). See `docs/DEPLOYMENT.md`.

## Releases

Full guide: `docs/RELEASES.md`. From `main`, run `./scripts/release.sh` (patch), `minor`, `major` or an explicit `vX.Y.Z`. The script:

1. Writes release notes from the commits since the last tag with `claude -p` (or the raw commit list if that fails)
2. Adds them to the top of `CHANGELOG.md` and sets the version in `package.json`
3. Commits `Release vX.Y.Z`, pushes, then creates and pushes the annotated tag
4. Creates the GitHub Release with the same notes

The tag makes CI publish `:X.Y.Z` and `:latest`. `CHANGELOG.md` is the source of truth; `##` is reserved for version headings.

## Marketing site

`site/` is the public website at https://tastebase.reecerose.com: plain HTML and CSS with no build step, deployed by Vercel as its own project (root directory `site`). It's separate from the Next.js app and excluded from Biome and the Docker image. `vercel.json` skips deploys when nothing in `site/` changed. Update `site/sitemap.xml`'s `lastmod` when page content changes, and keep `site/guide.html` in step with `docs/DEPLOYMENT.md`. The sample recipe's amounts come from the app's own conversion code: after changing it, run `pnpm exec tsx scripts/generate-site-recipe.ts`.
