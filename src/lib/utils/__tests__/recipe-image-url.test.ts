import { describe, expect, it } from "vitest";
import { STORAGE_CONFIG } from "@/lib/file-storage";
import { RecipeImageSize } from "@/lib/types";
import { recipeImageUrl } from "@/lib/utils/recipe-image-url";

describe("recipeImageUrl", () => {
  it("asks for a size, and leaves the original without one", () => {
    expect(recipeImageUrl("pie.jpg", RecipeImageSize.THUMBNAIL)).toBe(
      "/api/recipes/images/pie.jpg?size=thumbnail",
    );
    expect(recipeImageUrl("pie.jpg", RecipeImageSize.ORIGINAL)).toBe(
      "/api/recipes/images/pie.jpg",
    );
  });

  it("takes a URL that already points at the image route", () => {
    expect(
      recipeImageUrl(
        "/api/recipes/images/pie.jpg?size=small",
        RecipeImageSize.MEDIUM,
      ),
    ).toBe("/api/recipes/images/pie.jpg?size=medium");
  });

  it("leaves outside URLs alone", () => {
    for (const url of [
      "https://example.com/pie.jpg?w=900",
      "http://example.com/pie.jpg",
      "blob:http://localhost/abc",
      "data:image/png;base64,AAAA",
    ]) {
      expect(recipeImageUrl(url, RecipeImageSize.SMALL)).toBe(url);
    }
  });

  it("never lets a filename leave the image route", () => {
    expect(recipeImageUrl("../x?y#z", RecipeImageSize.ORIGINAL)).toBe(
      "/api/recipes/images/..%2Fx%3Fy%23z",
    );
    expect(
      recipeImageUrl("javascript:alert(1)", RecipeImageSize.ORIGINAL),
    ).toBe("/api/recipes/images/javascript%3Aalert(1)");
  });

  it("offers exactly the sizes that are stored", () => {
    const sizes = Object.values(RecipeImageSize)
      .filter((size) => size !== RecipeImageSize.ORIGINAL)
      .sort();
    expect(sizes).toEqual(Object.keys(STORAGE_CONFIG.imageSizes).sort());
  });
});
