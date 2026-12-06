import { describe, expect, it } from "vitest";
import { ingredientKeys } from "@/lib/utils/ingredient-matching";

function looseMatch(a: string, b: string): boolean {
  return ingredientKeys(a).loose === ingredientKeys(b).loose;
}

describe("ingredientKeys", () => {
  it("matches the same ingredient written differently", () => {
    expect(looseMatch("unsalted butter", "butter")).toBe(true);
    expect(looseMatch("large eggs", "egg")).toBe(true);
    expect(looseMatch("all-purpose flour", "plain flour")).toBe(true);
    expect(looseMatch("all-purpose flour", "flour")).toBe(true);
    expect(looseMatch("granulated sugar", "white sugar")).toBe(true);
    expect(looseMatch("light brown sugar", "dark brown sugar")).toBe(true);
    expect(looseMatch("kosher salt", "fine sea salt")).toBe(true);
    expect(looseMatch("green onions", "scallion")).toBe(true);
    expect(looseMatch("pure vanilla extract", "vanilla")).toBe(true);
    expect(looseMatch("garlic cloves", "garlic")).toBe(true);
    expect(looseMatch("tomatoes", "tomato")).toBe(true);
    expect(looseMatch("Fresh cilantro or parsley", "cilantro")).toBe(true);
    expect(looseMatch("extra virgin olive oil", "olive oil")).toBe(true);
    expect(
      looseMatch("packed light or dark brown sugar (150g)", "dark brown sugar"),
    ).toBe(true);
    expect(
      looseMatch(
        "semi-sweet chocolate chips or chocolate chunks (225g)",
        "semisweet chocolate",
      ),
    ).toBe(true);
  });

  it("matches what the compare page used to split", () => {
    expect(
      looseMatch("neutral oil such as vegetable or canola", "neutral oil"),
    ).toBe(true);
    expect(looseMatch("vegetable oil", "canola oil")).toBe(true);
    expect(looseMatch("dried oregano", "oregano")).toBe(true);
    expect(looseMatch("ground cumin", "cumin")).toBe(true);
    expect(looseMatch("Morton’s Kosher salt", "salt")).toBe(true);
    expect(looseMatch("Diamond Crystal kosher salt", "kosher salt")).toBe(true);
    expect(looseMatch("vegetable oil, for frying", "neutral oil")).toBe(true);
  });

  it.each([
    ["freshly ground black pepper", "black pepper"],
    ["pepper", "black pepper"],
    ["freshly ground pepper", "black pepper"],
    ["salt, to taste", "salt"],
    ["Salt to taste", "salt"],
    ["Maldon sea salt", "flaky sea salt"],
    ["crushed red pepper", "red pepper flakes"],
    ["chilli flakes", "red pepper flakes"],
    ["ground cinnamon", "cinnamon"],
    ["ground nutmeg", "nutmeg"],
    ["smoked paprika", "ground smoked paprika"],
    ["cayenne pepper", "cayenne"],
    ["dried thyme", "thyme"],
    ["fresh thyme sprigs", "thyme"],
    ["sprigs of rosemary", "rosemary"],
    ["fresh basil leaves", "basil"],
    ["flat-leaf parsley", "parsley"],
    ["Italian parsley, chopped", "fresh parsley"],
    ["fresh coriander leaves", "cilantro"],
    ["grated Parmesan cheese", "parmesan"],
    ["Parmigiano-Reggiano", "parmesan"],
    ["shredded sharp cheddar cheese", "sharp cheddar"],
    ["fresh mozzarella", "mozzarella cheese"],
    ["Gruyère", "gruyere cheese"],
    ["canola oil", "vegetable oil"],
    ["sunflower oil", "neutral oil"],
    ["nonstick cooking spray", "cooking spray"],
    ["toasted sesame oil", "sesame oil"],
    ["self-raising flour", "self-rising flour"],
    ["strong white flour", "bread flour"],
    ["wholemeal flour", "whole wheat flour"],
    ["caster sugar", "sugar"],
    ["cane sugar", "granulated sugar"],
    ["demerara sugar", "turbinado sugar"],
    ["icing sugar", "confectioners' sugar"],
    ["corn starch", "cornstarch"],
    ["cornflour", "cornstarch"],
    ["bicarbonate of soda", "baking soda"],
    ["double cream", "heavy cream"],
    ["heavy whipping cream", "heavy cream"],
    ["half and half", "half-and-half"],
    ["whole milk", "milk"],
    ["plain Greek yoghurt", "Greek yogurt"],
    ["mayo", "mayonnaise"],
    ["yellow onion", "onion"],
    ["brown onions, diced", "onion"],
    ["spring onions", "green onions"],
    ["aubergine", "eggplant"],
    ["courgettes", "zucchini"],
    ["rocket", "arugula"],
    ["king prawns", "shrimp"],
    ["large shrimp, peeled and deveined", "shrimp"],
    ["garbanzo beans", "chickpeas"],
    ["red capsicum", "red bell pepper"],
    ["beef mince", "ground beef"],
    ["minced pork", "ground pork"],
    ["lean ground beef", "ground beef"],
    ["chicken stock", "chicken broth"],
    ["low-sodium chicken broth", "chicken stock"],
    ["vegetable stock", "veggie broth"],
    ["soya sauce", "soy sauce"],
    ["Worcestershire", "worcestershire sauce"],
    ["Dijon", "dijon mustard"],
    ["panko breadcrumbs", "panko"],
    ["bread crumbs", "breadcrumbs"],
    ["old-fashioned oats", "rolled oats"],
    ["unsweetened cocoa", "cocoa powder"],
    ["Dutch-process cocoa powder", "cocoa"],
    ["juice of 1 lemon", "lemon juice"],
    ["freshly squeezed lime juice", "lime juice"],
    ["zest of 1 orange", "orange zest"],
    ["jalapeño", "jalapenos"],
    ["jalapeño pepper", "jalapeno"],
    ["boneless skinless chicken breast halves", "chicken breasts"],
    ["pitted kalamata olives", "kalamata olives"],
    ["walnut halves, toasted", "walnuts"],
    ["cold water", "water"],
    ["boiling water", "water"],
    ["ripe bananas", "banana"],
    ["cloves of garlic", "garlic"],
    ["minced garlic", "garlic"],
    ["butter, plus more for greasing", "butter"],
    ["flour, divided", "flour"],
    ["eggs, at room temperature", "eggs"],
    ["semisweet chocolate chips", "semi-sweet chocolate"],
  ])("matches %s with %s", (a, b) => {
    expect(looseMatch(a, b)).toBe(true);
  });

  it.each([
    ["fresh ginger", "ground ginger"],
    ["garlic powder", "garlic"],
    ["onion powder", "onion"],
    ["cream cheese", "heavy cream"],
    ["cream cheese", "cheese"],
    ["sour cream", "heavy cream"],
    ["red onion", "onion"],
    ["sweet potatoes", "potatoes"],
    ["coconut milk", "milk"],
    ["buttermilk", "milk"],
    ["chicken broth", "beef broth"],
    ["sesame oil", "olive oil"],
    ["sesame seeds", "sesame oil"],
    ["crushed red pepper", "red bell pepper"],
    ["red pepper flakes", "black pepper"],
    ["lemon juice", "lemon zest"],
    ["lemons", "lemon juice"],
    ["whole wheat flour", "flour"],
    ["self-rising flour", "flour"],
    ["bread flour", "flour"],
    ["cake flour", "flour"],
    ["smoked paprika", "paprika"],
    ["cayenne", "black pepper"],
    ["hot sauce", "sauce"],
    ["vanilla bean paste", "vanilla extract"],
    ["ground coriander", "cilantro"],
    ["dijon mustard", "yellow mustard"],
    ["chicken thighs", "chicken breasts"],
    ["ground turkey", "ground beef"],
    ["greek yogurt", "yogurt"],
    ["brown rice", "white rice"],
    ["almond milk", "milk"],
    ["unsalted butter", "peanut butter"],
    ["egg whites", "egg yolks"],
    ["dark chocolate", "milk chocolate"],
    ["turbinado sugar", "sugar"],
    ["sweetened condensed milk", "evaporated milk"],
    ["tomato paste", "tomatoes"],
    ["chipotle adobo paste", "chipotles in adobo"],
  ])("keeps %s apart from %s", (a, b) => {
    expect(looseMatch(a, b)).toBe(false);
  });

  it.each([
    ["boneless, skinless chicken thighs (about 2 pounds)", "Chicken thighs"],
    [
      "russet or Yukon Gold potatoes, peeled and cut into quarters",
      "Russet potatoes",
    ],
    ["packed cups fresh basil leaves", "Basil"],
    ["coarse salt and pepper", "Salt"],
    ["Small handful picked rosemary leaves, finely chopped", "Rosemary"],
    ["Small handful fresh parsley leaves, minced", "Parsley"],
    ["good espresso or very strong coffee", "Espresso"],
    ["whole black peppercorns", "Black peppercorns"],
    ["Crusty bread or egg noodles (optional), for serving", "Crusty bread"],
    ["large shrimp, peeled and deveined", "Shrimp"],
    ["celery stalks, sliced", "Celery"],
    ["light or dark brown sugar", "Brown sugar"],
    ["8 to 10 ounce each boneless skinless chicken breasts", "Chicken breasts"],
    ["2 to 3 lb pork shoulder", "Pork shoulder"],
    ["14-ounce can coconut milk", "Coconut milk"],
    ["snipped fresh chives", "Chives"],
    ["Whole fresh chives", "Chives"],
    ["King Arthur Unbleached All-Purpose Flour", "Flour"],
    ["Bob's Red Mill rolled oats", "Rolled oats"],
    ["Ghirardelli semi-sweet chocolate chips", "Chocolate"],
    ["Rao’s marinara sauce", "Marinara sauce"],
    ["Diamond Crystal kosher salt", "Salt"],
    ["½ medium white or yellow onion (about ¾ cup)", "Onion"],
    ["red or white onion", "Red onion"],
    ["onion or shallot", "Onion"],
    ["shallot or onion", "Shallot"],
    ["green or red bell pepper", "Green bell pepper"],
  ])("labels %s as %s", (name, label) => {
    expect(ingredientKeys(name).label).toBe(label);
  });

  it("drops what follows with, such as and like from the label", () => {
    expect(
      ingredientKeys("chipotles in adobo with 1 tablespoon of the sauce").label,
    ).toBe("Chipotles in adobo");
    expect(ingredientKeys("neutral oil such as vegetable").label).toBe(
      "Neutral oil",
    );
  });

  it("keeps different ingredients apart", () => {
    expect(looseMatch("peanut butter", "butter")).toBe(false);
    expect(looseMatch("egg yolks", "eggs")).toBe(false);
    expect(looseMatch("brown sugar", "sugar")).toBe(false);
    expect(looseMatch("bread flour", "all-purpose flour")).toBe(false);
    expect(looseMatch("baking powder", "baking soda")).toBe(false);
    expect(looseMatch("powdered sugar", "sugar")).toBe(false);
    expect(looseMatch("flaky sea salt", "kosher salt")).toBe(false);
    expect(looseMatch("dried cranberries", "cranberries")).toBe(false);
    expect(looseMatch("ground beef", "beef")).toBe(false);
    expect(looseMatch("olive oil", "vegetable oil")).toBe(false);
  });

  it("ignores notes, brackets and amounts in the name", () => {
    expect(ingredientKeys("flour (125 g), sifted").loose).toBe("flour");
    expect(ingredientKeys("28-oz can whole peeled tomatoes").strict).toBe(
      "can whole peeled tomato",
    );
  });

  it("keeps descriptors in the strict key", () => {
    expect(ingredientKeys("dark soy sauce").strict).not.toBe(
      ingredientKeys("light soy sauce").strict,
    );
  });

  it("labels the row with the shared name", () => {
    expect(ingredientKeys("unsalted butter, softened").label).toBe("Butter");
    expect(ingredientKeys("large eggs").label).toBe("Eggs");
    expect(ingredientKeys("fresh").label).toBe("Fresh");
  });
});
