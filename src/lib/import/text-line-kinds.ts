import { readIngredientHeading } from "@/lib/import/ingredient-list";
import {
  startsWithQuantity,
  stripListMarker,
} from "@/lib/import/recipe-text-helpers";

export const NUMBERED_LINE = /^(?:step\s*)?\d+\s*[.):]\s+/i;
export const BULLET_LINE = /^[-*•·▪▢☐□◦‣⁃]/;

const MAX_INGREDIENT_LINE_LENGTH = 120;
const MAX_SHORT_LINE_LENGTH = 60;
const MAX_SENTENCE_STEP_LENGTH = 40;
const MAX_HEADING_LENGTH = 30;
const MAX_HEADING_WORDS = 4;

// Words a step opens with. Words that also start ingredient names ("brown
// sugar", "cream cheese", "top sirloin", "season salt", "store-bought") are
// left out, because a line that starts with one of these is read as a step.
const STEP_OPENING =
  /^(?:add|allow|arrange|bake|baste|beat|blend|blitz|boil|bring|brush|chill|chop|coat|combine|cook|cool|cover|crack|crush|cut|decorate|defrost|discard|dissolve|divide|drain|drizzle|enjoy|fill|flip|fold|freeze|fry|garnish with|grate|grease|grill|heat|keep|knead|ladle|layer|leave|let|line|marinate|mash|measure|melt|microwave|mix|peel|place|pour|preheat|prepare|press|pulse|purée|puree|put|refrigerate|reheat|remove|repeat|rest|return|rinse|roll|sauté|saute|scoop|scrape|sear|serve|shake|shape|sift|simmer|skim|slice|soak|spoon|sprinkle|squeeze|stir|strain|take|taste|toss|transfer|turn|wash|whip|whisk|wipe|wrap|in|into|on|onto|once|when|while|after|before|meanwhile|then|next|finally|first|using|start|begin|make|use|reduce|set)\b(?!-)/i;

export function startsLikeStep(line: string): boolean {
  const text = stripListMarker(line);
  return !startsWithQuantity(line) && STEP_OPENING.test(text);
}

export function looksLikeIngredient(line: string): boolean {
  if (readIngredientHeading(line) !== null) {
    return false;
  }
  if (line.length > MAX_INGREDIENT_LINE_LENGTH) {
    return false;
  }
  if (startsWithQuantity(line)) {
    return !/[.!?]$/.test(line) || line.length < MAX_SHORT_LINE_LENGTH;
  }
  if (startsLikeStep(line)) {
    return false;
  }
  return (
    BULLET_LINE.test(line) &&
    line.length < MAX_SHORT_LINE_LENGTH &&
    !/[.!?]$/.test(line)
  );
}

export function looksLikeInstruction(line: string): boolean {
  return (
    NUMBERED_LINE.test(line) ||
    startsLikeStep(line) ||
    (line.length >= MAX_SENTENCE_STEP_LENGTH && /[.!?)]$/.test(line))
  );
}

function hasListMarker(line: string): boolean {
  return BULLET_LINE.test(line) || NUMBERED_LINE.test(line);
}

// A short label such as "Items", "Then do this" or "The sauce:" that isn't one
// of the section names the parser knows. Whether it starts a section depends
// on the lines after it. One that opens like a step only counts when it sits
// above a bulleted or numbered list, so a plain "Blend" stays a step.
export function looksLikeUnknownHeading(
  line: string,
  next: string | null,
): boolean {
  if (hasListMarker(line)) {
    return false;
  }
  const text = line
    .replace(/^#+\s*/, "")
    .replace(/^\*\*(.*)\*\*$/, "$1")
    .replace(/[:：]\s*$/, "")
    .trim();
  return (
    text.length > 0 &&
    text.length <= MAX_HEADING_LENGTH &&
    text.split(/\s+/).length <= MAX_HEADING_WORDS &&
    /\p{L}/u.test(text) &&
    !/[.!?,;]$/.test(text) &&
    !startsWithQuantity(text) &&
    (!STEP_OPENING.test(text) || (next !== null && hasListMarker(next)))
  );
}
