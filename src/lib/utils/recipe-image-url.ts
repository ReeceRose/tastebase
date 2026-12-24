import { RecipeImageSize } from "@/lib/types";

const IMAGE_ROUTE = "/api/recipes/images/";
const EXTERNAL_URL = /^(https?:\/\/|blob:|data:image\/)/i;

// Every size but the original is centre-cropped (thumbnail to a square, the
// rest to 4:3), so use the original wherever the whole picture shows. A URL
// from outside the app is returned as it is, since it has no other sizes.
export function recipeImageUrl(image: string, size: RecipeImageSize): string {
  if (EXTERNAL_URL.test(image)) return image;
  const filename = image.startsWith(IMAGE_ROUTE)
    ? image.slice(IMAGE_ROUTE.length).split("?")[0]
    : encodeURIComponent(image);
  const url = `${IMAGE_ROUTE}${filename}`;
  return size === RecipeImageSize.ORIGINAL ? url : `${url}?size=${size}`;
}
