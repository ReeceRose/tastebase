import { z } from "zod";
import {
  MeasurementUnit,
  PaperSize,
  ShoppingPdfSize,
  ShoppingPdfStyle,
} from "@/lib/types";
import type { ShoppingPdfChoices } from "@/lib/types/shopping-pdf-types";
import { MAX_SCALED_SERVINGS } from "@/lib/utils/recipe-view";

export const shoppingPdfQueryFields = {
  paper: z.enum(PaperSize).default(PaperSize.LETTER),
  style: z.enum(ShoppingPdfStyle).default(ShoppingPdfStyle.STANDARD),
  size: z.enum(ShoppingPdfSize).default(ShoppingPdfSize.SMALL),
  columns: z.coerce.number().int().min(1).max(2).default(2),
  dishes: z.stringbool().default(true),
  download: z.stringbool().default(false),
};

const shoppingPdfQuerySchema = z.object(shoppingPdfQueryFields);

export const recipeShoppingPdfQuerySchema = z.object({
  ...shoppingPdfQueryFields,
  units: z.enum(MeasurementUnit).default(MeasurementUnit.METRIC),
  servings: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_SCALED_SERVINGS)
    .nullable()
    .default(null),
});

export function shoppingChoicesFromQuery(
  query: z.infer<typeof shoppingPdfQuerySchema>,
): ShoppingPdfChoices {
  return {
    paper: query.paper,
    listStyle: query.style,
    listSize: query.size,
    twoColumns: query.columns === 2,
    showDishes: query.dishes,
  };
}
