import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { createOperationLogger, logError } from "@/lib/logging/logger";
import {
  renderShoppingPdf,
  shoppingLayoutOptions,
} from "@/lib/pdf/render-shopping-pdf";
import {
  findShoppingRecipe,
  loadRecipeShoppingData,
} from "@/lib/shopping/recipe-shopping";
import { servingsFactor } from "@/lib/utils/ingredient-scaling";
import {
  buildShoppingList,
  EMPTY_SHOPPING_EDITS,
  recipeShoppingSubtitle,
  scaleShoppingSources,
} from "@/lib/utils/shopping-list";
import { shoppingPdfFilename } from "@/lib/utils/shopping-pdf-url";
import {
  recipeShoppingPdfQuerySchema,
  shoppingChoicesFromQuery,
} from "@/lib/validations/shopping-pdf-schemas";

const logger = createOperationLogger("recipe-shopping-pdf");

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const query = recipeShoppingPdfQuerySchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  if (!query.success) {
    return NextResponse.json({ error: "Invalid options" }, { status: 400 });
  }

  const { slug } = await params;

  try {
    const recipe = await findShoppingRecipe(slug, session.user.id);
    if (!recipe) {
      return NextResponse.json({ error: "Recipe not found" }, { status: 404 });
    }

    const { servings, units, download } = query.data;
    const { sources, uncounted } = await loadRecipeShoppingData(
      recipe,
      session.user.id,
    );
    const scaled = scaleShoppingSources(
      sources,
      servingsFactor(recipe.servings, servings ?? 0),
    );
    const pdf = await renderShoppingPdf({
      title: recipe.title,
      author: recipe.authorName,
      subtitle: recipeShoppingSubtitle(servings ?? recipe.servings),
      list: buildShoppingList(scaled, EMPTY_SHOPPING_EDITS, units),
      uncounted,
      options: shoppingLayoutOptions(shoppingChoicesFromQuery(query.data)),
    });

    const disposition = download ? "attachment" : "inline";
    return new NextResponse(pdf as BodyInit, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${disposition}; filename="${shoppingPdfFilename(recipe.slug)}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    logError(logger, "Recipe shopping PDF failed", error, { slug });
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
