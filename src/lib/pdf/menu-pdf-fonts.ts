import path from "node:path";
import { Font } from "@react-pdf/renderer";
import "@/lib/pdf/recipe-pdf-fonts";
import { PdfFontStyle } from "@/lib/types";

const FONT_DIRECTORY = path.join(process.cwd(), "public", "fonts", "pdf");
const LATIN_FAMILY = "Cormorant";
const LATIN_EXTENDED_FAMILY = "Cormorant Extended";

interface FontFace {
  weight: number;
  style: PdfFontStyle;
}

const FONT_FACES: FontFace[] = [
  { weight: 400, style: PdfFontStyle.NORMAL },
  { weight: 400, style: PdfFontStyle.ITALIC },
  { weight: 600, style: PdfFontStyle.NORMAL },
];

function registerFamily(family: string, subset: string) {
  Font.register({
    family,
    fonts: FONT_FACES.map(({ weight, style }) => ({
      src: path.join(
        FONT_DIRECTORY,
        `cormorant-garamond-${subset}-${weight}-${style}.woff`,
      ),
      fontWeight: weight,
      fontStyle: style,
    })),
  });
}

registerFamily(LATIN_FAMILY, "latin");
registerFamily(LATIN_EXTENDED_FAMILY, "latin-ext");

export const MENU_SERIF_FAMILY = [LATIN_FAMILY, LATIN_EXTENDED_FAMILY];
