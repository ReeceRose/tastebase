# Development Guide

This guide covers development workflows, best practices, and advanced topics for contributing to Tastebase.

## Development Environment

### Prerequisites
- **Node.js**: 22 or newer (24 recommended)
- **pnpm**: Package manager (preferred over npm)
- **Docker**: For local deployment testing
- **VSCode**: Recommended editor with extensions

### Recommended VSCode Extensions
- **Better Comments**: Enhanced comment highlighting
- **Biome**: Linting and formatting (replaces ESLint/Prettier)  
- **Tailwind CSS IntelliSense**: CSS class suggestions
- **TypeScript Importer**: Auto-import TypeScript modules
- **Path Intellisense**: File path autocompletion

### Initial Setup
```bash
git clone <repository-url> tastebase
cd tastebase
pnpm install
cp .env.example .env.local
# Edit .env.local with your configuration
pnpm run db:migrate
pnpm run dev
```

## Project Architecture

### Tech Stack Overview
- **Framework**: Next.js 16 with App Router
- **Authentication**: BetterAuth (email/password)
- **Database**: Local SQLite with better-sqlite3
- **ORM**: Drizzle ORM with type-safe queries
- **UI**: Tailwind CSS + ShadCN/UI components
- **Testing**: Vitest + Testing Library
- **Linting**: Biome (replaces ESLint + Prettier)
- **Type Checking**: TypeScript with strict mode

### Component-Based Architecture

Tastebase follows a component-based architecture where components are organized by purpose:

```
src/components/
├── ui/                 # ShadCN base UI components
├── layout/             # Dashboard layout components  
├── auth/               # Authentication components
├── forms/              # All form components
├── lists/              # List and table components
├── cards/              # Card components
├── modals/             # Modal and dialog components
├── skeletons/          # Loading state components
└── navigation/         # Navigation components

src/lib/
├── auth/               # Authentication logic
├── server-actions/     # Server Actions for CRUD operations
├── types/              # TypeScript type definitions
├── validations/        # Zod schemas
└── utils/              # Helper functions and utilities
```

**Benefits**:
- Components organized by UI purpose, not business domain
- Easier to find and reuse components
- Clear separation between UI and business logic
- More maintainable and scalable architecture

### Database Schema Organization

```
src/db/
├── schema.base.ts      # Authentication tables (BetterAuth)
├── schema.recipes.ts   # Recipe-specific tables
├── schema.journal.ts   # Cooking journal
├── schema.menus.ts     # Menus
├── schema.storage.ts   # Storage statistics
├── schema.ts          # Main schema export
├── index.ts           # Database connection
├── migrate.ts         # Migration runner
└── migrations/        # Auto-generated migration files
```

## Development Workflows

### Starting a New Feature

1. **Plan the Feature**
   - Create feature specification document
   - Define database schema changes if needed

2. **Create Component Structure**
   ```bash
   mkdir -p src/components/{forms,lists,cards,skeletons}
   mkdir -p src/lib/{server-actions,types,validations}
   ```

3. **Database Schema (if needed)**
   ```bash
   # Create schema file
   touch src/db/schema.<feature>.ts
   
   # Add to main schema
   echo 'export * from "@/db/schema.<feature>";' >> src/db/schema.ts
   
   # Generate migration
   pnpm run db:generate
   
   # Run migration
   pnpm run db:migrate
   ```

## Recipe import

Links use the page's recipe data (JSON-LD) and fall back to the page text; pasted text goes through `src/lib/import/text-recipe-parser.ts`, which also understands Markdown; photos use OCR (Tesseract) on the server. For handwriting or hard-to-read photos, transcribe the recipe with an AI assistant and paste the result.

## Code quality

### Code Style and Standards

#### TypeScript Best Practices

**Always use path aliases:**
```typescript
// ✅ Good
import { auth } from "@/lib/auth/auth";
import { Button } from "@/components/ui/button";

// ❌ Bad  
import { auth } from "../../lib/auth";
import { Button } from "../../../components/ui/button";
```

**Use proper typing:**
```typescript
// ✅ Good
export type Recipe = typeof recipes.$inferSelect;
export type RecipeInsert = typeof recipes.$inferInsert;

// ❌ Bad
export type Recipe = any;
```

**Server Actions pattern:**
```typescript
"use server";

import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { z } from "zod";
import { db } from "@/db";
import { recipes } from "@/db/schema";
import { auth } from "@/lib/auth/auth";
import { createOperationLogger, logError } from "@/lib/logging/logger";

const logger = createOperationLogger("recipe-actions");

const renameSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1, "Add a title"),
});

export async function renameRecipe(input: z.infer<typeof renameSchema>) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false, error: "Authentication required" };

  const parsed = renameSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: "Invalid recipe" };

  try {
    await db
      .update(recipes)
      .set({ title: parsed.data.title })
      .where(
        and(
          eq(recipes.id, parsed.data.id),
          eq(recipes.userId, session.user.id),
        ),
      );
    return { success: true };
  } catch (error) {
    logError(logger, "Failed to rename recipe", error);
    return { success: false, error: "Failed to rename recipe" };
  }
}
```

#### Component Best Practices

**Always create skeleton components:**
```typescript
// Recipe component
export function RecipeCard({ recipe }: { recipe: Recipe }) {
  return (
    <Suspense fallback={<RecipeCardSkeleton />}>
      {/* Recipe content */}
    </Suspense>
  );
}

// Corresponding skeleton
export function RecipeCardSkeleton() {
  return (
    <Card>
      <Skeleton className="h-48 w-full" />
      <CardContent>
        <Skeleton className="h-6 w-3/4 mb-2" />
        <Skeleton className="h-4 w-full" />
      </CardContent>
    </Card>
  );
}
```

**Use ShadCN components consistently:**
```typescript
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

// Always use ShadCN components for consistency
```

### Database Development

#### Working with Drizzle ORM

**Schema Definition:**
```typescript
export const recipes = sqliteTable("recipes", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" })
    .default(sql`(unixepoch())`)
    .notNull(),
});

export const recipesRelations = relations(recipes, ({ many }) => ({
  ingredients: many(recipeIngredients),
}));
```

**Type-safe Queries:**
```typescript
import { db } from "@/db";
import { recipes, recipeIngredients } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";

// Simple query
const recipe = await db.select().from(recipes).where(eq(recipes.id, recipeId));

// Query with relations
const recipeWithIngredients = await db.query.recipes.findFirst({
  where: eq(recipes.id, recipeId),
  with: {
    ingredients: true,
  },
});

// Complex query
const userRecipes = await db.select().from(recipes)
  .where(and(
    eq(recipes.userId, userId),
    eq(recipes.isArchived, false)
  ))
  .orderBy(desc(recipes.createdAt))
  .limit(20);
```

#### Migration Best Practices

**Always review generated migrations:**
```bash
pnpm run db:generate
# Review the SQL in migrations/ directory
pnpm run db:migrate
```

**Test migrations with data:**
```bash
# Copy the database into backups/
pnpm run db:backup

# Apply migration
pnpm run db:migrate

# Test the app. To go back, stop the server, then:
# cp backups/tastebase_<timestamp>.db tastebase.db
```

### Testing Strategy

#### Unit Testing Server Actions
```typescript
// __tests__/recipe-actions.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import { createRecipe } from '../server/actions';

describe('Recipe Actions', () => {
  beforeEach(async () => {
    // Setup test database
  });

  it('should create recipe with valid data', async () => {
    const formData = new FormData();
    formData.append('title', 'Test Recipe');
    
    const result = await createRecipe(formData);
    
    expect(result.error).toBeUndefined();
    // Assert recipe was created
  });
});
```

#### Component Testing
```typescript
// __tests__/recipe-form.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { RecipeForm } from '@/components/forms/recipe-form';

describe('RecipeForm', () => {
  it('should validate required fields', async () => {
    render(<RecipeForm />);
    
    fireEvent.click(screen.getByText('Save Recipe'));
    
    expect(screen.getByText('Title is required')).toBeInTheDocument();
  });
});
```

### Quality Assurance

#### Running Quality Checks
```bash
pnpm run lint         # Biome, fixing what it can
pnpm run lint:check   # Biome without changes, as CI runs it
pnpm run type-check   # TypeScript
pnpm run test         # Unit tests
```

#### Git hooks
Husky runs Biome on staged files before each commit, and the type check and tests before each push.

#### Continuous Integration
`.github/workflows/ci.yml` runs on every pull request and push to `main`:
- Lint (`pnpm run lint:check`), type check and unit tests
- A Docker image build, to prove the image still builds

### Performance Optimization

#### Database Performance
```typescript
// Use indexes for common queries
CREATE INDEX idx_recipes_user_id ON recipes(user_id);
CREATE INDEX idx_recipes_created_at ON recipes(created_at DESC);

// Paginate large result sets
const recipes = await db.select().from(recipes)
  .limit(20)
  .offset(page * 20);

// Use transactions for multi-table operations
await db.transaction(async (tx) => {
  const recipe = await tx.insert(recipes).values(recipeData);
  await tx.insert(recipeIngredients).values(ingredientsData);
});
```

#### UI Performance
```typescript
// Use React.memo for expensive components
const RecipeCard = React.memo(({ recipe }: { recipe: Recipe }) => {
  return <Card>{/* Recipe content */}</Card>;
});

// Use useMemo for expensive calculations
const sortedRecipes = useMemo(() => {
  return recipes.sort((a, b) => b.createdAt - a.createdAt);
}, [recipes]);
```

## Debugging and Development Tools

### Database Debugging
```bash
# Open database browser
pnpm run db:studio

# Inspect database structure
sqlite3 tastebase.db ".schema"

# Query data directly
sqlite3 tastebase.db "SELECT * FROM recipes LIMIT 5;"
```

### Application Debugging
```typescript
// Use structured logging
import { createOperationLogger } from "@/lib/logging/logger";
const logger = createOperationLogger("recipe-creation");

logger.info({ userId, recipeId }, "Creating recipe");
logger.error({ error: error.message }, "Recipe creation failed");
```

### Development data

```bash
pnpm run db:backup                # safe copy into backups/, keeping the newest 10
pnpm run db:seed                  # add or refresh the example household
pnpm run db:reset                 # back up, delete and rebuild the database, then seed it
pnpm run dev:reset                # delete every recipe and tag, and the @example.com users
pnpm run dev:generate-test-data   # add a large made-up dataset (--users 50 --recipesPerUser 100)
```

`db:reset` and `dev:reset` remove real recipes too, so only use them on a database you can lose.

## Deployment

### Testing the image locally
```bash
# Build the image from your working copy
docker build -t tastebase:test .

# Or run it through Compose: replace `image:` with `build: .` in docker-compose.yml, then
cp .env.docker.example .env   # fill in the secret
docker compose up -d --build
docker compose logs -f tastebase
```

Production installs use the published image; see [DEPLOYMENT.md](./DEPLOYMENT.md).

## Contributing Guidelines

### Pull Request Process
1. Create feature branch from `main`
2. Implement feature following architecture patterns
3. Write comprehensive tests
4. Update documentation
5. Make sure lint, type check and tests pass
6. Submit PR with clear description

### Code Review Checklist
- [ ] Follows component-based architecture
- [ ] Components organized by purpose (forms/, lists/, cards/, etc.)
- [ ] Includes proper TypeScript types
- [ ] Has comprehensive error handling
- [ ] Includes loading states (skeletons)
- [ ] Has unit and integration tests
- [ ] Documentation updated
- [ ] Lint, type check and tests pass

### Release Process
Run `./scripts/release.sh` (patch), `./scripts/release.sh minor`, or `./scripts/release.sh v1.2.3` from an up-to-date `main`. It writes the `CHANGELOG.md` entry, bumps `package.json`, commits and tags, and creates the GitHub Release. CI then builds and pushes the image to `ghcr.io/reecerose/tastebase`. Full details: [RELEASES.md](./RELEASES.md).

## Troubleshooting Development Issues

### Common Development Problems

**Better-SQLite3 compilation issues:**
```bash
cd node_modules/.pnpm/better-sqlite3@*/node_modules/better-sqlite3
pnpm run build-release
```

**TypeScript path resolution:**
```bash
# Clear Next.js cache
rm -rf .next

# Restart TypeScript server in VSCode
# Command Palette > "TypeScript: Restart TS Server"
```

**Database schema sync issues:**
```bash
# Back up, delete and rebuild the dev database with sample data
pnpm run db:reset
```

### Getting Help

1. Check existing documentation in `/docs/`
2. Review application logs in console
3. Check GitHub Issues for similar problems

---

Happy coding! 🚀