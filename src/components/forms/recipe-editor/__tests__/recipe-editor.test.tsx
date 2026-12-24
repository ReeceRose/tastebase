// @vitest-environment jsdom

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RecipeCreationWorkflow } from "@/components/forms/recipe-creation-workflow";
import { RecipeEditor } from "@/components/forms/recipe-editor/recipe-editor";
import { listDrafts } from "@/lib/recipes/recipe-drafts";
import {
  createRecipe,
  getRecipeBySlug,
  updateRecipe,
} from "@/lib/server-actions/recipe-actions";
import {
  attachImagesToRecipe,
  deleteRecipeImage,
  getRecipeImages,
} from "@/lib/server-actions/recipe-image-actions";
import { importRecipeFromTextAction } from "@/lib/server-actions/recipe-import-actions";
import { RecipeEditorMode } from "@/lib/types";
import type {
  Recipe,
  RecipeImage,
  RecipeWithRelations,
} from "@/lib/types/recipe-types";
import {
  editorValuesFromRecipe,
  emptyEditorValues,
} from "@/lib/utils/recipe-editor-values";

const router = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/server-actions/recipe-actions", () => ({
  createRecipe: vi.fn(),
  getRecipeBySlug: vi.fn(),
  updateRecipe: vi.fn(),
}));
vi.mock("@/lib/server-actions/recipe-image-actions", () => ({
  attachImageToRecipe: vi.fn(),
  attachImagesToRecipe: vi.fn(),
  deleteRecipeImage: vi.fn(),
  getRecipeImages: vi.fn(),
  reorderRecipeImages: vi.fn(),
  uploadRecipeImage: vi.fn(),
}));
vi.mock("@/lib/server-actions/recipe-video-actions", () => ({
  attachVideosToRecipe: vi.fn(),
  attachVideoEmbedsToRecipe: vi.fn(),
  deleteRecipeVideoAction: vi.fn(),
}));
vi.mock("@/lib/server-actions/recipe-import-actions", () => ({
  fetchRecipeSourceUpdateAction: vi.fn(),
  findSavedRecipeAction: vi.fn(),
  importRecipeFromImageAction: vi.fn(),
  importRecipeFromPageAction: vi.fn(),
  importRecipeFromTextAction: vi.fn(),
  importRecipeFromUrlAction: vi.fn(),
  importSuggestedPhotosAction: vi.fn(),
  importSuggestedVideosAction: vi.fn(),
}));
vi.mock("@/lib/server-actions/linked-recipe-actions", () => ({
  searchLinkableRecipes: vi.fn(),
}));

const NEW_DRAFTS = "tastebase:draft:user-1:new";
const loadedAt = new Date("2026-01-01T10:00:00Z");
const newerAt = new Date("2026-01-01T11:00:00Z");

const photo = {
  filename: "photo.jpg",
  originalName: "photo.jpg",
  fileSize: 1,
  width: null,
  height: null,
  url: "/api/recipes/images/photo.jpg",
};

const recipe = {
  id: "recipe-1",
  slug: "pesto",
  userId: "user-1",
  title: "Pesto",
  isPublic: false,
  createdAt: loadedAt,
  updatedAt: loadedAt,
  ingredients: [{ id: "i1", name: "Basil", sortOrder: 0, isOptional: false }],
  instructions: [{ id: "s1", stepNumber: 1, instruction: "Blend." }],
  images: [
    {
      id: "image-1",
      filename: "photo.jpg",
      stepNumbers: [],
      photoRole: null,
    } as object as RecipeImage,
  ],
  videos: [],
  notes: [],
  tags: [],
  author: { id: "user-1", name: "One" },
} as object as RecipeWithRelations;

function filledValues() {
  const values = emptyEditorValues(false);
  values.title = "Pesto";
  values.ingredients[0].name = "Basil";
  values.instructions[0].instruction = "Blend.";
  return values;
}

function renderNew() {
  return render(
    <RecipeEditor
      mode={RecipeEditorMode.CREATE}
      userId="user-1"
      recipe={null}
      initialValues={filledValues()}
      initialPhotos={[photo]}
      notice={null}
      startsUnsaved
    />,
  );
}

function renderSaved() {
  return render(
    <RecipeEditor
      mode={RecipeEditorMode.EDIT}
      userId="user-1"
      recipe={recipe}
      initialValues={editorValuesFromRecipe(recipe)}
      notice={null}
    />,
  );
}

async function click(name: string) {
  await act(async () => {
    fireEvent.click(screen.getAllByRole("button", { name })[0]);
  });
}

function leaveWarning(): boolean {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

beforeEach(() => {
  vi.resetAllMocks();
  window.localStorage.clear();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(null, { status: 200 })),
  );
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("a new recipe", () => {
  it("treats a fresh import as unsaved work", () => {
    const view = renderNew();

    expect(leaveWarning()).toBe(true);
    view.unmount();
    const [draft] = listDrafts(NEW_DRAFTS, null);
    expect(draft.snapshot.values.title).toBe("Pesto");
    expect(draft.snapshot.media.images).toEqual([photo]);
  });

  it("keeps the editor and its draft when saving rejects", async () => {
    vi.mocked(createRecipe).mockRejectedValue(new TypeError("fetch failed"));
    renderNew();

    await click("Save recipe");

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Everything is still here",
    );
    expect(screen.getByDisplayValue("Pesto")).toBeInTheDocument();
    expect(listDrafts(NEW_DRAFTS, null)).toHaveLength(1);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("retries failed photos on the same recipe", async () => {
    const saved = { ...recipe, images: [] } as Recipe;
    vi.mocked(createRecipe).mockResolvedValueOnce({
      success: true,
      data: saved,
    });
    vi.mocked(attachImagesToRecipe).mockRejectedValueOnce(new Error("dropped"));
    renderNew();
    await click("Save recipe");
    expect(screen.getByRole("alert")).toHaveTextContent("The recipe is saved");
    expect(router.push).not.toHaveBeenCalled();

    vi.mocked(createRecipe).mockResolvedValueOnce({
      success: true,
      data: saved,
      alreadyExisted: true,
    });
    vi.mocked(getRecipeBySlug).mockResolvedValue({
      success: true,
      data: { ...recipe, images: [] },
    });
    vi.mocked(updateRecipe).mockResolvedValue({ success: true, data: saved });
    vi.mocked(attachImagesToRecipe).mockResolvedValue({ success: true });
    await click("Try again");

    const [first, second] = vi.mocked(createRecipe).mock.calls;
    expect(second[1]).toBe(first[1]);
    expect(router.push).toHaveBeenCalledWith("/recipes/pesto");
    expect(listDrafts(NEW_DRAFTS, null)).toEqual([]);
    expect(leaveWarning()).toBe(false);
  });

  it("takes out restored photos that are no longer stored", async () => {
    renderNew().unmount();
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 404 }));
    render(
      <RecipeEditor
        mode={RecipeEditorMode.CREATE}
        userId="user-1"
        recipe={null}
        initialValues={emptyEditorValues(false)}
        notice={null}
      />,
    );

    await click("Restore draft");

    expect(screen.getByDisplayValue("Pesto")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByText("Main photo")).not.toBeInTheDocument(),
    );
  });
});

describe("a saved recipe", () => {
  async function saveIntoConflict() {
    vi.mocked(updateRecipe).mockResolvedValueOnce({
      success: false,
      conflict: { slug: "pesto-2", updatedAt: newerAt },
    });
    renderSaved();
    fireEvent.change(screen.getByDisplayValue("Pesto"), {
      target: { value: "My pesto" },
    });
    await click("Save changes");
  }

  it("sends the version it loaded, and can save over a newer one", async () => {
    await saveIntoConflict();
    expect(updateRecipe).toHaveBeenLastCalledWith(
      expect.objectContaining({ expectedUpdatedAt: loadedAt }),
    );

    vi.mocked(updateRecipe).mockResolvedValueOnce({
      success: true,
      data: recipe,
    });
    await click("Save mine anyway");

    expect(updateRecipe).toHaveBeenLastCalledWith(
      expect.objectContaining({
        title: "My pesto",
        expectedUpdatedAt: newerAt,
      }),
    );
    expect(router.push).toHaveBeenCalledWith("/recipes/pesto");
  });

  it("keeps the edits as an outdated draft when opening the latest", async () => {
    await saveIntoConflict();

    await click("Open the latest");
    expect(router.replace).toHaveBeenCalledWith("/recipes/pesto-2/edit");
    cleanup();
    const latest = { ...recipe, title: "Newer pesto", updatedAt: newerAt };
    render(
      <RecipeEditor
        mode={RecipeEditorMode.EDIT}
        userId="user-1"
        recipe={latest}
        initialValues={editorValuesFromRecipe(latest)}
        notice={null}
      />,
    );

    expect(screen.getByText(/has been saved since then/)).toBeInTheDocument();
    await click("Restore anyway");
    expect(screen.getByDisplayValue("My pesto")).toBeInTheDocument();
  });

  it("asks before deleting a photo", async () => {
    vi.mocked(deleteRecipeImage).mockResolvedValue({ success: true });
    vi.mocked(getRecipeImages).mockResolvedValue({ success: true, data: [] });
    renderSaved();

    await click("Delete photo");
    expect(deleteRecipeImage).not.toHaveBeenCalled();
    await click("Delete photo");

    expect(deleteRecipeImage).toHaveBeenCalledWith("image-1");
  });
});

describe("importing", () => {
  it("keeps pasted text and offers a retry when the import rejects", async () => {
    vi.mocked(importRecipeFromTextAction).mockRejectedValue(
      new TypeError("fetch failed"),
    );
    render(
      <RecipeCreationWorkflow
        userId="user-1"
        fromExtension={false}
        sharedUrl={null}
        defaultIsPublic={false}
      />,
    );
    await click("Paste the text");
    fireEvent.change(screen.getByLabelText("Recipe text"), {
      target: { value: "My long recipe" },
    });

    await click("Read this recipe");

    expect(screen.getByRole("alert")).toHaveTextContent(
      "What you entered is still here",
    );
    expect(screen.getByLabelText("Recipe text")).toHaveValue("My long recipe");
    await click("Try again");
    expect(importRecipeFromTextAction).toHaveBeenCalledTimes(2);
  });
});
