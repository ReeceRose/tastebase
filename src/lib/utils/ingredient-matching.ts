/**
 * Keys for lining up the same ingredient across recipes. The strict key keeps
 * every word that describes the ingredient; the loose key also drops size,
 * preparation and grade words and joins common synonyms. Words that change
 * what the ingredient is ("peanut" butter, egg "yolk", "brown" sugar) are never
 * dropped, so a missed match costs an extra row rather than a wrong one.
 */

const DESCRIPTORS = new Set([
  "large",
  "extra-large",
  "small",
  "medium",
  "jumbo",
  "fresh",
  "freshly",
  "finely",
  "coarsely",
  "roughly",
  "thinly",
  "chopped",
  "minced",
  "diced",
  "sliced",
  "grated",
  "shredded",
  "crushed",
  "peeled",
  "seeded",
  "softened",
  "melted",
  "cold",
  "chilled",
  "warm",
  "room-temperature",
  "unsalted",
  "salted",
  "packed",
  "firmly",
  "lightly",
  "light",
  "dark",
  "extra-virgin",
  "virgin",
  "kosher",
  "fine",
  "good-quality",
  "quality",
  "organic",
  "pure",
  "semisweet",
  "semi-sweet",
  "bittersweet",
  "boneless",
  "skinless",
  "can",
  "cans",
  "tin",
  "tins",
  "jar",
  "jars",
  "of",
  "a",
  "an",
  "the",
  "cubed",
  "halved",
  "halves",
  "quartered",
  "trimmed",
  "rinsed",
  "drained",
  "sifted",
  "beaten",
  "whisked",
  "toasted",
  "ripe",
  "heaping",
  "heaped",
  "level",
  "scant",
  "generous",
  "plain",
  "uncooked",
  "raw",
  "cooked",
  "boiling",
  "lukewarm",
  "tepid",
  "ice-cold",
  "low-sodium",
  "reduced-sodium",
  "no-salt-added",
  "homemade",
  "store-bought",
  "thick-cut",
  "thin-cut",
  "center-cut",
  "centre-cut",
  "bone-in",
  "skin-on",
  "free-range",
  "pasture-raised",
  "lean",
  "extra-lean",
  "full-fat",
  "low-fat",
  "fat-free",
  "nonfat",
  "natural",
  "unsweetened",
  "dutch-process",
  "dutch-processed",
  "cracked",
  "squeezed",
  "freshly-squeezed",
  "pitted",
  "stemmed",
  "cored",
  "hulled",
  "deveined",
  "shelled",
  "loosely",
  "about",
  "snipped",
  "unbleached",
  "bleached",
  "each",
  "coarse",
  "good",
  "very",
  "picked",
  "cup",
  "cups",
  "tablespoon",
  "tablespoons",
  "tbsp",
  "teaspoon",
  "teaspoons",
  "tsp",
  "handful",
  "handfuls",
  "pinch",
  "dash",
  "bunch",
  "bunches",
  "sprig",
  "sprigs",
  "stalk",
  "stalks",
  "head",
  "heads",
  "piece",
  "slice",
  "slices",
  "sheet",
  "sheets",
  "approximately",
  "approx",
]);

// Spices and herbs bought the same way whether a recipe says "dried" or
// "ground". Ginger, coriander and mustard are left out: ground ginger isn't
// fresh ginger, and plain "coriander" or "mustard" means something else.
const HERBS_AND_SPICES =
  "(?:oregano|basil|thyme|rosemary|parsley|dill|sage|tarragon|marjoram|mint|chives|cumin|cinnamon|nutmeg|allspice|cardamom|turmeric|paprika|smoked paprika|cayenne|cayenne pepper|cloves|black pepper|white pepper|fennel seeds?|chili powder|chipotle powder|ancho chili powder|italian seasoning)";
const LEAFY_HERBS =
  "(basil|mint|sage|parsley|cilantro|thyme|oregano|rosemary|dill|tarragon|marjoram)";
const CHEESES =
  "(cheddar|sharp cheddar|parmesan|mozzarella|feta|ricotta|gruyere|pecorino romano|pecorino|monterey jack|swiss|provolone|fontina|gouda|halloumi|mascarpone|manchego|emmental|asiago|havarti|brie|camembert)";

const SYNONYMS: [RegExp, string][] = [
  [new RegExp(`\\b(?:dried|ground) (?=${HERBS_AND_SPICES}\\b)`), ""],
  [new RegExp(`\\b${CHEESES} cheese\\b`), "$1"],
  [new RegExp(`\\b${LEAFY_HERBS} (?:leaves|leaf|sprigs?)\\b`), "$1"],
  [new RegExp(`\\b(?:sprigs?|leaves) (?:of )?${LEAFY_HERBS}\\b`), "$1"],
  [/\b(?:flat[- ]leaf|italian|curly) parsley\b/, "parsley"],
  [/\b(?:parmigiano[- ]reggiano|parmigiano|grana padano)\b/, "parmesan"],
  [/\bcayenne pepper\b/, "cayenne"],
  [
    /\b(?:crushed red pepper|red pepper flakes|chil[ei] flakes|chilli flakes|red chil[ei] flakes|crushed chil[ei]s?)\b/,
    "red pepper flakes",
  ],
  [/\bchilli\b/g, "chili"],
  [/\bchiles\b/g, "chilies"],
  [
    /\b(?:neutral|vegetable|canola|rapeseed|sunflower|grapeseed|safflower|neutral-flavou?red|flavou?rless) oil\b/,
    "neutral oil",
  ],
  [/\b(?:nonstick|non-stick)(?: cooking)? spray\b/, "cooking spray"],
  [/\b(?:all[- ]purpose|plain|ap) flour\b/, "flour"],
  [/\bself[- ]r(?:is|ais)ing flour\b/, "self-rising flour"],
  [/\b(?:strong white|strong bread|strong) flour\b/, "bread flour"],
  [/\b(?:wholemeal|whole[- ]wheat) flour\b/, "whole wheat flour"],
  [
    /\b(?:icing|powdered|confectioners'?|confectioner's) sugar\b/,
    "powdered sugar",
  ],
  [/\b(?:white|granulated|caster|castor|superfine|cane) sugar\b/, "sugar"],
  [/\b(?:demerara|turbinado|raw) sugar\b/, "turbinado sugar"],
  [/\b(?:scallions?|green onions?|spring onions?)\b/, "scallions"],
  [/\b(?:yellow|brown|white|sweet|spanish|cooking) onions?\b/, "onion"],
  [/\b(?:coriander leaf|coriander leaves|cilantro leaves)\b/, "cilantro"],
  [/\bcorn ?(?:flour|starch)\b/, "cornstarch"],
  [/\b(?:bicarbonate of soda|bicarb soda|bicarb)\b/, "baking soda"],
  [/\b(?:double|heavy whipping|whipping|thickened) cream\b/, "heavy cream"],
  [/\bhalf[- ]and[- ]half\b/, "half-and-half"],
  [/\b(?:whole|2%|homogenized|full-cream) milk\b/, "milk"],
  [/\byoghurt\b/, "yogurt"],
  [/\bmayo\b/, "mayonnaise"],
  [/\baubergines?\b/, "eggplant"],
  [/\bcourgettes?\b/, "zucchini"],
  [/\brocket\b/, "arugula"],
  [
    /\bwhole (?=(?:fresh )?(?:chives|basil|mint|sage|parsley|cilantro|thyme|oregano|rosemary|dill|tarragon|bay leaf|bay leaves)\b|(?:black |white |pink )?peppercorns?\b|cloves\b|allspice\b|cumin seeds?\b|coriander seeds?\b|cardamom pods?\b|nutmeg\b)/,
    "",
  ],
  [/\b(?:king|tiger|jumbo|colossal) (?=prawns?\b|shrimps?\b)/, ""],
  [/\bprawns?\b/, "shrimp"],
  [/\b(?:garbanzo beans?|chick peas?)\b/, "chickpeas"],
  [/\b(?:capsicums?|sweet peppers?)\b/, "bell pepper"],
  [/\b(?:minced|mince) (beef|pork|lamb|turkey|chicken|veal)\b/, "ground $1"],
  [/\b(beef|pork|lamb|turkey|chicken|veal) mince\b/, "ground $1"],
  [
    /\b(chicken|beef|vegetable|veggie|turkey|bone) (?:stock|broth)\b/,
    "$1 broth",
  ],
  [/\bveggie broth\b/, "vegetable broth"],
  [/\b(?:soya sauce|shoyu)\b/, "soy sauce"],
  [/\bworcestershire(?: sauce)?\b/, "worcestershire sauce"],
  [/\bdijon(?: mustard)?\b/, "dijon mustard"],
  [/\bpanko(?: bread ?crumbs)?\b/, "panko"],
  [/\bbread ?crumbs\b/, "breadcrumbs"],
  [
    /\b(?:old[- ]fashioned rolled|old[- ]fashioned|rolled) oats\b/,
    "rolled oats",
  ],
  [/\bcocoa(?: powder)?\b/, "cocoa powder"],
  [
    /\b(?:maldon(?: sea)? salt|flaky salt|salt flakes|sea salt flakes)\b/,
    "flaky salt",
  ],
  [/\b(?:sea|table|fine|cooking) salt\b/, "salt"],
  [
    /\bjuice (?:of )?(?:an? |one |half an? )?(lemon|lime|orange)s?\b/,
    "$1 juice",
  ],
  [/\bzest (?:of )?(?:an? |one |half an? )?(lemon|lime|orange)s?\b/, "$1 zest"],
  [/\bvanilla(?! bean| pod| paste)(?: extract| essence)?\b/, "vanilla extract"],
  [/\b(?:garlic cloves?|cloves? garlic)\b/, "garlic"],
  [/\bchocolate (?:chips|chunks|morsels|pieces|callets|wafers)\b/, "chocolate"],
  [/\bjalapeno peppers?\b/, "jalapeno"],
  [/^(?:ground )?pepper$/, "black pepper"],
];

// Words that describe a kind rather than name a food: "white or yellow onion"
const MODIFIERS = new Set([
  "white",
  "red",
  "yellow",
  "green",
  "orange",
  "brown",
  "black",
  "purple",
  "golden",
  "sweet",
  "hot",
  "mild",
  "spanish",
  "vidalia",
  "baby",
]);

// Nouns a variety name leans on: "russet or Yukon Gold potatoes"
const VARIETY_NOUNS = new Set([
  "potato",
  "onion",
  "apple",
  "pear",
  "tomato",
  "pepper",
  "mushroom",
  "rice",
  "bean",
  "lentil",
  "squash",
  "lettuce",
  "cheese",
  "vinegar",
  "wine",
  "noodle",
  "pasta",
  "flour",
  "chile",
  "chili",
]);

const SINGULAR_EXCEPTIONS = new Set([
  "asparagus",
  "couscous",
  "hummus",
  "molasses",
  "swiss",
  "grits",
  "cookies",
  "brownies",
]);

const IRREGULAR_SINGULARS: Record<string, string> = {
  leaves: "leaf",
  halves: "half",
  loaves: "loaf",
  knives: "knife",
};

export interface IngredientKeys {
  strict: string;
  loose: string;
  label: string;
}

function singular(word: string): string {
  if (SINGULAR_EXCEPTIONS.has(word)) return word;
  if (IRREGULAR_SINGULARS[word]) return IRREGULAR_SINGULARS[word];
  if (/[^aeiou]ies$/.test(word)) return `${word.slice(0, -3)}y`;
  if (/oes$/.test(word)) return word.slice(0, -2);
  if (/(?:ch|sh|x|ss)es$/.test(word)) return word.slice(0, -2);
  if (/[^su]s$/.test(word)) return word.slice(0, -1);
  return word;
}

function withSingularEnd(words: string[]): string {
  if (words.length === 0) return "";
  const last = words[words.length - 1];
  return [...words.slice(0, -1), singular(last)].join(" ");
}

// Brands say nothing about what to buy: "King Arthur all-purpose flour"
const BRANDS =
  /\b(?:morton[’']?s|diamond crystal|king arthur|bob[’']?s red mill|gold medal|pillsbury|domino|c&h|kerrygold|land o[’']? ?lakes|philadelphia|hellmann[’']?s|best foods|duke[’']?s|heinz|kraft|ghirardelli|guittard|valrhona|callebaut|nestle|toll house|hershey[’']?s|baker[’']?s|fleischmann[’']?s|red star|saf|kikkoman|lee kum kee|frank[’']?s redhot|tabasco|cholula|maille|grey poupon|mccormick|simply organic|better than bouillon|swanson|kitchen basics|imperial|redpath|lantic|crisco|mazola|bertolli|colavita|california olive ranch|cabot|tillamook|horizon|organic valley|fage|chobani|oikos|stonyfield|libby[’']?s|carnation|eagle brand|karo|lyle[’']?s|ocean spray|knorr|oxo|maggi|goya|mutti|cento|muir glen|hunt[’']?s|rao[’']?s|de cecco|barilla|garofalo)\b/g;

// "8 to 10 ounce each chicken breasts" and "28-oz can tomatoes": sizes an
// importer left in the name
const MEASURE_IN_NAME =
  /\b\d[\d/.,]*(?:\s*(?:-|–|to)\s*\d[\d/.,]*)?\s*-?(?:ounces?|oz|pounds?|lbs?|grams?|g|kg|ml|inch(?:es)?|in|cm)\b(?:\s+each)?/g;
const NUMBER_RANGE = /\b\d[\d/.,]*\s*(?:-|–|to)\s*\d[\d/.,]*\b/g;

// The first part of the name that says what the ingredient is: in
// "boneless, skinless chicken thighs" that's the last part, not the first
function namingSegment(text: string): string {
  const segments = text.split(/[,;:]/);
  return (
    segments.find((segment) =>
      phraseWords(segment).some((word) => !DESCRIPTORS.has(word)),
    ) ?? segments[0]
  );
}

function mainPhrase(name: string): string {
  const cleaned = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[“”"]/g, "")
    .replace(MEASURE_IN_NAME, " ")
    .replace(NUMBER_RANGE, " ");
  return namingSegment(cleaned)
    .replace(BRANDS, " ")
    .split(
      /\s(?:such as|like|e\.g\.|eg|with|for|to taste|divided|plus more|plus extra|or more|at room temperature)(?:\s|$)/,
    )[0]
    .replace(/\broom temperature\b/g, "room-temperature")
    .replace(/\bgood quality\b/g, "good-quality")
    .replace(/\bextra virgin\b/g, "extra-virgin")
    .replace(/\bextra large\b/g, "extra-large")
    .trim();
}

function phraseWords(phrase: string): string[] {
  return phrase
    .split(/\s+/)
    .map((word) => word.replace(/^[^a-z0-9]+|[^a-z0-9'-]+$/g, ""))
    .filter((word) => word.length > 0 && !/^\d/.test(word));
}

// "cilantro or parsley" is cilantro; "russet or Yukon Gold potatoes" is
// russet potatoes; "salt and pepper" is salt
function firstChoice(words: string[]): string[] {
  const split = words.findIndex((word) => word === "or" || word === "and");
  if (split === -1) return words;
  const before = words.slice(0, split);
  const after = words.slice(split + 1);
  if (before.length === 0) return firstChoice(after);
  const noun = after[after.length - 1];
  if (
    before.length === 1 &&
    (after.length > 1 || MODIFIERS.has(before[0])) &&
    VARIETY_NOUNS.has(singular(noun))
  ) {
    const rest =
      after.length > 2 && MODIFIERS.has(after[0]) ? after.slice(1) : [noun];
    return [before[0], ...rest];
  }
  return before;
}

function withSynonyms(words: string[]): string[] {
  const joined = SYNONYMS.reduce(
    (text, [pattern, replacement]) => text.replace(pattern, replacement),
    words.join(" "),
  );
  return joined.split(/\s+/).filter(Boolean);
}

// Synonyms run before descriptors go, so "crushed red pepper" and "freshly
// ground black pepper" are read whole, and again after, so "packed light
// brown sugar" can still reach "brown sugar".
function looseWords(phrase: string): string[] {
  const kept = firstChoice(
    withSynonyms(phraseWords(phrase)).filter((word) => !DESCRIPTORS.has(word)),
  );
  return withSynonyms(kept);
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function ingredientKeys(name: string): IngredientKeys {
  const phrase = mainPhrase(name);
  const strictWords = phraseWords(phrase);
  const loose = looseWords(phrase);
  const strict = withSingularEnd(strictWords);
  const looseKey = loose.length > 0 ? withSingularEnd(loose) : strict;
  const labelWords = loose.length > 0 ? loose : strictWords;

  return {
    strict: strict || name.trim().toLowerCase(),
    loose: looseKey || name.trim().toLowerCase(),
    label: capitalise(labelWords.join(" ") || name.trim()),
  };
}
