# Architecture guide

Where code lives in Tastebase, and where new code goes. Coding rules are in [CLAUDE.md](../CLAUDE.md).

## Layout

```
src/
├── app/                     # Routes only
│   ├── (public)/            # Sign-in, sign-up, password reset
│   ├── (dashboard)/         # Signed-in pages
│   └── api/                 # Auth, health check, PDFs, image and video files
├── components/              # Grouped by purpose, not feature
│   ├── ui/                  # ShadCN and other base components
│   ├── layout/              # App shell and page layouts
│   ├── auth/ forms/ lists/ cards/ modals/ navigation/
│   ├── recipes/             # Ingredient list, steps, photo and video players
│   ├── pdf/                 # Printed recipes, menus and shopping lists
│   ├── skeletons/           # Loading states
│   └── theme/
├── db/                      # Schema, migrations, seed data
├── hooks/                   # Client hooks
├── lib/
│   ├── server-actions/      # <resource>-actions.ts
│   ├── auth/                # BetterAuth config, client, profile actions
│   ├── import/              # Recipe import and ingredient parsing
│   ├── file-storage/        # Photos and videos on disk, unused-file cleanup
│   ├── menus/ pdf/ search/ shopping/ video-embeds/
│   ├── types/ validations/  # Types and enums, Zod schemas
│   └── config/ logging/ utils/
├── instrumentation.ts       # Runs migrations when the server starts
└── proxy.ts                 # Sends signed-out visitors to sign-in
```

## Where does it go?

| New code | Place |
| --- | --- |
| A page | `src/app/(dashboard)/<route>/page.tsx`, or `(public)` if it's signed-out |
| A component | `src/components/<purpose>/`; `ui/` only for base components |
| A loading state | `src/components/skeletons/` |
| A server action | `src/lib/server-actions/<resource>-actions.ts`; auth and profile in `src/lib/auth/` |
| A type or enum | `src/lib/types/`; shared enums in `index.ts` |
| Input validation | `src/lib/validations/` |
| A table | `src/db/schema.<feature>.ts`, exported from `src/db/schema.ts` |
| A client hook | `src/hooks/use-<name>.ts` |
| Any other helper | Its feature folder in `src/lib/`, or `src/lib/utils/` |

Route folders hold only route files. Import everything through `@/`, never with a relative path.

## Loading data

Pages check the session and render the shell. Each part that loads data is an async server component inside `Suspense`, with a skeleton of the same shape. If a page's main content can't load, it says so; it never shows the empty state instead. CLAUDE.md has an example.

## Access

`src/proxy.ts` only checks that a session cookie exists. Pages, server actions and route handlers check the session themselves, and recipe queries limit results to public recipes and the viewer's own.

## Tests

Tests sit in a `__tests__/` folder beside the code. See [src/__tests__/README.md](../src/__tests__/README.md).
