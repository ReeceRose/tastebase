import "@testing-library/jest-dom/vitest";
import "vitest-canvas-mock";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, vi } from "vitest";

// Mock Next.js specific modules
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/test-path",
  useSearchParams: () => new URLSearchParams(),
  notFound: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: () => new Map(),
  cookies: () => ({
    get: vi.fn(),
    set: vi.fn(),
    delete: vi.fn(),
  }),
}));

// Mock environment variables
// @ts-expect-error - Setting NODE_ENV for test environment
process.env.NODE_ENV = "test";
process.env.SKIP_ENV_VALIDATION = "true";

// Mock database - will be overridden in individual tests as needed
vi.mock("@/db", () => ({
  db: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

// Setup MSW for API mocking
const server = setupServer();

// Establish API mocking before all tests
beforeAll(() => {
  server.listen({ onUnhandledFrame: "error" });
});

// Clean up after each test
afterEach(() => {
  server.resetHandlers();
  vi.clearAllMocks();
});

// Clean up after all tests are done
afterAll(() => {
  server.close();
});

export { server };
