# Tastebase Setup Guide

This guide walks you through setting up Tastebase, a local-first recipe manager for a household or group. Tastebase runs on your own machine or server using Docker - no cloud dependencies, no subscriptions, just your recipes stored on hardware you control.

## Prerequisites

**For Docker deployment (recommended):**
- Docker with Docker Compose

**For development setup:**
- Node.js 22 or newer (24 recommended)
- pnpm (recommended) or npm
- Git

## Quick Start (Docker - Recommended)

**The easiest way to get started:**

1. **Download the Compose file and environment template:**
   ```bash
   mkdir tastebase && cd tastebase
   curl -O https://raw.githubusercontent.com/ReeceRose/tastebase/main/docker-compose.yml
   curl -o .env https://raw.githubusercontent.com/ReeceRose/tastebase/main/.env.docker.example
   ```

2. **Fill in `.env`:** run `openssl rand -base64 48` and paste the value into `BETTER_AUTH_SECRET`. Set `BETTER_AUTH_URL` to the address you'll open Tastebase at.

3. **Start it:**
   ```bash
   docker compose up -d
   ```

4. **Open your `BETTER_AUTH_URL`** (e.g. [http://localhost:3000](http://localhost:3000)) and create the first account.

Your data is saved to Docker volumes and persists across restarts and upgrades. See [DEPLOYMENT.md](./DEPLOYMENT.md) for backups, updates and reverse proxies.

## Development Setup

If you want to modify the code or contribute:

1. **Clone and Install**
   ```bash
   git clone <repository-url>
   cd tastebase
   pnpm install
   ```

2. **Environment Setup**
   ```bash
   cp .env.example .env.local
   ```
   
   Edit `.env.local` with your configuration:
   ```bash
   # Database (Local SQLite file)
   DATABASE_URL="tastebase.db"
   
   # Authentication
   BETTER_AUTH_SECRET="your-super-secret-key-at-least-32-chars-long"
   BETTER_AUTH_URL="http://localhost:3000"
   BETTER_AUTH_TELEMETRY=0
   ```

3. **Fix better-sqlite3 (if needed)**
   
   If you encounter native binding errors:
   ```bash
   cd node_modules/.pnpm/better-sqlite3@*/node_modules/better-sqlite3
   pnpm run build-release
   cd ../../../../..
   ```

4. **Database Setup**
   ```bash
   pnpm run db:migrate
   ```

5. **Start Development Server**
   ```bash
   pnpm run dev
   ```

## Development Workflow

### Database Operations

```bash
# Run migrations
pnpm run db:migrate

# Generate new migration from schema changes
pnpm run db:generate

# Open Drizzle Studio (database GUI)
pnpm run db:studio

# Seed development data
pnpm run db:seed

# Copy the database into backups/ (safe while the server is running)
pnpm run db:backup
```

Seeding adds an example household (julia@, marco@ and sarah@example.com, password `tastebase-demo`) with a handful of recipes adapted from Serious Eats. It is safe to re-run: it only replaces `@example.com` members and their recipes, so your own account and recipes are left alone.

### Code Quality

```bash
# Run linting and formatting
pnpm run lint

# Type checking
pnpm run type-check

# Run tests
pnpm run test

# Run tests in watch mode
pnpm run test:watch
```

## Project Structure

[architecture.md](./architecture.md) shows where everything lives and where new code goes.

## Accounts

Tastebase uses BetterAuth with email and password. Everyone signs in to the same instance; each recipe is either shared with the house or private to its author. Set `ALLOW_SIGN_UPS=false` once everyone has an account.

## File Storage

Recipe images and attachments are stored locally:

- Stored in `./uploads` (`/app/uploads` in Docker)
- Up to 10 MB per photo
- Automatic image optimization for web display
- Support for common image formats (JPG, PNG, WebP)

## Deployment

Use the published image, `ghcr.io/reecerose/tastebase`, as in the [Quick Start](#quick-start-docker---recommended). [DEPLOYMENT.md](./DEPLOYMENT.md) covers `docker run`, host folders, updates, backups and reverse proxies, and [DEPLOYMENT_UNRAID.md](./DEPLOYMENT_UNRAID.md) covers Unraid.

## Troubleshooting

See [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) for common issues and solutions.

## Contributing

1. Create a feature branch
2. Make your changes following the existing code style
3. Run `pnpm run lint:check`, `pnpm run type-check` and `pnpm run test`
4. Test your changes thoroughly
5. Submit a pull request

## Getting Help

- Check the [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) guide
- Review the [CLAUDE.md](../CLAUDE.md) file for development guidance