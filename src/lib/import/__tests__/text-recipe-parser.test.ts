import { describe, expect, it } from "vitest";
import { parseRecipeText } from "@/lib/import/text-recipe-parser";

const TIDY_RECIPE = `Classic Pancakes
Fluffy weekend pancakes.
Serves 4
Prep time: 10 minutes
Cook time: 20 mins

Ingredients
1 1/2 cups all-purpose flour
2 tbsp sugar
1 tsp baking powder
1 1/4 cups milk
1 egg

Instructions
1. Whisk the dry ingredients together in a large bowl.
2. Add the milk and egg and stir until just combined.
3. Cook on a griddle over medium heat for 2-3 minutes per side.

Notes
Leftovers freeze well.`;

const RASPBERRY_COULIS = `Raspberry Coulie

Items
- 6oz raspberries 
- 1/4 cup water
- 1/4 cups sugar

Instructions 
- in saucepan combine all ingredients
- Bring to boil
- Turn heat to low
- Cook for 5 minutes or until sugar is dissolved 
- Blend
- Strain all seeds and then refrigerate`;

const COULIS_INGREDIENTS = ["raspberries", "water", "sugar"];
const COULIS_STEPS = [
  "in saucepan combine all ingredients",
  "Bring to boil",
  "Turn heat to low",
  "Cook for 5 minutes or until sugar is dissolved",
  "Blend",
  "Strain all seeds and then refrigerate",
];

function namesAndSteps(text: string) {
  const { recipe } = parseRecipeText(text, null);
  return {
    title: recipe.title,
    description: recipe.description,
    ingredients: recipe.ingredients.map((item) => item.name),
    steps: recipe.instructions.map((step) => step.instruction),
  };
}

describe("parseRecipeText", () => {
  it("parses a recipe with headings", () => {
    const { recipe, confidence } = parseRecipeText(TIDY_RECIPE, null);

    expect(recipe.title).toBe("Classic Pancakes");
    expect(recipe.description).toBe("Fluffy weekend pancakes.");
    expect(recipe.servings).toBe(4);
    expect(recipe.prepTime).toBe(10);
    expect(recipe.cookTime).toBe(20);
    expect(recipe.ingredients).toHaveLength(5);
    expect(recipe.ingredients[0]).toMatchObject({
      quantity: "1 1/2",
      unit: "cups",
      name: "all-purpose flour",
    });
    expect(recipe.instructions).toHaveLength(3);
    expect(recipe.instructions[2]).toMatchObject({
      step: 3,
      timeMinutes: 3,
      temperature: "medium heat",
    });
    expect(confidence).toBeGreaterThanOrEqual(0.9);
  });

  it("keeps notes after the instructions out of the steps", () => {
    const { recipe, notes } = parseRecipeText(TIDY_RECIPE, null);
    expect(
      recipe.instructions.some((step) => step.instruction.includes("freeze")),
    ).toBe(false);
    expect(notes).toEqual(["Leftovers freeze well."]);
  });

  it("keeps each notes section, named when it isn't just notes", () => {
    const { notes, recipe } = parseRecipeText(
      `Stew\nIngredients\n1 lb beef\nMethod\n1. Brown the beef.\nTips:\n- Use chuck.\n- Makes great leftovers.\nStorage\nKeeps 3 days in the fridge and\nfreezes for a month.\nNutrition facts\n300 calories\n12 comments\nLoved it!`,
      null,
    );
    expect(notes).toEqual([
      "Use chuck.\nMakes great leftovers.",
      "Storage\nKeeps 3 days in the fridge and freezes for a month.",
    ]);
    expect(recipe.servings).toBeNull();
  });

  it("keeps short note lines apart", () => {
    expect(
      parseRecipeText(
        "Toast\nIngredients\n1 slice bread\nMethod\n1. Toast it.\nNotes\nBest served warm\nKeeps a day\nor two if wrapped",
        null,
      ).notes,
    ).toEqual(["Best served warm\nKeeps a day or two if wrapped"]);
  });

  it("skips an empty notes heading", () => {
    expect(
      parseRecipeText(
        "Toast\nIngredients\n1 slice bread\nMethod\n1. Toast it.\nNotes",
        null,
      ).notes,
    ).toEqual([]);
  });

  it("accepts markdown headings and ingredient group labels", () => {
    const { recipe } = parseRecipeText(
      `# Tacos\n\n## Ingredients:\nFor the salsa:\n2 tomatoes\n1 onion\n\n## Method\n- Chop everything.\n- Mix and serve.`,
      null,
    );
    expect(recipe.title).toBe("Tacos");
    expect(recipe.ingredients.map((item) => item.name)).toEqual([
      "tomatoes",
      "onion",
    ]);
    expect(recipe.instructions.map((step) => step.instruction)).toEqual([
      "Chop everything.",
      "Mix and serve.",
    ]);
  });

  it("keeps ingredient and step sections", () => {
    const { recipe } = parseRecipeText(
      `Tacos\n\nIngredients\nFor the salsa:\n2 tomatoes\nFor the filling:\n1 lb beef\n\nMethod\n## The salsa\n- Chop the tomatoes.\n## The filling\n- Brown the beef.`,
      null,
    );
    expect(recipe.ingredients.map((row) => row.groupName)).toEqual([
      "For the salsa",
      "For the filling",
    ]);
    expect(recipe.instructions.map((step) => step.groupName)).toEqual([
      "The salsa",
      "The filling",
    ]);
  });

  it("stops the ingredients at page clutter headings", () => {
    const { recipe } = parseRecipeText(
      `Ingredients\n1 cup flour\n2 eggs\nInstructions\n1. Mix it all together.\n2. Bake until golden brown.\n615 Comments\n3 reviews / 5 average\nGreat recipe!`,
      "Cake",
    );
    expect(recipe.instructions).toHaveLength(2);
  });

  it("joins steps that wrap across lines", () => {
    const { recipe } = parseRecipeText(
      `Ingredients\n1 cup rice\nDirections\n1. Rinse the rice and add it\nto a pot with two cups of water.\n2. Simmer for 18 minutes.`,
      null,
    );
    expect(recipe.instructions[0].instruction).toBe(
      "Rinse the rice and add it to a pot with two cups of water.",
    );
    expect(recipe.instructions[1].timeMinutes).toBe(18);
  });

  it("classifies lines when there are no headings", () => {
    const { recipe } = parseRecipeText(
      `Garlic Bread\n4 tbsp butter\n2 cloves garlic\n1 baguette\nMix the butter and garlic, then spread it over the sliced baguette.\nBake at 400°F for 10 minutes until crisp.`,
      null,
    );
    expect(recipe.title).toBe("Garlic Bread");
    expect(recipe.ingredients).toHaveLength(3);
    expect(recipe.instructions).toHaveLength(2);
    expect(recipe.instructions[1].temperature).toBe("400°F");
  });

  it("uses the title hint when provided", () => {
    const { recipe } = parseRecipeText(TIDY_RECIPE, "Pancakes from the site");
    expect(recipe.title).toBe("Pancakes from the site");
  });

  it("reads a recipe formatted with Markdown", () => {
    const { recipe } = parseRecipeText(
      `Here's the recipe from your photo:

# Grandma's Apple Crumble

A simple family dessert.

**Serves:** 6
**Prep time:** 20 minutes

---

## Ingredients

### For the filling
- 6 **large** apples, peeled
- 1/2 cup sugar

### Topping
- 1 cup flour

## Instructions

1. **Prepare the apples:** Slice them thinly.
2. Bake at 350°F for *45 minutes*.

## Notes

- Great with ice cream.`,
      null,
    );

    expect(recipe.title).toBe("Grandma's Apple Crumble");
    expect(recipe.description).toBe("A simple family dessert.");
    expect(recipe.servings).toBe(6);
    expect(recipe.prepTime).toBe(20);
    expect(recipe.ingredients.map((item) => item.name)).toEqual([
      "large apples",
      "sugar",
      "flour",
    ]);
    expect(recipe.instructions.map((step) => step.instruction)).toEqual([
      "Prepare the apples: Slice them thinly.",
      "Bake at 350°F for 45 minutes.",
    ]);
  });

  it("recognises a bold heading with the colon outside the bold", () => {
    const { recipe } = parseRecipeText(
      `**Banana Bread**

**Ingredients:**
* 3 bananas
* 2 cups flour

**Instructions**:
1. Mash the bananas.
2. Mix in the flour and bake for 1 hour.`,
      null,
    );

    expect(recipe.title).toBe("Banana Bread");
    expect(recipe.ingredients).toHaveLength(2);
    expect(recipe.instructions).toHaveLength(2);
  });

  it("ignores code fences around a recipe", () => {
    const { recipe } = parseRecipeText(
      "```\nPancakes\n\nIngredients\n1 cup flour\n1 egg\n\nMethod\n1. Mix.\n2. Fry.\n```",
      null,
    );

    expect(recipe.title).toBe("Pancakes");
    expect(recipe.instructions.map((step) => step.instruction)).toEqual([
      "Mix.",
      "Fry.",
    ]);
  });

  it("skips a lead-in line when choosing the title", () => {
    const { recipe } = parseRecipeText(
      "Here's the recipe:\nBanana Bread\nIngredients\n3 bananas\nMethod\n1. Mash.",
      null,
    );

    expect(recipe.title).toBe("Banana Bread");
    expect(recipe.description).toBeNull();
  });

  it("gives low confidence to text that isn't a recipe", () => {
    const { recipe, confidence } = parseRecipeText(
      "We went to the farmers market on Saturday and it was lovely.",
      null,
    );
    expect(recipe.ingredients).toHaveLength(0);
    expect(confidence).toBeLessThan(0.6);
  });

  describe("sections without the usual headings", () => {
    it("reads a list under a heading it doesn't know", () => {
      const { recipe } = parseRecipeText(RASPBERRY_COULIS, null);
      expect(recipe.title).toBe("Raspberry Coulie");
      expect(recipe.description).toBeNull();
      expect(
        recipe.ingredients.map((row) => [row.quantity, row.unit, row.name]),
      ).toEqual([
        ["6", "oz", "raspberries"],
        ["1/4", "cup", "water"],
        ["1/4", "cups", "sugar"],
      ]);
      expect(recipe.instructions.map((step) => step.instruction)).toEqual(
        COULIS_STEPS,
      );
    });

    it.each([
      ["no ingredient heading", RASPBERRY_COULIS.replace("Items\n", "")],
      [
        "no headings at all",
        RASPBERRY_COULIS.replace("Items\n", "").replace("Instructions \n", ""),
      ],
      [
        "unknown headings for both",
        RASPBERRY_COULIS.replace("Items", "Stuff").replace(
          "Instructions ",
          "The steps",
        ),
      ],
      [
        "a list that runs into the steps",
        RASPBERRY_COULIS.replace("Items", "Ingredients").replace(
          "Instructions \n",
          "",
        ),
      ],
      [
        "a colon after the heading",
        RASPBERRY_COULIS.replace("Items", "Items:"),
      ],
    ])("finds both lists with %s", (_label, text) => {
      expect(namesAndSteps(text)).toEqual({
        title: "Raspberry Coulie",
        description: null,
        ingredients: COULIS_INGREDIENTS,
        steps: COULIS_STEPS,
      });
    });

    it("keeps short unmarked steps apart but joins wrapped lines", () => {
      expect(
        namesAndSteps(
          "Coulis\nItems\n6oz raspberries\n1/4 cup water\nDirections\nBring to boil\nBlend\nStrain the seeds and\nrefrigerate",
        ),
      ).toEqual({
        title: "Coulis",
        description: null,
        ingredients: ["raspberries", "water"],
        steps: ["Bring to boil", "Blend", "Strain the seeds and refrigerate"],
      });
    });

    it("doesn't take page clutter after the ingredients for steps", () => {
      expect(
        namesAndSteps(
          "Soup\nIngredients\n1 cup stock\n2 potatoes\nNutrition Values\nper serving\nMore recipes like this\nLoaded Potato Soup\nEnjoy a head start with prepped ingredients Pork Tacos",
        ),
      ).toMatchObject({ ingredients: ["stock", "potatoes"], steps: [] });
    });

    it("finds ingredients listed after the method", () => {
      expect(
        namesAndSteps(
          "Coulis\nMethod\n- Bring to boil\n- Blend\nStuff\n- 6oz raspberries\n- 1/4 cup water",
        ),
      ).toMatchObject({
        ingredients: ["raspberries", "water"],
        steps: ["Bring to boil", "Blend"],
      });
    });

    it("reads numbered lists under unknown headings", () => {
      expect(
        namesAndSteps(
          "Pasta\nGet these\n1. 200g pasta\n2. 1 tbsp oil\nThen do this\n1. Boil the pasta.\n2. Toss with oil.",
        ),
      ).toEqual({
        title: "Pasta",
        description: null,
        ingredients: ["pasta", "oil"],
        steps: ["Boil the pasta.", "Toss with oil."],
      });
    });

    it("keeps servings and doesn't take the title for a heading", () => {
      const { recipe } = parseRecipeText(
        "Soup\nServes 4\nGet these\n- 2 carrots\n- 1 onion\nInstructions\n- Chop.\n- Simmer.",
        null,
      );
      expect(recipe.title).toBe("Soup");
      expect(recipe.servings).toBe(4);
      expect(recipe.ingredients.map((row) => row.name)).toEqual([
        "carrots",
        "onion",
      ]);
    });

    it("keeps ingredients that open with a cooking word under a real heading", () => {
      expect(
        namesAndSteps(
          "Salad\nIngredients\n- 2 cups lettuce\n- Brown sugar\n- Toast, to serve\nMethod\n- Toss.",
        ).ingredients,
      ).toEqual(["lettuce", "Brown sugar", "Toast"]);
    });
  });
});
