import {
  parseIngredientList,
  readIngredientHeading,
} from "@/lib/import/ingredient-list";
import {
  type StepText,
  toParsedInstructions,
} from "@/lib/import/instruction-cleaning";
import {
  normalizeText,
  parseDurationText,
  parseServings,
  recipeTimes,
  startsWithQuantity,
  stripListMarker,
} from "@/lib/import/recipe-text-helpers";
import {
  BULLET_LINE,
  looksLikeIngredient,
  looksLikeInstruction,
  looksLikeUnknownHeading,
  NUMBERED_LINE,
  startsLikeStep,
} from "@/lib/import/text-line-kinds";
import type {
  ParsedIngredient,
  ParsedInstruction,
  RecipeParsingResult,
} from "@/lib/types/import-types";

enum TextSection {
  PREAMBLE = "preamble",
  INGREDIENTS = "ingredients",
  INSTRUCTIONS = "instructions",
  NOTES = "notes",
  OTHER = "other",
}

export interface TextParseResult {
  recipe: RecipeParsingResult;
  confidence: number;
  foundHeadings: boolean;
  // Sections like "Notes" or "Storage", one string each. Only pasted text and
  // photos use them: on a web page they're usually comments and clutter.
  notes: string[];
}

const INGREDIENT_HEADING =
  /^(ingredients?|ingredient list|recipe ingredients|ingredients (for|to serve|\(?serves|\(?makes)\b.{0,30}|ingredients (needed|required)|what you('|’)?ll need|you('|’)?ll need|you will need|what you need|you need|things you('|’)?ll need|items( needed| required| you('|’)?ll need)?|what('|’)?s in it|shopping list|grocery list)$/i;
const INSTRUCTION_HEADING =
  /^((recipe |cooking |step[- ]by[- ]step )?(instructions?|directions?|method)|the method|preparation( steps)?|prep|steps|procedure|step[- ]by[- ]step|how to make( it| this)?|how to|how it('|’)?s made|what to do|to make( it)?|to prepare|making it)$/i;
const NOTES_HEADING =
  /^(notes?|tips?|cook('|’)?s notes?|chef('|’)?s notes?|recipe notes|my notes|notes? (and|&) tips?|tips? (and|&) (notes?|tricks))$/i;
const TITLED_NOTES_HEADING =
  /^(storage( (and|&) reheating)?|storing|leftovers|make[- ]ahead|serving suggestions?|variations?|substitutions?)$/i;
const OTHER_HEADING =
  /^(nutrition( facts| information| per serving| values)?|equipment|faqs?|video|comments?|\d+ comments?|reviews?|\d+ reviews?|leave a (reply|comment|review)|rate this recipe|related( recipes| posts)?|more recipes|you (may|might) also (like|enjoy)|did you make this.*|tried this recipe.*)$/i;

const SERVINGS_LINE = /^(?:serves|servings|yield|yields|makes)\b\s*:?\s*(.+)$/i;
const MAX_METADATA_LINE_LENGTH = 50;
const PREP_LINE = /^prep(?:aration)?(?:\s+time\s*:?|\s*:)\s*(.+)$/i;
const COOK_LINE = /^(?:cook(?:ing)?|bake|baking)(?:\s+time\s*:?|\s*:)\s*(.+)$/i;
const TOTAL_LINE = /^total(?:\s+time\s*:?|\s*:)\s*(.+)$/i;
const STEP_ONLY_LINE = /^(step\s*)?\d+[.):]?$/i;
const MARKDOWN_HEADING = /^#{1,6}\s/;
const MARKDOWN_RULE_OR_FENCE = /^(`{3,}.*|~{3,}.*|([-*_])\2{2,})$/;
const MARKDOWN_BOLD = /(\*\*|__)(.+?)\1/g;
const MARKDOWN_ITALIC = /(?<![\w*])\*(?=\S)([^*]+?)(?<=\S)\*(?![\w*])/g;
const LEAD_IN_LINE = /[:：]$/;

const MAX_TITLE_LENGTH = 120;
const MAX_INGREDIENT_LINE_LENGTH = 120;
const MAX_DESCRIPTION_LENGTH = 400;

function stripInlineMarkdown(line: string): string {
  return line.replace(MARKDOWN_BOLD, "$2").replace(MARKDOWN_ITALIC, "$1");
}

function headingText(line: string): string {
  return line
    .replace(/^#+\s*/, "")
    .replace(/^\*\*(.*)\*\*$/, "$1")
    .replace(/[:：]\s*$/, "")
    .trim();
}

function detectSection(line: string): TextSection | null {
  const text = headingText(line);
  if (text.length > 40) {
    return null;
  }
  if (INGREDIENT_HEADING.test(text)) {
    return TextSection.INGREDIENTS;
  }
  if (INSTRUCTION_HEADING.test(text)) {
    return TextSection.INSTRUCTIONS;
  }
  if (NOTES_HEADING.test(text) || TITLED_NOTES_HEADING.test(text)) {
    return TextSection.NOTES;
  }
  if (OTHER_HEADING.test(text)) {
    return TextSection.OTHER;
  }
  return null;
}

interface RecipeMetadata {
  servings: number | null;
  prepTime: number | null;
  cookTime: number | null;
  totalTime: number | null;
}

function readMetadataLine(line: string, metadata: RecipeMetadata): boolean {
  const text = stripListMarker(line);
  if (text.length > MAX_METADATA_LINE_LENGTH) {
    return false;
  }
  const servings = text.match(SERVINGS_LINE);
  if (servings) {
    metadata.servings ??= parseServings(servings[1]);
    return true;
  }
  const prep = text.match(PREP_LINE);
  if (prep && /\d/.test(prep[1])) {
    metadata.prepTime ??= parseDurationText(prep[1]);
    return true;
  }
  const cook = text.match(COOK_LINE);
  if (cook && /\d/.test(cook[1])) {
    metadata.cookTime ??= parseDurationText(cook[1]);
    return true;
  }
  const total = text.match(TOTAL_LINE);
  if (total && /\d/.test(total[1])) {
    metadata.totalTime ??= parseDurationText(total[1]);
    return true;
  }
  return false;
}

// OCR and copied text often wrap a single step across several lines. Join a
// line onto the previous step unless it starts a new numbered or bulleted item,
// opens with a capitalised step word like "Blend", or the previous step
// already ended a sentence.
function mergeWrappedSteps(lines: string[]): string[] {
  const steps: string[] = [];
  for (const line of lines) {
    const startsNewItem =
      NUMBERED_LINE.test(line) ||
      BULLET_LINE.test(line) ||
      (/^\p{Lu}/u.test(line) && startsLikeStep(line));
    const previous = steps[steps.length - 1];
    if (previous && !startsNewItem && !/[.!?:)]$/.test(previous)) {
      steps[steps.length - 1] = `${previous} ${line}`;
    } else {
      steps.push(line);
    }
  }
  return steps
    .map((step) => stripListMarker(step))
    .filter((step) => step.length > 0);
}

function toInstructions(lines: string[]): ParsedInstruction[] {
  const steps: StepText[] = [];
  let group: string | null = null;
  let pending: string[] = [];
  const flush = () => {
    for (const text of mergeWrappedSteps(pending)) {
      steps.push({ text, groupName: group });
    }
    pending = [];
  };
  for (const line of lines) {
    if (STEP_ONLY_LINE.test(line)) continue;
    if (MARKDOWN_HEADING.test(line)) {
      flush();
      group = headingText(line).slice(0, 50) || null;
    } else {
      pending.push(line);
    }
  }
  flush();
  return toParsedInstructions(steps);
}

function looksLikeProse(line: string): boolean {
  return line.length > MAX_INGREDIENT_LINE_LENGTH && !startsWithQuantity(line);
}

function toIngredients(lines: string[]): ParsedIngredient[] {
  return parseIngredientList(lines.filter((line) => !looksLikeProse(line)));
}

function scoreConfidence(
  recipe: RecipeParsingResult,
  foundHeadings: boolean,
): number {
  const ingredientCount = recipe.ingredients.length;
  const withQuantity = recipe.ingredients.filter(
    (item) => item.quantity,
  ).length;
  const quantityRatio =
    ingredientCount > 0 ? withQuantity / ingredientCount : 0;

  const score =
    (recipe.title ? 0.15 : 0) +
    (Math.min(ingredientCount, 5) / 5) * 0.4 * (0.5 + 0.5 * quantityRatio) +
    (Math.min(recipe.instructions.length, 3) / 3) * 0.35 +
    (foundHeadings ? 0.1 : 0);

  return Math.round(score * 100) / 100;
}

interface NoteSection {
  heading: string | null;
  lines: string[];
}

interface TextSections {
  metadata: RecipeMetadata;
  preamble: string[];
  ingredientLines: string[];
  instructionLines: string[];
  notes: NoteSection[];
  foundHeadings: boolean;
}

// Notes are often short lines with no full stops, so a line only joins the
// one before it when it carries on in lowercase.
function mergeWrappedNotes(lines: string[]): string[] {
  const notes: string[] = [];
  for (const line of lines) {
    const text = stripListMarker(line);
    const previous = notes[notes.length - 1];
    const continues =
      previous !== undefined &&
      !BULLET_LINE.test(line) &&
      !NUMBERED_LINE.test(line) &&
      /^\p{Ll}/u.test(text) &&
      !/[.!?:]$/.test(previous);
    if (continues) {
      notes[notes.length - 1] = `${previous} ${text}`;
    } else if (text.length > 0) {
      notes.push(text);
    }
  }
  return notes;
}

function toNotes(sections: NoteSection[]): string[] {
  return sections.flatMap(({ heading, lines }) => {
    const text = mergeWrappedNotes(lines);
    return text.length > 0
      ? [[heading, ...text].filter(Boolean).join("\n")]
      : [];
  });
}

function continuesIngredients(line: string | null): boolean {
  return (
    line === null ||
    looksLikeIngredient(line) ||
    detectSection(line) !== null ||
    readIngredientHeading(line) !== null
  );
}

function startsSteps(line: string | null): boolean {
  return (
    line !== null &&
    !looksLikeIngredient(line) &&
    (startsLikeStep(line) || NUMBERED_LINE.test(line))
  );
}

// Sorts lines into sections by their headings. A heading the parser doesn't
// know, like "Items" or "What to do", starts a section when the lines after it
// look like that section and the text has no heading of its own for it. An
// ingredient list that runs straight into steps with no heading at all is
// split where a line that opens like a step follows an ingredient.
function splitSections(lines: string[]): TextSections {
  const sections: TextSections = {
    metadata: {
      servings: null,
      prepTime: null,
      cookTime: null,
      totalTime: null,
    },
    preamble: [],
    ingredientLines: [],
    instructionLines: [],
    notes: [],
    foundHeadings: false,
  };
  const known = new Set(lines.map(detectSection));
  const canInferIngredients = !known.has(TextSection.INGREDIENTS);
  const canInferInstructions = !known.has(TextSection.INSTRUCTIONS);
  let section = TextSection.PREAMBLE;

  lines.forEach((line, index) => {
    const next = lines[index + 1] ?? null;
    const afterNext = lines[index + 2] ?? null;
    const heading = detectSection(line);
    if (heading) {
      section = heading;
      sections.foundHeadings = true;
      if (heading === TextSection.NOTES) {
        const name = headingText(line);
        sections.notes.push({
          heading: NOTES_HEADING.test(name) ? null : name,
          lines: [],
        });
      }
      return;
    }
    if (
      section !== TextSection.INSTRUCTIONS &&
      section !== TextSection.NOTES &&
      readMetadataLine(line, sections.metadata)
    ) {
      return;
    }
    if (looksLikeUnknownHeading(line, next)) {
      const afterTitle =
        section !== TextSection.PREAMBLE || sections.preamble.length > 0;
      if (
        canInferIngredients &&
        afterTitle &&
        section !== TextSection.OTHER &&
        section !== TextSection.NOTES &&
        sections.ingredientLines.length === 0 &&
        next !== null &&
        looksLikeIngredient(next) &&
        continuesIngredients(afterNext)
      ) {
        section = TextSection.INGREDIENTS;
        return;
      }
      if (
        canInferInstructions &&
        section === TextSection.INGREDIENTS &&
        sections.instructionLines.length === 0 &&
        startsSteps(next)
      ) {
        section = TextSection.INSTRUCTIONS;
        return;
      }
    }
    if (
      canInferInstructions &&
      section === TextSection.INGREDIENTS &&
      index > 0 &&
      looksLikeIngredient(lines[index - 1]) &&
      startsSteps(line)
    ) {
      section = TextSection.INSTRUCTIONS;
    }
    if (section === TextSection.INGREDIENTS) {
      sections.ingredientLines.push(line);
    } else if (section === TextSection.INSTRUCTIONS) {
      sections.instructionLines.push(line);
    } else if (section === TextSection.NOTES) {
      sections.notes[sections.notes.length - 1]?.lines.push(line);
    } else if (section === TextSection.PREAMBLE) {
      sections.preamble.push(line);
    }
  });
  return sections;
}

// Ingredients written with no heading of their own, just above a section the
// parser knows, such as a list right before "Instructions". Ingredient group
// labels inside the list stay with it.
function trailingIngredientStart(preamble: string[]): number {
  let start = preamble.length;
  let ingredientCount = 0;
  while (start > 0) {
    const line = preamble[start - 1];
    if (looksLikeIngredient(line)) {
      ingredientCount += 1;
    } else if (readIngredientHeading(line) === null) {
      break;
    }
    start -= 1;
  }
  while (start < preamble.length && !looksLikeIngredient(preamble[start])) {
    start += 1;
  }
  return ingredientCount > 0 ? start : preamble.length;
}

export function parseRecipeText(
  input: string,
  titleHint: string | null,
): TextParseResult {
  const lines = normalizeText(input)
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !MARKDOWN_RULE_OR_FENCE.test(line))
    .map(stripInlineMarkdown);

  const {
    metadata,
    preamble,
    ingredientLines,
    instructionLines,
    notes,
    foundHeadings,
  } = splitSections(lines);

  let descriptionLines = preamble;
  if (foundHeadings && ingredientLines.length === 0) {
    const start = trailingIngredientStart(preamble);
    descriptionLines = preamble.slice(0, start);
    ingredientLines.push(...preamble.slice(start));
  } else if (!foundHeadings) {
    descriptionLines = [];
    const looseIngredients: string[] = [];
    const looseSteps: string[] = [];
    for (const line of preamble) {
      if (looksLikeIngredient(line)) {
        looseIngredients.push(line);
      } else if (looksLikeInstruction(line)) {
        looseSteps.push(line);
      } else if (looseIngredients.length === 0 && looseSteps.length === 0) {
        descriptionLines.push(line);
      }
    }
    ingredientLines.unshift(...looseIngredients);
    instructionLines.unshift(...looseSteps);
  }

  const titleCandidates = descriptionLines.filter(
    (line) => line.length <= MAX_TITLE_LENGTH,
  );
  const titleLine =
    titleHint?.trim() ||
    titleCandidates.find((line) => MARKDOWN_HEADING.test(line)) ||
    titleCandidates.find((line) => !LEAD_IN_LINE.test(line)) ||
    titleCandidates[0] ||
    null;
  const description = descriptionLines
    .filter(
      (line) =>
        line !== titleLine &&
        !MARKDOWN_HEADING.test(line) &&
        !LEAD_IN_LINE.test(line),
    )
    .slice(0, 2)
    .join(" ");

  const recipe: RecipeParsingResult = {
    title: titleLine ? headingText(titleLine) : null,
    description:
      description.length > 0 &&
      description.length <= MAX_DESCRIPTION_LENGTH &&
      descriptionLines.length <= 4
        ? description
        : null,
    servings: metadata.servings,
    ...recipeTimes(metadata.prepTime, metadata.cookTime, metadata.totalTime),
    ingredients: toIngredients(ingredientLines),
    instructions: toInstructions(instructionLines),
    tags: [],
    difficulty: null,
    cuisine: null,
    nutrition: null,
  };

  return {
    recipe,
    confidence: scoreConfidence(recipe, foundHeadings),
    foundHeadings,
    notes: toNotes(notes),
  };
}
