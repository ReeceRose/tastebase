// @vitest-environment jsdom

import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useRecipeDraft } from "@/hooks/use-recipe-draft";
import { emptyMedia } from "@/lib/recipes/draft-media";
import { isDraftOutdated, listDrafts } from "@/lib/recipes/recipe-drafts";
import type { RecipeDraftContent } from "@/lib/types/recipe-types";
import { emptyEditorValues } from "@/lib/utils/recipe-editor-values";

const KEY = "tastebase:draft:user-1:new";
const values = emptyEditorValues(false);
const image = {
  filename: "photo.jpg",
  originalName: "photo.jpg",
  fileSize: 1,
  width: null,
  height: null,
  url: "/api/recipes/images/photo.jpg",
};

function content(title: string): RecipeDraftContent {
  return {
    values: { ...values, title },
    media: { ...emptyMedia(), images: [image] },
    newRecipeId: `id-of-${title}`,
    baseUpdatedAt: null,
  };
}

function open(title: string, enabled = true) {
  return renderHook(
    (props: { title: string; enabled: boolean }) =>
      useRecipeDraft(KEY, content(props.title), props.enabled),
    { initialProps: { title, enabled } },
  );
}

const storedTitles = () =>
  listDrafts(KEY, null)
    .map((draft) => draft.snapshot.values.title)
    .sort();

const wait = () => act(() => vi.advanceTimersByTime(2000));

beforeEach(() => {
  window.localStorage.clear();
  vi.useFakeTimers({ now: new Date("2026-01-01T10:00:00Z") });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("useRecipeDraft", () => {
  it("saves nothing until there's unsaved work", () => {
    open("Pesto", false);
    wait();

    expect(storedTitles()).toEqual([]);
  });

  it("keeps photos and the new recipe's id with the draft", () => {
    open("Pesto");
    wait();

    const [draft] = listDrafts(KEY, null);
    expect(draft.snapshot.media.images).toEqual([image]);
    expect(draft.snapshot.newRecipeId).toBe("id-of-Pesto");
  });

  it("keeps autosaving beside an older draft nobody has answered", () => {
    open("Older").unmount();
    vi.advanceTimersByTime(60_000);

    const { result } = open("Newer");
    wait();

    expect(result.current.savedDraft?.values.title).toBe("Older");
    expect(result.current.lastSavedAt).not.toBeNull();
    expect(storedTitles()).toEqual(["Newer", "Older"]);
  });

  it("restores a draft and keeps what was open as another", () => {
    open("Older").unmount();
    vi.advanceTimersByTime(60_000);
    const { result } = open("Newer");

    act(() => {
      expect(result.current.restore()).toMatchObject({
        keptCurrent: true,
        snapshot: { values: { title: "Older" } },
      });
    });

    expect(result.current.savedDraft?.values.title).toBe("Newer");
    expect(storedTitles()).toEqual(["Newer", "Older"]);
  });

  it("removes only its own draft once the recipe is saved", () => {
    open("Older").unmount();
    const { result, unmount } = open("Newer");
    wait();

    act(() => result.current.clear());
    unmount();

    expect(storedTitles()).toEqual(["Older"]);
  });

  it("drops its draft when the changes are undone", () => {
    const { rerender } = open("Pesto");
    wait();

    rerender({ title: "Pesto", enabled: false });

    expect(storedTitles()).toEqual([]);
  });

  it("still offers drafts saved in the old format", () => {
    window.localStorage.setItem(
      KEY,
      JSON.stringify({
        values: { ...values, title: "Old format" },
        savedAt: "2025-12-31T10:00:00.000Z",
      }),
    );

    const { result } = open("New", false);

    expect(result.current.savedDraft).toMatchObject({
      values: { title: "Old format" },
      media: emptyMedia(),
      newRecipeId: null,
    });
    act(() => result.current.discard());
    expect(storedTitles()).toEqual([]);
  });
});

describe("isDraftOutdated", () => {
  const savedAt = "2026-01-02T10:00:00.000Z";
  const draft = { ...content("Pesto"), savedAt };
  const loaded = new Date("2026-01-01T00:00:00Z");
  const later = new Date("2026-01-02T09:00:00Z");

  it("compares the version the draft started from", () => {
    const started = { ...draft, baseUpdatedAt: loaded.toISOString() };
    expect(isDraftOutdated(started, loaded)).toBe(false);
    expect(isDraftOutdated(started, later)).toBe(true);
  });

  it("falls back to when the draft was saved", () => {
    expect(isDraftOutdated(draft, later)).toBe(false);
    expect(isDraftOutdated(draft, new Date("2026-01-03T00:00:00Z"))).toBe(true);
    expect(isDraftOutdated(draft, null)).toBe(false);
  });
});
