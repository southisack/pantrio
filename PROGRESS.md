# PROGRESS.md — Pantrio

Describes what exists right now. Rewritten 2026-12-10 from the code and git history; the earlier text described the March build and had drifted. For how each part came to be, see `factory/features/` and `context/PRODUCT-MAP.md`.

## Current Status

**The app:** at `/`.
**Last meaningful change:** 2026-12-12, cooking steps (feature 010), live with the rewritten recipe descriptions and two new photos.
**Recipes:** 48 in `data/recipes.json`, validated by `npm run validate:recipes`.

## What is built

- **Landing menu and carousel** (`/`): ingredient menu (proteins, starches, sides) beside a carousel of ten featured recipes; an order card lists the picks.
- **Results**: a list of recipes that match any pick, in file order, beside a recipe panel, with cascade transitions; a modal sheet on a phone. Picks persist in `?ingredients=`.
- **Matching**: the home page uses `recipeMatchesPick`, with "sides" as a category. `matchRecipes` (scoring) is used only by the MCP search, with no minimum score.
- **Recipe detail**: time, difficulty, servings, summary (panel only), ingredients, steps, photo.
- **Cooking** (feature 010): "Start cooking" under a recipe opens a Prep checklist grouped by step, then one page per step with what it uses and how much, then Done. The page, the ticks and the step live in the address, so a reload keeps the place. What each step uses is in `data/step-needs.json`, for 39 of the 48 recipes; the rest cook unmapped, with the whole list at every step.
- **Recipe photos**: generated locally in a cobalt studio style, 5:3, saved to `public/icons/<id>.jpg`.
- **Cookbook data and validation**: `data/recipes.json`, `data/step-needs.json`, `src/lib/validateRecipes.ts`, `src/lib/validateStepNeeds.ts`, `scripts/validate-recipes.mjs` (`npm run validate:recipes` checks both files).
- **MCP endpoint** (`/api/mcp/<secret>`): search, get and add recipes; add commits the JSON to the repo.
- **Design system**: written in `context/DESIGN.md`, tokens in `tailwind.config.ts`.

## Design tokens

Source of truth is `tailwind.config.ts`. Yellow is `#FFE63B`. Typefaces (loaded in `app/layout.tsx`): Fraunces (display), Inter Tight (body and UI), Space Mono (small labels).

## Known Issues

- No tests.
- The featured-recipe carousel is a hard-coded list of ids in `src/lib/ingredients.ts`.
- The default style in `scripts/generate-images.mjs` is the old one; pass the style from `context/PHOTOS.md`.
- Keyboard focus has no style of its own.
- Mobile layout has not had a review pass at phone width, except the cooking screens.
- 9 recipes have no step needs (Al Pastor Pork, Pizza Dough, Napa Cabbage & Leek Spicy Chicken Rice Porridge, Doenjang-Marinated Pork Gui, Cucumber Saengchae, Bean Sprout Namul, Spinach Namul, Korean BBQ Spread, Vietnamese Lemongrass Roast Chicken), and a recipe added through the assistant arrives with none.
- On a 360 × 664 phone, some mapped steps need a scroll to see their last lines (LA Galbi step 2 the most); only a half-cut line shows there is more.
- Two quick taps on the step arrow skip a step.
- A cooking link opened in a fresh tab: ×, then back from the recipe, leaves Pantrio without asking, and the place is lost.
- The step-needs check does not catch a full amount used in two steps.

## Next

1. **More ways to choose a recipe**: cuisine, mood or meal type, dish type (DECISIONS P8). What the owner wants most. It starts with labels: of 48 recipes, 30 have no cuisine and 27 have no tags, and the tags there are mix cuisines, diets and cooking methods.
2. Mobile layout pass, against `context/QUALITY.md`, except the cooking screens.
