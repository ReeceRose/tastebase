# Changelog

Release notes for [Tastebase](https://github.com/ReeceRose/tastebase). This file is the
source of truth: `scripts/release.sh` writes each entry here, commits it, tags that
commit, and publishes the same text as the GitHub Release.

## v0.1.46 — 2026-12-26

Your sharing preference now covers journal entries and notes as well as recipes.

### What's Changed

#### Features

- **One sharing default for everything you add**: The Sharing setting now decides whether new journal entries and notes start shared with the house or visible only to you, just as it does for recipes. You can still change it on each one, and anything you've already added stays as it is.
- **Cook mode follows it too**: The entry you save after cooking starts with your sharing default. Entries for private recipes still start visible only to you.

#### Fixes

- If you chose to keep new recipes to yourself, new journal entries and notes no longer start out shared.

#### Improvements

- The Sharing section in Settings now explains that it applies to recipes, journal entries and notes.
- Updated dependencies, including Next.js, BetterAuth and the interface components.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.46
```

## v0.1.45 — 2026-12-26

Recipe PDFs can now be exported in metric or imperial, whichever suits the person cooking.

### What's Changed

#### Features

- **Choose units when exporting a recipe**: the "Export as PDF" window has a new Units option, so you can pick metric or imperial for each PDF without changing your account preferences. It works for both the printer and on-screen styles.

#### Improvements

- **Exports match what you're viewing**: if you've switched units on the recipe page, the export starts with the same choice. Otherwise it uses your preferred units.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.45
```

## v0.1.44 — 2026-12-24

Shopping, cooking and finding recipes all get easier in this release, especially on a phone.

### What's Changed

#### Features
- Tick off items as you shop, with a shopping page for each recipe and menu
- Open the new Browse menu on mobile to reach the rest of the app
- Find menus by name or dish from the search bar (⌘K)
- See dinner picks, your next menu and recent household activity on the home page
- Read a recipe's journal entries and notes in one "From the house" feed, where the recipe's owner can pin a note
- Rate and record how a dish turned out when you finish cook mode

#### Fixes
- Fixed broken previews for uploaded images
- Pages that fail to load now show an error instead of looking empty
- Tightened access checks on stored photos and videos, so private ones stay private

#### Improvements
- Reworked cook mode, recipe pages and library filters
- The recipe editor handles drafts better and warns you about conflicting edits
- Your database is backed up automatically before an update changes it, keeping the newest five copies
- Refreshed the setup, deployment and troubleshooting docs

### Docker

`docker pull ghcr.io/reecerose/tastebase:0.1.44`

## v0.1.43 — 2026-12-20

This release fixes photo imports in Docker.

### What's Changed

#### Fixes
- Importing a recipe from a photo no longer hangs when Tastebase runs in Docker. The text-reading step now works inside the container, so photo imports finish as they should.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.43
```

## v0.1.42 — 2026-12-14

Pasting a recipe as text, or importing one from a photo, now picks up more of what you paste.

### What's Changed

#### Features
- **Notes come along.** "Notes" and "Storage" sections in pasted or photographed recipes are saved as recipe notes instead of being dropped or mixed into the steps. Each section keeps its own name.
- **Video links are picked up.** The first YouTube or Vimeo link in pasted text fills the recipe's video link, and it's taken out of the text.

#### Fixes
- Temperatures written without a degree sign, like "350F" or "180 C", are now recognised. Amounts like "10 c water" still read as cups.
- Page clutter after the ingredients is no longer taken for steps.
- An ingredient that starts with a cooking word (such as "chopped") stays an ingredient when it's under an ingredients heading.
- The recipe title is no longer mistaken for a section heading, and servings are kept.

#### Improvements
- Sections with unusual headings like "Items" or "What to do" are recognised from the lines under them, including numbered lists.
- Ingredients listed after the method are found.
- Short steps stay separate, while lines that wrap onto the next line are joined back together.

### Docker

```
docker pull ghcr.io/reecerose/tastebase:0.1.42
```

## v0.1.41 — 2026-12-13

A small fix to how ingredient amounts convert to metric.

### What's Changed

#### Fixes

- When a recipe gives ounces beside a volume that matches it, like "8 cups stock (64 ounces)", Tastebase now treats them as fluid ounces. In metric that line shows as 2 L instead of being converted as a weight. Ounces that don't match the volume, like "1 cup butter (8 oz)", are still read as a weight (225 g).

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.41
```

## v0.1.40 — 2026-12-10

Pages now show a loading outline right away instead of a blank screen while they load.

### What's Changed

#### Improvements
- Opening a page now shows a placeholder version of it straight away, and your content fills in once it's ready.
- This covers the home page, the recipe library, recipe pages, cook mode, the recipe editor and new recipe page, recipe comparison, favourites, recently viewed, lists and tags.
- It also covers the journal timeline, year in review, monthly recaps and the photo wall.
- Menus and settings get placeholders too, along with each individual menu page.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.40
```

## v0.1.39 — 2026-12-06

You can now print a shopping list straight from any recipe page.

### What's Changed

#### Features
- **Shopping list for a single recipe**: a new button on a recipe's ingredient panel prints a shopping list for that recipe. It uses the servings and units you've chosen, and it includes the ingredients of any linked recipes, such as a sauce or dough made from another recipe.
- **Two print styles**: pick the standard layout or a simpler one, the same choice menus already offer.

#### Improvements
- Menu and recipe shopping lists now share one print dialog and one layout, so they look and behave the same.
- Combine and remove edits still apply only to a menu's shopping list. A recipe's list prints as it is.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.39
```

## v0.1.38 — 2026-12-06

Menu shopping lists now come with print options, so you can set up the printed list the way you like it.

### What's Changed

#### Features
- **Shopping list print options**: printing a menu's shopping list now opens its own dialog with a live preview. You can choose:
  - **Style**: Standard (bold names with the amounts lined up on the right) or Simple (plain text and checkboxes, like a typed list)
  - **Text size**: small, medium or large
  - **Columns**: one or two
  - **Dish under each item**: show or hide which dish each ingredient is for
  - **Paper size**: Letter or A4
- You can open the printed list straight from the menu's actions as well as from the shopping list.

#### Improvements
- The standard shopping list PDF has a new layout that fits more on each page and splits long lists more neatly across columns and pages.

### Docker

```
docker pull ghcr.io/reecerose/tastebase:0.1.38
```

## v0.1.37 — 2026-12-06

Shopping lists got better at spotting when two recipes call for the same ingredient.

### What's Changed

#### Improvements
- **Brand names no longer split items:** shopping lists now ignore about 80 common brands, such as King Arthur, Bob's Red Mill, Ghirardelli, Rao's, Diamond Crystal and Kerrygold. "King Arthur Unbleached All-Purpose Flour" and "all-purpose flour" now go on one line.
- **Herbs combine properly:** "snipped fresh chives", "whole fresh chives" and "chives" now count as the same thing. The same goes for basil, mint, parsley, thyme, dill and other common herbs.
- **"Unbleached" and "bleached" are ignored when matching flour.**

#### Fixes
- **Gram totals when the recipes show grams:** if every recipe on the list shows an ingredient in grams, as in "⅓ cup flour (40 g)", the total is now added up in grams, like "160 g", instead of being converted from cups.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.37
```

## v0.1.36 — 2026-12-06

Menu shopping lists handle ingredients that offer a choice, like "white or yellow onion", better in this release.

### What's Changed

#### Fixes
- An ingredient written as a choice of colour or kind, like "white or yellow onion" or "green or red bell pepper", now goes on the shopping list as the vegetable. Before, the list could show only the describing word, such as "white".

#### Improvements
- White, sweet and Spanish onions now combine with plain onions on shopping lists, the same way yellow and brown onions already did.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.36
```

## v0.1.35 — 2026-12-06

Menu shopping lists now include the ingredients of linked recipes and add up more of your lines correctly.

### What's Changed

#### Features
- **Linked recipes go on the shopping list.** If a dish's ingredient links to another recipe, like a sauce or a stock, the list shows that recipe's ingredients instead of the single linked line. Each one is scaled to the dish's servings and labelled with where it came from (for example "Arancini › Arrabbiata sauce"). Links can go up to three levels deep. Recipes you can't see, and links that loop back on themselves, stay as written.

#### Improvements
- "Juice of 1 lemon", "zest of half a lime" and similar lines now count as lemons, limes or oranges, so they add up with whole fruit on the list.
- Older imported lines that kept the unit in the name ("1 packed cups basil") now add up with the rest.
- Sizes left in a name ("8 to 10 ounce each chicken breasts", "28-oz can tomatoes") no longer stop the line from matching the same ingredient elsewhere.
- The printed shopping list PDF uses the same linked-recipe rules.

### Docker

```
docker pull ghcr.io/reecerose/tastebase:0.1.35
```

## v0.1.34 — 2026-12-06

Menus can now make a shopping list for the whole meal.

### What's Changed

#### Features

- **Menu shopping lists**: a new "Shopping list" button on a menu combines the ingredients from every dish into one list, scaled to each dish's servings and shown in your preferred units. Each line shows which dishes need it and how much each one uses.
- **Tidy the list yourself**: the menu's owner can merge two lines into one or remove items they already have. These changes are saved with the menu and still apply after a recipe is edited.
- **Printable shopping list**: download the list as a PDF to take to the store.

#### Improvements

- **Smarter ingredient matching**: lines like "dried oregano" and "ground oregano", "cilantro or parsley" and "boneless, skinless chicken thighs" now match the same item. "Packed light brown sugar" counts as brown sugar.
- **Long ingredient lists**: on large screens the ingredients panel scrolls by itself, so the units and servings controls stay in view.

#### Fixes

- **Recipe import**: lines like "1 packed cup basil" or "2 lightly packed cups spinach" now read the unit correctly and put "packed" in the notes.

### Docker

```
docker pull ghcr.io/reecerose/tastebase:0.1.34
```

## v0.1.33 — 2026-12-06

Printed menus fit their pages better in this release, and the Chrome extension now keeps embedded recipe videos when it captures a page.

### What's Changed

#### Features
- **A page for each course:** the menu print dialog has a new "A page for each course" switch. Each course prints on its own page under the menu's title and date, which suits place cards or a menu that changes with each course.

#### Fixes
- **Embedded videos in extension captures:** pages captured with the Chrome extension used to lose their YouTube and Vimeo players, so step videos were never offered. The extension now keeps those players, including ones a site wraps in its own player, and Tastebase can offer them as step videos the same way it does for imported pages.

#### Improvements
- **Fine dining cards fit the page:** when a menu has a lot of courses or dishes, the fine dining theme tightens its spacing so the card stays on one page on Letter or A4 paper.

### Docker

```
docker pull ghcr.io/reecerose/tastebase:0.1.33
```

## v0.1.32 — 2026-12-06

Recipes you import can now bring along the YouTube and Vimeo videos that sit beside their steps.

### What's Changed

#### Features
- **Embedded step videos on import**: when a recipe page has a YouTube or Vimeo player next to a step, the editor offers it next to the suggested photos and videos. This also works for players a site wraps in its own embed, as King Arthur does.
- **Videos on steps and in cook mode**: an embed you add plays on its step and in cook mode. Embeds not tied to a step go in the recipe's Video panel.

#### Improvements
- **Removed videos are caught**: Tastebase checks that a video still plays before offering it, then checks again at most once a week when someone opens the recipe. If a video has been taken down, it's hidden from the recipe and cook mode and flagged in the editor. A network problem never marks a video as removed.
- **No extra storage**: embeds play from YouTube or Vimeo, so nothing is downloaded to your uploads folder.

### Docker

```
docker pull ghcr.io/reecerose/tastebase:0.1.32
```

This release includes a database migration, which runs on its own when the container starts.

## v0.1.31 — 2026-12-06

This is a maintenance release: every dependency is updated to its latest version.

### What's Changed

#### Improvements
- Updated all of Tastebase's dependencies to their latest versions. This brings in upstream bug fixes, security patches and performance improvements.
- Nothing has changed in how the app works, and no database migration is needed. Pull the new image and restart.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.31
```

## v0.1.30 — 2026-12-04

A small menu planning update: when you link a task to a recipe's steps, you can now see which steps other tasks already cover.

### What's Changed

#### Features
- In the menu task dialog, steps that another task for the same dish already covers now show as ticked and greyed out, labelled with that task's name (for example, In "Make the gravy base"). That makes it easy to spot gaps and avoid planning the same step twice.

#### Fixes
- Lists that scroll inside the menu task dialog and the "Update from source" dialog now keep their contents in place while you scroll.

### Docker

```
docker pull ghcr.io/reecerose/tastebase:0.1.30
```

## v0.1.29 — 2026-12-04

A small polish release for menu planning.

### What's Changed

#### Improvements

- When you add a prep task to a menu, dishes whose steps are already covered by tasks are now greyed out in the picker, so you can see which dishes still need planning.

### Docker

```
docker pull ghcr.io/reecerose/tastebase:0.1.29
```

## v0.1.28 — 2026-11-30

A small fix release that makes the menu and recipe dialogs behave properly.

### What's Changed

#### Fixes
- Dropdown menus, select lists and tooltips now open on top of dialogs instead of hiding behind them.
- Long content no longer spills out of the dialogs for linking a recipe and for adding dishes and prep tasks to a menu.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.28
```

## v0.1.27 — 2026-11-30

The recipe picker now shows more about each recipe, and menu prep tasks tell you why a dish has no steps to pick.

### What's Changed

#### Features
- **Recipe details in the picker**: when you link a recipe, each search result now shows its photo or colour, source, cuisine, total time and short description, plus the avatar of whoever added it. Your private recipes are marked "Only you".

#### Improvements
- **Clearer menu prep tasks**: the dish list shows how many steps each dish has, or "no recipe" if it isn't linked to one. The dish field is marked optional, with a short line on how to link a task to recipe steps.
- **No more empty step lists**: if a dish has no steps to tick, the task dialog says why. The dish may not be linked to a recipe, the recipe may have been deleted or not shared with you, or it may have no steps yet.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.27
```

## v0.1.26 — 2026-11-29

A small tweak to global search, so you can see where a recipe came from at a glance.

### What's Changed

#### Improvements
- Search results now show where each recipe came from (the site or source name) instead of who added it. The source sits next to the cuisine, total time and the "Only you" label.

### Docker

```
docker pull ghcr.io/reecerose/tastebase:0.1.26
```

## v0.1.25 — 2026-11-29

A small release that makes it easier to tell whose recipe is whose when searching.

### What's Changed

#### Improvements
- Quick search results now show who added each recipe, next to the cuisine and cooking time. Your own recipes show as "You", so in a shared kitchen you can tell your version of a dish from someone else's.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.25
```

## v0.1.24 — 2026-11-29

Plan a holiday meal from first prep task to printed menu card with the new Menus page.

### What's Changed

#### Features

- **Menus:** Plan a dated meal such as Christmas or Thanksgiving at `/menus`. Arrange dishes into courses, each with its own serving time. A dish can be one of your recipes or just a name, and it keeps its title if the recipe is later deleted.
- **Prep timeline:** Write your own prep tasks and set how many days before the event each one happens. A task can point to specific steps in a dish's recipe, and the menu tells you if those steps have changed since you linked them.
- **Printable menu cards:** Print a menu card for the table in one of two styles, Market or Fine dining (set in Cormorant Garamond).
- **Prep sheet:** Print your prep timeline as a checklist to use in the kitchen.
- **Sharing:** Share a menu so everyone on your instance can see it. Only the person who made it can change it.

#### Improvements

- Menus now has its own link in the navigation.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.24
```

## v0.1.23 — 2026-11-24

Recipe imports now keep more of what the original page offers: tips, full timings and video links.

### What's Changed

#### Features
- **Cooking tips come along on import.** Tips from the source page go into the notes of the step they belong to. Tips that don't match a step, or are too long for step notes, go in the recipe's notes.
- **Total time for recipes with resting or rising.** When a recipe's total time is longer than prep and cook time added together, Tastebase now saves it. It shows on the recipe page, in printed PDFs and when comparing recipes, and it counts in search filters.
- **Video links from YouTube and Vimeo.** If an imported recipe points to a YouTube or Vimeo video, its video link is filled in for you.
- **Total time in the editor.** You can see and change a recipe's total time alongside prep and cook time.

#### Fixes
- Total time from an imported page is no longer used as a recipe's cook time.

#### Improvements
- "Update from source" now picks up changes to total time.
- All dependencies are updated to their latest versions.

### Docker

```
docker pull ghcr.io/reecerose/tastebase:0.1.23
```

## v0.1.22 — 2026-11-23

Recipes can now be compared side by side, show nutrition, and pull in changes from the page they were imported from.

### What's Changed

#### Features
- **Compare recipes**: pick two recipes and see them side by side, with ingredients lined up row by row, the methods in columns, a quick summary table, photos and nutrition. A servings control scales both recipes.
- **Nutrition**: imports now read per-serving nutrition (calories, fat, protein and more) when the source page publishes it. It appears in a panel on the recipe page, and you can add or edit it in the editor.
- **Update from source**: re-check an imported recipe against its original page and see what changed in the ingredients and steps before you accept anything. Step photos and videos stay with their steps, and nothing is saved until you save the editor.

#### Improvements
- The recipe actions menu now has links to compare a recipe and to update it from its source.
- The README and the website now cover the cooking journal and recipe videos.

### Docker

```
docker pull ghcr.io/reecerose/tastebase:0.1.22
```

## v0.1.21 — 2026-11-22

Video uploads and imports now handle much larger files without straining the server.

### What's Changed

#### Features
- Recipe videos can now be up to 500 MB, for both uploads from the editor and videos imported from recipe pages.

#### Fixes
- Large video uploads no longer get cut off partway through. They now go straight to the server instead of passing through the request proxy, which used to truncate big files.

#### Improvements
- Uploaded and imported videos are written to disk as they arrive rather than held in memory, so big files don't spike the container's memory use.
- Every video is still checked to confirm it's a real MP4 or WebM file before it's saved.
- The deployment guide has updated notes on video size limits.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.21
```

## v0.1.20 — 2026-11-17

This release adds a cooking journal so your household can track what you've made, and brings recipe videos into Tastebase.

### What's Changed

#### Features
- **Cooking journal**: The new Journal page records each thing you cook, with the recipe, photos, date and a rating. You can also write notes with or without a recipe. Entries are shared with everyone unless you mark them "only me".
- **Look-back recaps**: See what you cooked on this day in past years, a review of each year and month, a cooking calendar and heatmap, your most-cooked recipes, and a wall of all your journal photos.
- **Cook log on recipes**: Each recipe page now shows when it was made and by whom.
- **Recipe videos**: Imported recipes now suggest videos from the source page, and you can upload your own MP4 or WebM files (up to 50 MB). Tag a video to a step and it plays muted on that step and in cook mode. Untagged videos appear in the recipe's Video panel.

#### Improvements
- Cook dates and recaps follow your own time zone.
- Cleaning up unused files and deleting an account now also cover journal photos and recipe videos.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.20
```

## v0.1.19 — 2026-11-15

Search results now behave like normal links, so you can open recipes in new tabs straight from search.

### What's Changed

#### Features
- In the search window, recipe results, quick actions and the "See all in Recipes" link are now real links. Cmd/Ctrl-click or middle-click opens them in a new tab and leaves search open. Right-click lets you copy the link.

#### Improvements
- Running the test suite prints less log noise.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.19
```

## v0.1.18 — 2026-11-08

Recipes now have a dedicated place for extra notes.

### What's Changed

#### Features

- Add a notes field to any recipe from the editor, for anything that doesn't belong in the ingredients or steps.
- Notes appear in their own panel on the recipe page.
- Notes are included in both the device and printer PDF exports.
- Global search now looks through recipe notes, so you can find a recipe by something you wrote there.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.18
```

## v0.1.17 — 2026-11-08

A single photo can now illustrate more than one step of a recipe.

### What's Changed

#### Features

- Link a photo to several steps in the recipe editor, for when one shot covers more than one part of the method.
- The photo appears on each step it's linked to, and in exported PDFs.
- Photo labels now show every linked step, such as "Steps 1–4, 7".

#### Improvements

- Existing step photos keep their links when you upgrade. The database update runs automatically.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.17
```

## v0.1.16 — 2026-11-08

This release adds keyboard shortcuts you can set up to suit the way you work.

### What's Changed

#### Features

- **Keyboard shortcuts:** turn them on in Settings to move around Tastebase without the mouse. They're off by default.
- **Shortcuts that work anywhere:** search (`/`), add a recipe (`N`), go home (`H`) and go to recipes (`R`).
- **Shortcuts on a recipe page:** edit (`E`), start cooking (`C`), favourite (`F`) and export as PDF (`Ctrl/⌘ P`).
- **Make them your own:** press a new key to change any shortcut, remove the ones you don't want, or reset them all to the defaults. Tastebase warns you if a key is already taken or belongs to your browser.

### Docker

```
docker pull ghcr.io/reecerose/tastebase:0.1.16
```

## v0.1.15 — 2026-11-08

Ingredients can now point to other recipes, so a sauce, dough or spice mix stays connected to the dishes that use it.

### What's Changed

#### Features

- **Linked ingredients:** Link any ingredient to another recipe from the recipe editor. Search finds your own recipes and anything shared on your instance.
- **Clickable ingredients:** Linked ingredients appear as links on the recipe page. In cook mode they open in a new tab, so you keep your place.
- **"Used in" panel:** A recipe now lists the other recipes that call for it.
- **Linked recipes in PDFs:** The PDF export has a new "Include linked recipes" switch, on by default, that adds those recipes to the same PDF. It follows direct links only and leaves out any recipe the reader can't access.

### Docker

```
docker pull ghcr.io/reecerose/tastebase:0.1.15
```

## v0.1.14 — 2026-11-08

Recipes can now leave Tastebase as PDFs, formatted for paper or for reading on a screen.

### What's Changed

#### Features
- **Export a recipe as a PDF** from the recipe's actions menu, with a live preview before you download.
- **Printer style:** plain text on letter paper that's easy on the ink, with optional photos in black and white or colour.
- **Screen style:** full colour with photos, sized for a phone, tablet or laptop.

#### Fixes
- Importing from sites that store publisher data in their recipe keywords, such as `locale: US` or `sponsored: false`, no longer fills your recipe with junk tags.

### Docker

```
docker pull ghcr.io/reecerose/tastebase:0.1.14
```

## v0.1.13 — 2026-11-08

A small polish release for tagging photos in the recipe editor.

### What's Changed

#### Improvements

- The photo tag picker in the recipe editor now shows a step's full text in a tooltip, so you can tell similar or long steps apart when matching a photo to a step.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.13
```

## v0.1.12 — 2026-11-08

Saving recipes with photos is now quicker and more reliable.

### What's Changed

#### Fixes
- When you save a new recipe, its photos are now attached in one step, so they either all attach or none do. You can no longer end up with only some of a recipe's photos saved. If attaching fails, the recipe still saves and you'll see a warning.

#### Improvements
- New recipes with several photos save faster, because the photos are sent in one request instead of one at a time.
- After you save changes to a recipe, Tastebase goes straight to the recipe page without an extra reload.
- Creating a recipe no longer refreshes every page in the app.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.12
```

## v0.1.11 — 2026-11-08

A small maintenance release with no changes to how Tastebase works for you.

### What's Changed

#### Fixes
- Fixed a type error in the photo upload code. Uploads, resizing and saved formats work exactly as before.

#### Improvements
- Stricter checks before code is committed: every commit now type-checks the whole project, not only the changed files, so this kind of error is caught earlier.
- Tests now run before every push.
- Removed a development dependency that's no longer needed.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.11
```

## v0.1.10 — 2026-11-08

Adding several photos from an imported recipe is now faster, and each photo in the full-size viewer shows its label.

### What's Changed

#### Features
- The full-size photo viewer now labels each photo with what it's tagged to, such as the finished dish, a step or an ingredient. When a recipe has more than one photo, the label sits next to the photo count.

#### Improvements
- When you add suggested photos from an imported recipe, Tastebase now downloads them several at a time instead of one by one, so adding a batch of photos takes much less time.
- Each photo is now processed into all its sizes at once, which makes saving it faster.
- Imported photos that are already web-ready are stored as they are, without being compressed a second time.

#### Fixes
- PNG and WebP uploads are now saved in their own format. Before, the stored file could be in a different format from the one its name and file type said.
- If an upload fails partway through, its resized copies are now deleted along with the original.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.10
```

## v0.1.9 — 2026-11-08

You can now tag each photo with what it shows: a step, an ingredient or the finished dish.

### What's Changed

#### Features
- **Photo tags:** in the recipe editor, mark a photo as showing a method step, an ingredient or the finished dish. Tag photos one at a time, or accept the suggested tags.
- **Step photos in recipes:** a photo tagged to a step appears next to that step on the recipe page and in cook mode.
- **Photo lightbox:** click a photo in the recipe's photo strip to see it full size.
- **Step photos on import:** if a site's recipe data includes photos for its steps, imported recipes now keep them with the right steps.

#### Improvements
- Updated the GitHub Actions used in CI.

Your database is updated with the new photo tag fields automatically. Existing photos keep their place and start out untagged.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.9
```

## v0.1.8 — 2026-11-07

A small release that lets you choose the order of a recipe's photos.

### What's Changed

#### Features
- **Reorder recipe photos**: In the recipe editor, you can now drag photos into the order you want. This sets which photo leads the recipe and the order the rest appear in.

#### Improvements
- Photo tiles in the editor have been rebuilt, making photos easier to manage while you edit a recipe.
- Photo order is now saved with the rest of the recipe when you save.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.8
```

## v0.1.7 — 2026-11-07

Recipes, people and tags now get more produce colours, and the recipe editor and sidebar keep up as you work.

### What's Changed

#### Features
- **More swatch colours**: there are new produce colours for recipes, members and tags, so fewer things end up sharing a colour.
- **Editor section tracking**: as you scroll through the recipe editor, the section nav shows which part you're in.
- **Live sidebar counts**: the recipe and list counts in the navigation change as soon as you add or remove something. You no longer need to reload the page.

#### Improvements
- Small layout fixes to the recipe photo strip.
- The design system docs now cover the new swatches.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.7
```

## v0.1.6 — 2026-11-07

Recipes can now have a video link, and pages show loading placeholders that match their final layout.

### What's Changed

#### Features
- **Recipe videos**: add an optional video link when you create or edit a recipe. YouTube and Vimeo links play right on the recipe page, and a YouTube link that includes a start time opens at that point. Links to other sites show up as a "Watch on …" link.

#### Fixes
- Loading placeholders now match the pages they stand in for: home, recipe library, recipe details, cook mode, the recipe form, settings and sign-in.
- The sidebar's recipe counts and quick picks no longer pop in after the page has loaded.

#### Improvements
- **Add a recipe** shows a loading screen that matches the start page. When you open it from a shared link or the browser extension, it says which site it's reading the recipe from.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.6
```

The update adds a database migration (the new video link column), which runs on start-up.

## v0.1.5 — 2026-11-07

This release swaps AI-assisted import for a faster, more reliable built-in parser, and makes setup simpler.

### What's Changed

#### Features
- Recipe import now reads microdata on sites that don't publish JSON-LD. If neither is there, it falls back to the page text, but only when the page looks like a recipe.
- Imported recipes show warnings for ingredient rows that may need a second look.

#### Fixes
- Fixed errors in recipe search queries.
- Ingredient lines that used to import badly now parse correctly. This covers mixed amounts, second measures like `flour (125 g)`, adjustments like "plus 2 tbsp", and notes.

#### Improvements
- The ingredient parser has been rebuilt and checked against about 1,900 real lines from around 30 recipe sites. Imported amounts now scale properly.
- Instructions are cleaned up better when they're imported.
- AI providers and AI recipe cleanup are gone. Any saved AI provider settings are removed when the database updates.
- Setup is simpler: the encryption key and AI environment variables are no longer needed. You can remove them from `.env` and `docker-compose.yml`.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.5
```

## v0.1.4 — 2026-11-07

Recipe library filtering by list, photos on list tiles, and tidier tags on imported recipes.

### What's Changed

#### Features
- Filter the recipe library by one of your lists, alongside the existing filters. The choice is saved in the URL, so filtered views can be bookmarked.
- List and favourites tiles now show a photo from one of their recipes. Tiles with no photos keep the existing look, with recipe titles and the colour motif.

#### Fixes
- Corrected the spacing around the logo in the sidebar.

#### Improvements
- Imported recipes get cleaner tags: keywords that only repeat an ingredient are dropped, while the site's own categories are kept. AI-assisted imports follow the same approach.
- The difficulty filter is now a compact dropdown instead of a row of chips.
- Updated dependencies, including Next.js, React, BetterAuth and the AI SDK.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.4
```

## v0.1.3 — 2026-11-07

A smoother recipe workflow, with sharing defaults, cleaner imports and more practical ingredient amounts.

### What's Changed

#### Features
- **Default recipe visibility:** Choose in Settings whether your new recipes start as public or private.
- **Structured recipe data:** Recipe pages now include JSON-LD, so tools that understand the format can read them.
- **Photo navigation:** Use the arrow keys to move between photos in the photo modal.

#### Fixes
- **Recipe import:** Ingredient lines are now parsed more reliably when importing recipes.

#### Improvements
- **Metric conversions:** Solid ingredients can now convert to grams using ingredient densities.
- **Faster builds:** CI and Docker builds have been reworked to run faster.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.3
```

## v0.1.2 — 2026-11-07

This release lets you close sign-ups, adds support for reaching Tastebase from more than one address, and makes recipe saves and unit conversions more reliable.

### What's Changed

#### Features
- Set `ALLOW_SIGN_UPS=false` to stop new accounts once everyone has joined. The first account always works.
- The Chrome extension can store a backup address, such as a LAN IP at home and Tailscale when you're away. The popup uses whichever one answers.
- New Tastebase website with a Docker setup guide: https://tastebase.reecerose.com

#### Fixes
- Recipe saves are more dependable, so a failure partway through is less likely to leave a recipe half-updated.
- Unit conversions and ingredient scaling are more accurate.
- Fixed "Invalid origin" sign-in errors on additional addresses. List them in `BETTER_AUTH_TRUSTED_ORIGINS`.
- Editing a recipe's title can no longer create a broken recipe link, and existing invalid links are repaired automatically when you update.

#### Improvements
- New bite logo, app icons and social preview image, plus refreshed copy.
- Added `.env.docker.example`, with every Docker setting explained.
- Expanded the deployment and troubleshooting docs, including Unraid and multi-address setups.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.2
```

## v0.1.1 — 2026-10-19

This release lets you find recipes by where they came from and makes the browser extension feel quicker.

### What's Changed

#### Features
- **Filter by source:** the recipe library has a new "Source" filter that lists every website and cookbook your recipes came from. Websites are grouped by domain, so `www.example.com` and `example.com` appear as one source.
- **Search by source:** the library search box now matches a recipe's source as well as its name, ingredients and notes.

#### Improvements
- The browser extension popup shows the recipe as soon as it reads the page, without waiting for your Tastebase server to reply. Whether you're signed in, and whether you've already saved the recipe, appear once the server answers.
- While the extension gathers photos, Tastebase now shows how many it has collected, so the import screen no longer looks stuck.
- The extension waits longer (15 seconds, up from 10) before giving up on a page with lots of photos.

#### Fixes
- When the server replied slowly, the extension popup could reset itself after you clicked save. It now stays put.
- The v0.1.0 release notes have been rewritten to be clearer.

### Docker

```bash
docker pull ghcr.io/reecerose/tastebase:0.1.1
```

## v0.1.0 — 2026-10-17

The first release of Tastebase: a self-hosted recipe collection that your household runs together in Docker.

### What's Changed

#### Features

- **A new look on every screen.** The "Market Crate" design gives each recipe and person a colour swatch. There's a sidebar with household avatars, a mobile tab bar and Cmd+K search.
- **Home page.** Shows a featured recipe, what's new in the house, recently opened recipes, household activity and recipes you haven't made in a while.
- **Recipe library.** Search, filter by cook, time, difficulty, cuisine, tag and visibility, sort, and switch between tiles and a list.
- **Recipe pages and cook mode.** Ingredients you can tick off, scaling and unit conversion, house notes, and a cook mode with step timers that keeps your screen awake.
- **Import without AI.** Paste a link, text or a photo. Tastebase reads recipe data from the page, parses text and runs local OCR, and uses AI only as an optional fallback.
- **Save to Tastebase Chrome extension.** Saves the recipe you're looking at, photos included, even from sites that block link import or need you to sign in.
- **Lists.** Private lists of recipes that only you can see.
- **Installable app.** Add Tastebase to your phone's home screen.

#### Fixes

- Other people's private notes and private recipes could appear on recipe pages and in search
- Favourites, recently viewed, drafts and photo uploads on the edit page didn't work
- Recipe links changed on every save, and cleared fields weren't saved
- Deleting an account did nothing
- Fixed the password reset flow

#### Improvements

- Saved AI keys are no longer sent to the browser. Link import refuses private and local network addresses.
- Database migrations run automatically when the container starts
- Removed AI chat and image generation to keep the app focused

### Docker

```
docker pull ghcr.io/reecerose/tastebase:0.1.0
```
