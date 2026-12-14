# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Tastebase is a local-first recipe management application designed for shared instances where multiple users want to collect, organize, and manage their recipes together on the same server. Built for Docker deployment with local SQLite storage - no cloud dependencies, no subscriptions, just your group's recipe collection stored securely on your machine.

**Shared Instance Model**: Each user can create both public recipes (visible to all instance users) and private recipes (visible only to themselves). Users see all public recipes from other instance users plus all of their own recipes. Perfect for families, roommates, cooking clubs, restaurants, or any group sharing recipes.

The architecture is component-based with all components organized in `/src/components/` with appropriate subdirectories, making it easy to extend functionality.

## Tech Stack

- **Framework**: Next.js 16 with App Router and Server Actions
- **Authentication**: BetterAuth (email/password authentication)
- **Database**: Local SQLite + Drizzle ORM with better-sqlite3
- **UI**: Tailwind CSS + ShadCN/UI components
- **Testing**: Vitest for unit/integration tests
- **Environment**: @t3-oss/env-nextjs for type-safe validation
- **Deployment**: Docker with persistent local volumes
- **Logging**: Pino structured logging with context-aware loggers
- **File Storage**: Local filesystem for recipe images and attachments

## Server Logging

Use structured logging with pino for all server-side operations:

```typescript
// Operation logger for general operations
import { createOperationLogger, logError } from "@/lib/logging/logger";
const logger = createOperationLogger("operation-name");

// User-specific logger  
const userLogger = createUserLogger(userId);

// Recipe-specific logger
const recipeLogger = createOperationLogger("recipe-operations");

// Proper pino format: object first, message second
logger.info({ key: "value" }, "Operation completed");
logError(logger, "Error message", error, { context });
```

**Guidelines**: Use pino loggers for server-side code (API routes, server actions, middleware). Keep console.log for client-side React components and development debugging. See `/docs/server-logging-guide.md` for comprehensive examples.

## Development Commands

```bash
# Initial Setup
pnpm install
cp .env.example .env.local  # Then fill in environment variables

# Database Operations
pnpm run db:migrate          # Run pending migrations
pnpm run db:seed            # Seed development data
pnpm run db:generate        # Generate migration from schema changes
pnpm run db:studio          # Open Drizzle Studio

# Development
pnpm run dev                # Start development server
pnpm run build             # Build for production
pnpm run start             # Start production server

# Testing
pnpm run test              # Run unit tests
pnpm run test:coverage     # Run tests with coverage report
pnpm run test:watch        # Run tests in watch mode

# Code Quality
pnpm run lint              # Run ESLint
pnpm run type-check        # Run TypeScript checks
pnpm run unused-code           # Find unused code (quick)
pnpm run unused-code:verbose   # Find unused code (detailed)
pnpm run unused-code:json      # Output results as JSON
pnpm run unused-code:ci        # CI mode (fails if unused code found)
pnpm run large-files           # Find large files (≥5KB)
pnpm run large-files:verbose   # Find large files (detailed)
pnpm run small-files           # Find small files (≤1KB) - detect empty files
pnpm run small-files:verbose   # Find small files (detailed)
pnpm run import-issues         # Find import problems (circular deps, unused imports)
pnpm run import-issues:verbose # Find import problems (detailed output)
pnpm run import-issues:circular # Only check circular dependencies
pnpm run import-issues:relative # Only check relative import violations
pnpm run import-issues:unused  # Only check unused imports
pnpm run import-issues:ci      # CI mode (fails on critical import issues)
pnpm run code-quality          # Find code quality issues (debug code, TODOs, type safety)
pnpm run code-quality:verbose  # Find code quality issues (detailed output)
pnpm run code-quality:debug    # Only check debug code (console.log, debugger)
pnpm run code-quality:todos    # Only check TODO/FIXME comments
pnpm run code-quality:types    # Only check type safety issues (any, @ts-ignore)
pnpm run code-quality:ci       # CI mode (fails on critical quality issues)
pnpm run architecture          # Validate architecture patterns and organization
pnpm run architecture:verbose  # Architecture validation (detailed output)
pnpm run architecture:routes   # Only check route structure violations
pnpm run architecture:imports  # Only check import path violations
pnpm run architecture:features # Only check feature organization issues
pnpm run architecture:size     # Only check file size issues
pnpm run architecture:naming   # Only check naming convention violations
pnpm run architecture:ci       # CI mode (fails on critical architecture violations)
pnpm run test-coverage         # Analyze test coverage and identify gaps
pnpm run test-coverage:verbose # Test coverage analysis (detailed output)
pnpm run test-coverage:untested # Only show untested files
pnpm run test-coverage:critical # Only show critical files without tests
pnpm run test-coverage:components # Only analyze component test coverage
pnpm run test-coverage:actions # Only analyze server action test coverage
pnpm run test-coverage:ci      # CI mode (fails on critical coverage gaps)
pnpm run performance           # Analyze performance bottlenecks and optimization opportunities
pnpm run performance:verbose   # Performance analysis (detailed output with suggestions)
pnpm run performance:blocking  # Only check blocking operations (sync file I/O, crypto)
pnpm run performance:queries   # Only check database query efficiency (N+1, missing limits)
pnpm run performance:render    # Only check React render performance issues
pnpm run performance:bundle    # Only check bundle size optimization opportunities
pnpm run performance:async     # Only check async pattern issues (error handling, parallelization)
pnpm run performance:ci        # CI mode (fails on critical performance issues)

# Comprehensive Health Checks
pnpm run health-check          # Run all codebase health checks
pnpm run health-check:quick    # Quick critical checks only (fast PR feedback)
pnpm run health-check:critical # Only critical health checks
pnpm run health-check:verbose  # Detailed output for all checks
pnpm run health-check:failed   # Show only failed checks in summary
pnpm run health-check:ci       # CI mode with proper exit codes
pnpm run health-check:full-report # Comprehensive detailed report with complete output

# Usage Analysis
pnpm run check-usage           # Analyze usage patterns for files/components
pnpm run check-usage:imports   # Quick file import check (recommended)
pnpm run check-usage:verbose   # Detailed analysis with debug info
pnpm run check-usage:json      # JSON output for automation

# Local Deployment (Docker)
docker compose up -d      # Start Tastebase locally
docker compose down       # Stop Tastebase
docker compose pull       # Update to latest version

# Releases
./scripts/release.sh      # Tag a release; CI publishes the image (docs/RELEASES.md)
```

## Marketing Site

`site/` is the public website at https://tastebase.reecerose.com: plain HTML and CSS with no build step, deployed by Vercel as its own project (root directory `site`). It's separate from the Next.js app and excluded from Biome and the Docker image. `vercel.json` skips deploys when nothing in `site/` changed. Update `site/sitemap.xml`'s `lastmod` when page content changes, and keep `site/guide.html` in step with `docs/DEPLOYMENT.md`. The sample recipe's amounts come from the app's own conversion code: after changing it, run `pnpm exec tsx scripts/generate-site-recipe.ts`.

## CI/CD Integration

One workflow, `.github/workflows/ci.yml`, modelled on the Reclaim repo. It runs on pull requests to `main`, pushes to `main`, and `v*.*.*` tags.

### Jobs

1. **App**: `pnpm install --frozen-lockfile`, `pnpm run lint:check`, `pnpm run type-check`, `pnpm run test`
2. **Docker** (runs alongside App, one native runner per architecture, no layer cache):
   - PRs: builds `linux/amd64` to prove it builds. Nothing is pushed.
   - `main`: builds `linux/amd64` + `linux/arm64`. Nothing is pushed.
   - Tags: builds both and pushes untagged digests to GHCR using `GITHUB_TOKEN`
3. **Publish** (tags only, needs App and Docker): combines the digests and applies `ghcr.io/reecerose/tastebase:<version>` and `:latest`

Changes that only touch `site/`, `docs/`, Markdown files or `LICENSE` skip CI (tags always run). The `Release vX.Y.Z` commit on `main` skips its jobs because the tag's run tests the same code.

pnpm's version comes from the `packageManager` field in `package.json` (CI and the Dockerfile both read it), so bump it there. Dependabot (`.github/dependabot.yml`) opens weekly grouped PRs for npm packages and GitHub Actions.

The health check scripts (`pnpm run health-check`, `architecture`, `import-issues`, etc.) are **not** run in CI. Run them locally; `pnpm run health-check:quick` covers the critical ones (debug code, relative imports, circular dependencies).

### Testing locally

```bash
pnpm run lint:check && pnpm run type-check && pnpm run test   # matches the App job
docker build -t tastebase:test .                                # matches the Docker job
```

## Architecture Patterns

### Component-Based Structure
Components are organized in `/src/components/` with generic subdirectories by purpose:

```
src/components/
├── ui/                      # ShadCN base UI components
├── layout/                  # Dashboard layout components
├── auth/                    # Authentication forms and components
├── forms/                   # All form components (recipe forms, user forms, etc.)
├── lists/                   # List and table components
├── cards/                   # Card components for displaying data
├── modals/                  # Modal and dialog components
├── navigation/              # Navigation components
└── skeletons/               # All loading state components

src/lib/
├── auth/                   # Authentication logic and server actions
├── server-actions/         # Server Actions for CRUD operations
├── types/                  # TypeScript type definitions
├── validations/           # Zod schemas
└── utils/                 # Helper functions and utilities

src/hooks/                 # Global custom React hooks
└── use-<hook-name>.ts
```

### Database Schema Organization
- `db/schema.base.ts` - Base auth schema (BetterAuth tables)
- `db/schema.recipes.ts` - Recipe-specific tables and relationships
- `db/schema.ts` - Main export combining all schemas
- `db/migrations/` - Auto-generated migration files

### Route Structure
- `src/app/(public)/` - Unauthenticated pages (sign-in, sign-up, landing)
- `src/app/(dashboard)/` - Protected dashboard pages (should ONLY contain page.tsx files)
- `src/app/api/` - API routes (primarily webhooks)

**Important**: Route directories should be kept minimal and only contain page.tsx files. All components should live in `/src/components/` organized by generic purpose (forms, lists, cards, etc.), and server actions should live in `/src/lib/server-actions/` or `/src/lib/auth/`.

### Shared Code Organization
- `src/components/ui/` - ShadCN base UI components
- `src/components/layout/` - Shared dashboard layout components
- `src/lib/` - Shared utilities organized by category:
  - `src/lib/auth/` - Authentication configuration, client, and server actions
  - `src/lib/config/` - Environment variables and configuration
  - `src/lib/logging/` - Structured logging utilities with Pino
  - `src/lib/utils/` - General utilities (cn, date formatting, error handling)
- `src/hooks/` - Global custom React hooks

## Recipe Management Features

Tastebase provides comprehensive recipe management capabilities for shared instances:

### Core Recipe Features
- **Recipe Storage**: Create, edit, and organize recipes with instance-wide sharing
- **Ingredient Management**: Track ingredients with quantities and units
- **Recipe Organization**: Private per-user lists and favourites, instance-wide tags, and cuisine and difficulty fields, all usable as filters in the recipe library
- **Recipe Images**: Upload and store recipe photos locally
- **Recipe Notes**: Add personal notes and modifications to recipes
- **Recipe Search**: Find recipes by name, ingredients, or tags across all accessible recipes
- **Privacy Controls**: Public recipes (shared with all instance users) or private recipes (personal only)
- **Cooking Journal**: `/journal` is each person's timeline of things they made (tied to a recipe, with photos, date and rating) and notes (recipe optional). Entries are shared unless marked "only me"; a recipe's page shows its cook log. Tables live in `db/schema.journal.ts` (an entry's recipes are rows in `journal_entry_recipes`, which keep the title after a recipe is deleted), actions in `journal-actions.ts`. Journal photos use the recipe image storage, so the unused-photo cleanup and account deletion must keep counting `journal_photos`. Look-back features (on this day, `/journal/[year]` review, `/journal/photos` wall, recipe history, old favourites) live in `journal-lookback-actions.ts`, and the `/journal/[year]/[month]` recap in `journal-month-actions.ts`; cook counts come from `recipe_cooks`, which journal cooks also write. Cook moments are bucketed by the viewer's time zone from the `tz` cookie (`TimeZoneCookie` in the app shell); journal entries are stored as noon UTC on their day
- **Menus**: `/menus` plans a dated meal (Christmas, Thanksgiving). Tables in `db/schema.menus.ts`: `menus` (`event_date` is a plain `YYYY-MM-DD`), `menu_courses` (a fixed `MenuCourseKind` with its own serve time; `label` is reserved for custom courses later), `menu_items` (a recipe or just a name; keeps its title after the recipe is deleted) and `menu_tasks` (hand-written prep tasks, never generated, at a day offset from the event). Only the owner edits; shared menus are read-only for everyone else. A task links to a dish's steps by **step number**, because saving a recipe re-inserts its instructions with new ids; `step_snapshot` stores the steps' text so the page can flag "recipe changed". Actions are in `menu-actions.ts`, `menu-item-actions.ts` and `menu-task-actions.ts`, and loading in `src/lib/menus/menu-detail.ts`. `/api/menu-pdf/[slug]` renders the printed menu card (themes in `MenuPrintTheme`, one component each in `src/components/pdf/menu-card-*.tsx`, Cormorant Garamond for fine dining) and the prep sheet (`kind=prep`). Shopping lists exist for a menu and for one recipe (the ingredient panel's button, at its servings and units, via `/api/recipe-shopping-pdf/[slug]`); both load recipes and their linked recipes through `src/lib/shopping/shopping-recipe-data.ts`, share `ShoppingPrintDialog`, and render through `src/lib/pdf/render-shopping-pdf.tsx` (standard or simple style). Only a menu's list keeps combine and remove edits

### Database Schema Structure
```typescript
// Recipe-related tables:
// - recipes (main recipe data)
// - recipe_ingredients (structured ingredients)
// - recipe_instructions (step-by-step instructions)  
// - recipe_tags (tagging system)
// - recipe_images (image metadata)
// - recipe_notes (user notes)
```

### File Storage
- Recipe images stored locally in `./uploads` directory
- Configurable file size limits and supported formats
- Automatic image optimization and thumbnails

## Recipe Import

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

## Key Features & Implementation

### Authentication (BetterAuth)
- `src/proxy.ts` handles route protection
- Simple email/password authentication for shared instance recipe management
- User profile management integrated with custom database schema
- Session management with secure cookie handling
- Multi-user instance features with privacy controls

### Database (SQLite + Drizzle)
- Local SQLite database with better-sqlite3 driver
- Type-safe queries with Drizzle ORM
- Modular schema approach - recipe schema in `schema.recipes.ts`
- Database connection and migrations in `db/index.ts` and `db/migrate.ts`
- Persistent local storage for recipes, ingredients, and user data
- **Migrations run inside a transaction with foreign keys on**, so `PRAGMA foreign_keys=OFF` in a generated migration does nothing. When Drizzle rebuilds a table (`__new_<table>`), dropping the old one cascades deletes to child tables: back the children up first and restore them, as `0031_journal_entry_recipes.sql` does. The running dev server applies new migrations as soon as `db:generate` writes them, so stop it before generating one you'll need to edit
- **Troubleshooting**: If better-sqlite3 fails to install, manually build with: `cd node_modules/.pnpm/better-sqlite3@*/node_modules/better-sqlite3 && pnpm run build-release`

### Recipe Management Features
- **Recipe Storage**: Create, edit, and organize recipes with public/private sharing
- **Ingredient Management**: Track ingredients with quantities and units
- **Recipe Organization**: Private per-user lists and favourites, instance-wide tags, and cuisine and difficulty fields, all usable as filters in the recipe library
- **Recipe Images**: Upload and store recipe photos locally
- **Recipe Notes**: Add personal notes and modifications to recipes
- **Recipe Search**: Find recipes by name, ingredients, or tags across shared instance collection
- **Privacy Controls**: Mark recipes as public (visible to all instance users) or private (personal only)

### UI Components (ShadCN)
- Base components in `src/components/ui/`
- Components organized by purpose: `src/components/forms/`, `src/components/lists/`, `src/components/cards/`, etc.
- **ALWAYS use official ShadCN components when adding new UI** - install via `npx shadcn@latest add <component-name>`
- **ALWAYS create Skeleton components for any dynamic data** in `src/components/skeletons/`
- Consistent theming via CSS variables
- Responsive design with Tailwind CSS

## Design System

**📖 [Complete Design System Documentation](./docs/design-system.md)**

Tastebase uses the "Market Crate" design system: paper and ink neutrals, a leek-green sidebar, one turmeric accent, and a produce-colour **swatch** for every recipe and person. The redesign is complete; `docs/redesign/implementation-plan.md` records how it was built.

### Core Design Principles
- **Colour is identity**: swatches mark recipes, people and tags. UI chrome stays neutral.
- **One loud thing per screen**: a hero or tile grid; everything around it stays quiet.
- **Flat and solid**: no shadows on surfaces (floating layers only use `shadow-float`), 2px ink outlines for interactive things on paper.
- **Big type, few words**: Bricolage Grotesque, sentence case, Canadian English (favourite, colour).

### Quick Reference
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

### Key Guidelines
- **Colours**: CSS variables and swatch classes only (`bg-background`, `text-muted-foreground`, `bg-swatch-tomato`)
- **Type**: `text-hero`, `text-display`, `text-title`, `text-heading`, `text-tile`, `text-lead`, `text-body`, `text-meta`, `text-caption`
- **Shape**: `rounded-hero` (28px), `rounded-tile` (22px), `rounded-control` (14px), `rounded-full` for chips and avatars
- **Spacing**: `px-5 lg:px-9` page gutter, `p-6` panels, `gap-4` grids, `space-y-8` between sections
- **Icons**: Lucide `h-4 w-4` inline, `h-5 w-5` in navigation; drop icons that only repeat their label

**📋 [Design Patterns & Examples](./docs/design-patterns.md)**

Patterns for colours, page headers, panels, chips, empty states, loading and buttons.

## Environment Variables

Required variables (see `.env.example`):
```bash
# Database
DATABASE_URL=

# Authentication
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=

# Sign-ups (optional)
ALLOW_SIGN_UPS=              # false stops new accounts; the first account always works (default: true)
```

### Generating the Auth Secret

```bash
openssl rand -base64 48
```

Store it securely and never commit it to version control.

## Adding New Features

Follow this step-by-step process to add new features consistently:

1. **Create Component Directories (as needed):**
   ```bash
   mkdir -p src/components/forms
   mkdir -p src/components/lists
   mkdir -p src/components/cards
   mkdir -p src/components/skeletons
   ```

2. **Add Database Schema (if needed):**
   ```typescript
   // db/schema.<feature>.ts
   export const <feature>Table = sqliteTable('<feature>', {
     id: text('id').primaryKey(),
     // ... other fields
   });
   ```

3. **Export Schema:**
   ```typescript
   // db/schema.ts
   export * from './schema.<feature>';
   ```

4. **Generate and Run Migration:**
   ```bash
   pnpm run db:generate && pnpm run db:migrate
   ```

5. **Create Server Actions:**
   ```typescript
   // src/lib/server-actions/<feature>-actions.ts
   "use server";
   import { headers } from "next/headers";
   import { auth } from "@/lib/auth/auth";
   // ... implement CRUD operations
   ```

6. **Create Components with Skeletons:**
   ```typescript
   // src/components/forms/recipe-form.tsx
   // src/components/lists/recipe-list.tsx
   // src/components/cards/recipe-card.tsx
   // src/components/skeletons/recipe-form-skeleton.tsx
   ```

7. **Add Types and Validations:**
   ```typescript
   // src/lib/types/<feature>-types.ts
   // src/lib/validations/<feature>-schemas.ts
   ```

8. **Add Route Page:**
   ```typescript
   // src/app/(dashboard)/<feature>/page.tsx (ONLY the page component)
   ```

9. **Update Navigation:**
   Add links to dashboard layout navigation

## Testing Strategy

- Unit tests for server actions and utilities
- Component tests for UI interactions (tests run in Node by default; start a component test file with `// @vitest-environment jsdom`)
- Integration tests for full workflows (auth, CRUD)
- Database tests use separate test database
- Mock external services in tests

## Deployment Notes

**Tastebase is designed for local Docker deployment:**

- **Docker-first**: Published image `ghcr.io/reecerose/tastebase`; users run `docker compose up -d` with `docker-compose.yml` and `.env.docker.example`
- **Minimal runtime**: Optimized Alpine-based image with Node.js 24 for best performance
- **Local SQLite**: Database stored in Docker volumes for persistence (`/app/data`)
- **Image uploads**: Recipe images stored in separate volume (`/app/uploads`)
- **No cloud dependencies**: Everything runs on your local machine
- **Data ownership**: Your recipes stay on your computer
- **Persistent storage**: Docker volumes ensure data survives container restarts
- **Simple updates**: Pull new versions without losing data

### Docker Image Optimization

The Dockerfile uses multi-stage builds for maximum efficiency:
- **Base stage**: Node.js 24 Alpine (minimal base image)
- **Dependencies**: Separate dev and production dependency stages
- **Builder**: Compiles application with all build tools
- **Runtime**: Minimal production image with only necessary files
- **Security**: Non-root user (uid 1001, so host-folder mounts must be owned by 1001), proper signal handling with dumb-init
- **Volumes**: Persistent mounts for database (`/app/data`) and uploads (`/app/uploads`)

### Release Process

Copied from the Reclaim repo. Full guide: `docs/RELEASES.md`.

```bash
./scripts/release.sh          # patch bump
./scripts/release.sh minor    # or major, or an explicit vX.Y.Z
```

The script, run from `main`:
1. Generates release notes from commits since the last tag with `claude -p` (falls back to the raw commit list)
2. Adds the entry to the top of `CHANGELOG.md` and sets `package.json`'s `version`
3. Commits `Release vX.Y.Z`, pushes, creates and pushes the annotated tag
4. Creates the GitHub Release with `gh`, using the same notes

Pushing the tag triggers CI, which publishes `ghcr.io/reecerose/tastebase:X.Y.Z` and `:latest`. `CHANGELOG.md` is the source of truth; `##` is reserved for version headings.

## Common Workflows

**Adding a CRUD resource:**
1. Follow the "Adding New Features" process above
2. Create server actions with Zod validation in `src/lib/server-actions/<resource>-actions.ts`
3. Build UI components organized by purpose: forms in `src/components/forms/`, lists in `src/components/lists/`, etc.
4. Create skeleton components in `src/components/skeletons/`
5. Add routes (ONLY page.tsx files) and navigation
6. Write tests for the new functionality

**Key Principles:**
- Keep route directories minimal (only page.tsx files)
- Components go in `/src/components/` organized by generic purpose (forms, lists, cards, etc.)
- Server actions go in `/src/lib/server-actions/`
- Shared utilities go in `/src/lib/`
- Always create skeleton components for loading states in `/src/components/skeletons/`
- Use TypeScript path aliases (@/) for all imports

**Modifying recipe management:**
1. Add new recipe fields to database schema
2. Update validation schemas and types
3. Modify UI components for new functionality
4. Test recipe operations and data integrity

**Adding authentication features:**
1. Configure additional providers in BetterAuth configuration
2. Update `src/proxy.ts` for new protected routes
3. Extend user schema if additional fields needed
4. Update profile management components

## Development Preferences

**CRITICAL**: Never run dev server (`pnpm run dev`) or build commands (`pnpm run build`) automatically. Only run these if explicitly requested by the user. Focus on implementing functionality and let the user control when to start/build the server.

**IMPORTANT**: Do not run type checking, linting, formatting, or build commands unless explicitly requested by the user. Focus on implementing functionality and let the user decide when to run quality checks.

### Optimal File Sizes for LLM Processing

To ensure efficient code analysis and minimal context consumption, follow these file size guidelines:

#### **Sweet Spot: 50-200 lines** ⭐
- Best performance for analysis, debugging, and modifications
- Full context visibility - entire file can be processed at once
- Quick processing with minimal context consumption

#### **File Type Specific Recommendations:**

**React Components: 100-300 lines**
```typescript
// Ideal component structure
- Imports/types: 10-30 lines
- Component logic: 50-200 lines  
- Exports: 5-10 lines
```

**Server Actions: 150-400 lines**
```typescript
// Good server action file
- Imports/types: 20-50 lines
- 3-8 related functions: 100-300 lines
- Error handling included
```

**Page Files (Next.js): 50-150 lines**
```typescript
// Ideal Next.js page
- Minimal logic (data fetching only)
- Component composition
- Metadata exports
```

**Utility Files: 50-200 lines**
```typescript
// Perfect utility module
- Single responsibility
- Well-focused functions
- Easy to understand at a glance
```

**Type Definition Files: 20-100 lines**
```typescript
// Focused type definitions
- Related types grouped together
- Clear interfaces and types
```

#### **Performance Guidelines:**
- **200-400 lines**: Still great - may need 2-3 reads for complex files
- **400-800 lines**: Workable but requires multiple reads, higher context usage
- **800+ lines**: Challenging - significant context overhead, risk of missing details

#### **Red Flags (Avoid These):**
- **1000+ lines**: Hard to analyze completely, suggests need for refactoring
- **Complex nested logic in large files**: Multiple responsibilities mixed together
- **Monster components**: Break into smaller, focused components

#### **Best Practices for LLM-Friendly Code:**
1. **Single Responsibility Principle**: Each file should have one clear purpose
2. **Logical Organization**: Consistent structure (imports → types → main logic → exports)
3. **Break Up Large Files**: Use feature directories and component composition

### Critical Requirements
- **ALWAYS create directories before writing files** - Use `mkdir -p` to ensure directory structure exists before creating any files
- **ALWAYS use TypeScript path aliases with @/ prefix** - Never use relative imports (./,../). Always use @/ even in index.ts files, internal exports, and ALL export statements
- **ALWAYS use TypeScript type-only imports** - Use `import type { SomeType } from "@/types/something"` for type-only imports

### Code Standards
- **NEVER use TypeScript `any`, `unknown`, or `undefined` types** - This is absolutely forbidden. Always define proper types, interfaces, or use specific union types. Use `null` for nullable values, not `undefined`. This is a critical requirement for type safety and code quality.
- **NEVER use inline union types with string literals** - This is absolutely forbidden. Always use enums or type aliases from `/src/lib/types/index.ts`. Examples of what to NEVER do:
  ```typescript
  // ❌ FORBIDDEN - Inline union types
  type Status = "pending" | "approved" | "rejected";
  interface Props { variant: "primary" | "secondary" | "destructive"; }
  const theme: "light" | "dark" | "system" = "light";
  
  // ✅ REQUIRED - Use enums or type aliases
  enum Status { PENDING = "pending", APPROVED = "approved", REJECTED = "rejected" }
  interface Props { variant: ButtonVariant; }
  const theme: Theme = Theme.LIGHT;
  ```
- **ALWAYS create enums for business logic values** - Any set of string literal values used in business logic must be defined as an enum in `/src/lib/types/index.ts`:
  ```typescript
  // ✅ Correct approach for any string literal values
  export enum RecipeStatus {
    DRAFT = "draft",
    PUBLISHED = "published", 
    ARCHIVED = "archived"
  }
  
  // ✅ Then use throughout codebase
  interface Recipe { status: RecipeStatus; }
  const recipe = { status: RecipeStatus.PUBLISHED };
  ```
- **ALWAYS create type aliases for Pick/Omit patterns** - Never use inline Pick/Omit types. Create reusable type aliases:
  ```typescript
  // ❌ FORBIDDEN - Inline Pick/Omit
  function updateUser(data: Pick<User, "name" | "email">) {}
  function createPost(data: Omit<Post, "id" | "createdAt">) {}
  
  // ✅ REQUIRED - Type aliases in /src/lib/types/index.ts
  export type UserUpdateData = Pick<User, "name" | "email">;
  export type PostCreateData = Omit<Post, "id" | "createdAt">;
  
  // ✅ Then use throughout codebase
  function updateUser(data: UserUpdateData) {}
  function createPost(data: PostCreateData) {}
  ```
- **NEVER use static methods on classes** - This causes biome linting issues. Use regular exported functions instead of class static methods
- **NEVER ADD ANY COMMENTS IN UI/JSX CODE** - This is a strict requirement. No comments in JSX, components, or UI code.
- **NO COMMENTS IN COMPONENTS** - Do not add explanatory comments like `{/* Header */}` or `{/* Main content */}` in React components
- **ALWAYS use Suspense for data loading** - For locally hosted apps, prioritize Suspense + streaming over server-side rendering for better perceived performance and user experience. Wrap every dynamic data loading component in a Suspense component with a Skeleton fallback.
- When creating a fixed size of elements in the UI, use [0,1,..] instead of Array.from()
- Always check the @src/components/ui/ folder before installing new ShadCN components
- **Error Handling**: Always use `.catch(() => undefined)` on Promise.all calls to ensure graceful failure handling:
```typescript
const [data1, data2] = await Promise.all([
  getData1().catch(() => undefined),
  getData2().catch(() => undefined),
]);
```
- **parseInt Usage**: Always include a radix parameter of 10 when using parseInt to avoid unexpected behavior with leading zeros or hex values:
```typescript
// ✅ Correct
const num = parseInt(value, 10);

// ❌ Incorrect - may cause unexpected behavior
const num = parseInt(value);
```
- **ALWAYS use React useId() for dynamic IDs** - NEVER use static string IDs in React components. This prevents DOM ID conflicts when components are used multiple times:
```typescript
// ✅ Correct - Dynamic IDs with useId()
import { useId } from "react";

function MyComponent() {
  const nameId = useId();
  const emailId = useId();
  
  return (
    <div>
      <Label htmlFor={nameId}>Name</Label>
      <Input id={nameId} />
      <Label htmlFor={emailId}>Email</Label>
      <Input id={emailId} />
    </div>
  );
}

// ❌ Incorrect - Static IDs cause conflicts
function BadComponent() {
  return (
    <div>
      <Label htmlFor="name">Name</Label>
      <Input id="name" />
      <Label htmlFor="email">Email</Label>
      <Input id="email" />
    </div>
  );
}
```

### **CRITICAL: Skeleton Component Key Patterns**
**EXTREMELY IMPORTANT**: When creating skeleton components, use these exact patterns to prevent Biome linting issues:

**Fixed-Size Arrays (Use Direct Array):**
```typescript
// ✅ CORRECT - from billing-history.tsx
{[0, 1, 2].map((index) => (
  <div
    key={`history-item-${index}`}
    className="flex items-center justify-between p-4 border rounded-lg"
  >
    <Skeleton className="h-4 w-24" />
  </div>
))}
```

**Dynamic Arrays (Use Array.from with proper keys):**
```typescript
// ✅ CORRECT - from plan-cards-skeleton.tsx  
{Array.from({ length: count }, (_, i) => (
  <Card key={`plan-skeleton-${i + 1}`} className="border-muted/30">
    <Skeleton className="h-5 w-24" />
  </Card>
))}
```

**Key Requirements:**
- **Fixed arrays**: ALWAYS use `[0, 1, 2]` directly, NEVER `Array.from()` for fixed sizes
- **Dynamic arrays**: ALWAYS use `Array.from({ length: count }, (_, i) =>` with descriptive keys
- **Keys**: ALWAYS use descriptive template literals like `history-item-${index}` or `plan-skeleton-${i + 1}`
- **NEVER use generic keys** like `skeleton-${i}` - be descriptive about what you're skeletoning

## Suspense + Streaming Pattern (REQUIRED)

**For locally hosted apps like TasteBase, ALWAYS prefer Suspense streaming over full server-side rendering.**

### ✅ Correct Suspense Pattern

**Page Structure:**
```typescript
// src/app/dashboard/page.tsx
import { Suspense } from "react";
import { DashboardStats } from "@/components/cards/dashboard-stats";
import { DashboardStatsSkeleton } from "@/components/skeletons/dashboard-stats-skeleton";

export default async function DashboardPage() {
  // Only do AUTH on server (fast ~50ms)
  const session = await auth.api.getSession();
  if (!session) redirect("/auth/sign-in");

  return (
    <DashboardLayout user={session.user}>
      <h1>Welcome back, {session.user.name}!</h1>
      
      {/* Database queries stream in progressively */}
      <Suspense fallback={<DashboardStatsSkeleton />}>
        <DashboardStats />
      </Suspense>
    </DashboardLayout>
  );
}
```

**Data Component (Async Server Component):**
```typescript
// src/components/cards/dashboard-stats.tsx
import { getDashboardStats } from "@/lib/server-actions";

async function DashboardStats() {
  // Database query happens here (~200ms)
  const statsResult = await getDashboardStats();
  const stats = statsResult.success ? statsResult.data : null;

  return (
    <div className="grid gap-6 md:grid-cols-4">
      {/* Render stats */}
    </div>
  );
}

export { DashboardStats };
```

**Skeleton Component:**
```typescript
// src/components/skeletons/dashboard-stats-skeleton.tsx
import { Skeleton } from "@/components/ui/skeleton";

export function DashboardStatsSkeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-4">
      {[0, 1, 2, 3].map((index) => (
        <div key={`dashboard-stat-skeleton-${index}`} className="p-4 border rounded-lg">
          <Skeleton className="h-5 w-24 mb-2" />
          <Skeleton className="h-8 w-12 mb-2" />
          <Skeleton className="h-4 w-32" />
        </div>
      ))}
    </div>
  );
}
```

### Performance Benefits:
- **Faster perceived performance**: Page shell loads in ~50ms vs ~250ms
- **Better UX**: Users see content immediately, data streams in
- **Development friendly**: Easier debugging, instant feedback
- **Scalable**: Add more dashboard widgets without blocking initial render

### When to Use Each Pattern:
- **✅ Suspense + Streaming**: Local apps, dashboards, admin interfaces, development
- **❌ Full SSR**: Public websites (SEO critical), slow networks, simple single-fetch pages

## File Organization Rules

### ✅ DO - Correct Patterns
```
✅ Route files (minimal):
src/app/profile/page.tsx

✅ Components organized by purpose:
src/components/forms/profile-form.tsx
src/components/forms/password-form.tsx
src/components/cards/user-card.tsx
src/components/lists/user-list.tsx
src/components/skeletons/profile-form-skeleton.tsx

✅ Server actions:
src/lib/server-actions/profile-actions.ts
src/lib/auth/auth-actions.ts

✅ Types and validations:
src/lib/types/profile-types.ts
src/lib/validations/profile-schemas.ts
```

### ❌ DON'T - Anti-Patterns  
```
❌ Components in route directories:
src/app/profile/components/profile-form.tsx

❌ Business logic in route files:
src/app/profile/lib/utils.ts
src/app/profile/server/actions.ts

❌ Feature-based component organization:
src/components/profile/profile-form.tsx (should be src/components/forms/profile-form.tsx)
src/components/recipes/recipe-list.tsx (should be src/components/lists/recipe-list.tsx)

❌ Wrong categorization:
src/lib/profile-form.tsx (should be in components/forms/)
src/components/profile-actions.ts (should be in lib/server-actions/)
```

### Directory Decision Tree
**When adding new code, ask:**

1. **Is this a reusable UI component?** → `src/components/ui/`
2. **Is this dashboard layout related?** → `src/components/layout/`
3. **Is this an authentication component?** → `src/components/auth/`
4. **Is this a form component?** → `src/components/forms/`
5. **Is this a list or table component?** → `src/components/lists/`
6. **Is this a card component?** → `src/components/cards/`
7. **Is this a modal or dialog?** → `src/components/modals/`
8. **Is this a navigation component?** → `src/components/navigation/`
9. **Is this a skeleton/loading component?** → `src/components/skeletons/`
10. **Is this a server action?** → `src/lib/server-actions/`
11. **Is this auth/user related?** → `src/lib/auth/`
12. **Is this a type definition?** → `src/lib/types/`
13. **Is this a validation schema?** → `src/lib/validations/`
14. **Is this configuration?** → `src/lib/config/`
15. **Is this logging related?** → `src/lib/logging/`
16. **Is this a general utility?** → `src/lib/utils/`
17. **Is this a route?** → `src/app/<route>/page.tsx` or `src/app/(public)/<route>/page.tsx` (ONLY)

### Import Examples
```typescript
// ✅ Correct imports
import { ProfileForm } from "@/components/forms/profile-form";
import { RecipeCard } from "@/components/cards/recipe-card";
import { RecipeList } from "@/components/lists/recipe-list";
import { ProfileFormSkeleton } from "@/components/skeletons/profile-form-skeleton";
import { updateUserProfile } from "@/lib/server-actions/profile-actions";
import type { ProfileFormData } from "@/lib/types/profile-types";
import { profileSchema } from "@/lib/validations/profile-schemas";

// ❌ Incorrect imports  
import { ProfileForm } from "../components/forms/profile-form";
import { ProfileForm } from "./profile-form";
import { RecipeCard } from "@/components/recipes/recipe-card"; // Should be cards/
```