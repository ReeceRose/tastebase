// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { JournalEntryForm } from "@/components/forms/journal-entry-form";
import { NoteComposer } from "@/components/forms/note-composer";
import { SharingPreferenceProvider } from "@/components/layout/sharing-preference-provider";
import { JournalEntryKind } from "@/lib/types";
import type { JournalEntry } from "@/lib/types/journal-types";
import type { RecipeNote } from "@/lib/types/recipe-types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/lib/server-actions/journal-actions", () => ({
  saveJournalEntry: vi.fn(),
}));
vi.mock("@/lib/server-actions/recipe-note-actions", () => ({
  addRecipeNote: vi.fn(),
  updateRecipeNote: vi.fn(),
}));
vi.mock("@/components/forms/journal-photo-picker", () => ({
  JournalPhotoPicker: () => null,
}));
vi.mock("@/components/forms/journal-recipe-field", () => ({
  JournalRecipeField: () => null,
}));
vi.mock("@/components/forms/note-templates", () => ({
  NoteTemplates: () => null,
}));
vi.stubGlobal(
  "ResizeObserver",
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

const sharedEntry = Object.assign({} as JournalEntry, {
  id: "e1",
  kind: JournalEntryKind.COOKED,
  recipes: [],
  photos: [],
  happenedAt: new Date("2026-12-01T12:00:00Z"),
  isPrivate: false,
});
const sharedNote = Object.assign({} as RecipeNote, {
  id: "n1",
  content: "Less salt",
  isPrivate: false,
});

function onlyMe(sharesByDefault: boolean, form: React.ReactNode) {
  render(
    <SharingPreferenceProvider sharesByDefault={sharesByDefault}>
      {form}
    </SharingPreferenceProvider>,
  );
  return screen
    .getByRole("switch", { name: /Only visible to me/ })
    .getAttribute("aria-checked");
}

const entryForm = (entry: JournalEntry | null) => (
  <JournalEntryForm
    entry={entry}
    presetRecipe={null}
    defaultKind={JournalEntryKind.COOKED}
    onDone={vi.fn()}
  />
);

afterEach(cleanup);

describe("where Only visible to me starts", () => {
  it.each([
    [true, "false"],
    [false, "true"],
  ])("follows the setting when sharing is %s", (shares, checked) => {
    expect(onlyMe(shares, entryForm(null))).toBe(checked);
    cleanup();
    expect(
      onlyMe(shares, <NoteComposer recipeId="r1" onDone={vi.fn()} />),
    ).toBe(checked);
  });

  it("keeps what an existing entry or note was saved with", () => {
    expect(onlyMe(false, entryForm(sharedEntry))).toBe("false");
    cleanup();
    expect(
      onlyMe(
        false,
        <NoteComposer recipeId="r1" note={sharedNote} onDone={vi.fn()} />,
      ),
    ).toBe("false");
  });
});
