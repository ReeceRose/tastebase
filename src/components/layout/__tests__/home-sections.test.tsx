import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  DinnerPicksSection,
  HouseActivitySection,
} from "@/components/layout/home-sections";
import {
  getDinnerPicks,
  getHouseActivity,
} from "@/lib/server-actions/home-actions";
import { DinnerReason, RecipeSwatch } from "@/lib/types";
import type { DinnerPick, HouseActivityResult } from "@/lib/types/home-types";

vi.mock("@/lib/server-actions/home-actions", () => ({
  getDinnerPicks: vi.fn(),
  getHouseActivity: vi.fn(),
}));

function pick(id: string, extra: Partial<DinnerPick>): DinnerPick {
  return {
    recipe: {
      id,
      slug: id,
      title: id,
      description: null,
      swatch: RecipeSwatch.HERB,
      totalMinutes: 20,
      difficulty: null,
      cuisine: null,
      isPublic: true,
      source: null,
      author: { id: "sam", name: "Sam" },
      heroImage: null,
      isFavourite: false,
      createdAt: new Date("2026-12-11T12:00:00Z"),
      lastViewedAt: null,
    },
    reason: DinnerReason.QUICK,
    addedDay: "2026-12-11",
    lastMadeDay: null,
    madeToday: false,
    ...extra,
  };
}

const loaded = {
  picks: [],
  today: "2026-12-20",
  nextRound: null,
  recipeCount: 0,
  error: null,
};

const renderPicks = async () =>
  renderToStaticMarkup(
    await DinnerPicksSection({ currentUserId: "ree", picksRound: 0 }),
  );

const quiet: HouseActivityResult = {
  today: "2026-12-20",
  cooks: [],
  lines: [],
  edits: [],
  livesAlone: false,
  error: null,
};

describe("dinner picks on Home", () => {
  it("says why each recipe is there and offers three others", async () => {
    vi.mocked(getDinnerPicks).mockResolvedValue({
      ...loaded,
      nextRound: 1,
      recipeCount: 6,
      picks: [
        pick("noodles", {}),
        pick("chili", {
          reason: DinnerReason.OLD_FAVOURITE,
          lastMadeDay: "2026-10-04",
        }),
        pick("orzo", { reason: DinnerReason.NEW_FROM_HOUSE }),
      ],
    });
    const html = await renderPicks();
    expect(html).toContain("20 min · Sam&#x27;s recipe");
    expect(html).toContain("last made in October");
    expect(html).toContain("New from Sam");
    expect(html).toContain("added 9 days ago");
    expect(html).toContain("Show me three others");
    expect(html).toContain('href="/?picks=1"');
  });

  it("keeps the welcome for an empty collection and the error apart", async () => {
    vi.mocked(getDinnerPicks).mockResolvedValue(loaded);
    expect(await renderPicks()).toContain("Your collection is empty");
    vi.mocked(getDinnerPicks).mockResolvedValue({
      ...loaded,
      error: "Your recipes didn't load.",
    });
    const html = await renderPicks();
    expect(html).toContain('role="alert"');
    expect(html).not.toContain("Your collection is empty");
  });
});

describe("around the house on Home", () => {
  it("shows postcards, and one quiet line of edits per person", async () => {
    vi.mocked(getHouseActivity).mockResolvedValue({
      ...quiet,
      cooks: [
        {
          id: "c1",
          actor: { id: "sam", name: "Sam" },
          recipes: [
            { slug: "chili", title: "Chili", swatch: RecipeSwatch.TOMATO },
          ],
          day: "2026-12-19",
          at: new Date("2026-12-19T12:00:00Z"),
          rating: 4,
          words: "Fed eight.",
          photo: null,
        },
      ],
      edits: [{ actor: { id: "priya", name: "Priya" }, recipeCount: 2 }],
    });
    const html = renderToStaticMarkup(await HouseActivitySection());
    expect(html.replace(/<[^>]+>/g, "")).toContain("made it · Yesterday");
    expect(html).toContain('href="/recipes/chili"');
    expect(html).toContain("Rated 4 out of 5");
    expect(html).toContain("Fed eight.");
    expect(html).toContain("Priya updated 2 recipes");
  });

  it("stays away when nobody else lives here", async () => {
    vi.mocked(getHouseActivity).mockResolvedValue({
      ...quiet,
      livesAlone: true,
    });
    expect(await HouseActivitySection()).toBeNull();
  });
});
