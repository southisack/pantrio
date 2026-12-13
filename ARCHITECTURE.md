# ARCHITECTURE.md — Pantrio

## Purpose

How Pantrio is built. These choices are settled: if a blocking technical problem means one has to change, flag it first. Rewritten 2026-12-10 from the code; reasons live in DECISIONS.md.

---

## Framework

Next.js 15 (App Router), React 19, TypeScript strict, Tailwind 3, on Vercel.

The whole app is **one client page**, `app/page.tsx`. There is no results page and no recipe page.

## One page, two views

`HomePageInner` in `app/page.tsx` holds all the state. Components receive props and own nothing that matters to the rest.

| State | What it is |
|---|---|
| `view` | `picker` (the menu) or `results` |
| `selected` | the picks, a `Set` of strings |
| `expandedRecipeId` | the recipe opened, or none |
| `phase` | where the cascade is: `intro`, `leaving`, `entering` or `idle` |

- **Below 1024px**, an opened recipe is a modal.
- **From 1024px**, the results view has a side panel that always shows a recipe: the one opened if it is still in the list, else the first. In the menu view, a carousel card still opens a modal.
- `useIsDesktop` makes that choice. It starts as `false` and is corrected after the first render.
- Up and down arrows do not change the recipe while one is being cooked.

No state library and no context (DECISIONS A2).

## URL

| URL | Opens |
|---|---|
| `/` | the menu |
| `/?ingredients=chicken,rice` | the results for those picks |
| `/?view=results` | written when results open with no picks. **Reloading it shows the menu**: only `ingredients` is read on load, and `view` when a cooking `step` is present |
| `/?…&recipe=<id>&step=prep\|<n>\|done` | cooking that recipe, at that page. Also `from=<n>` on Prep (the step to go back to) and `out=<keys>` (the ticks) |

URLs are written with `history.pushState` and `replaceState`, not the Next router. A recipe opened only to read is not in the URL. Cooking is (DECISIONS A8): `buildUrl` in `app/page.tsx` writes every URL, so no write drops the cooking params, and `useCooking` in `src/lib/useCooking.ts` owns the cooking history entries, the "Leave it?" ask and the arrow keys. Back from a step shows the recipe, back again asks.

## Moving between views

`runTransition` in `app/page.tsx` plays the cascade: rows leave (520ms), the change is applied, rows enter (1300ms). With reduced motion it applies the change at once.

- The CSS is in `app/globals.css` (`cascade-*` and `switch-*`). `<main data-phase>` drives it.
- An element joins by having `cascade-item` and a delay class from `cascadeStep()` in `src/lib/cascade.ts`.
- `RecipePanel` animates one recipe to the next.
- **A change to the view goes through `navigateTo` or `resetToStart`**, or it skips the cascade.

## Components

All in `src/components/`.

| Component | Job |
|---|---|
| `IngredientMenu` | the three groups of picks |
| `OrderCard` | the picks so far, and Show recipes |
| `RecipeCarousel` | featured recipes, desktop only. The ids are hard-coded in `src/lib/ingredients.ts` |
| `RecipeList` | the results rows, and the empty state |
| `RecipePanel` | the desktop side panel and its animation |
| `RecipeDetail` | one recipe, as `modal` or `panel` |
| `IngredientCard` | unused since the landing menu (DECISIONS D4) |
| `RecipeBar` | the black bar under a recipe: Start cooking, Start over and Back to, or Leave it? |
| `BlackBar` | the black bottom bar and its two button styles |
| `CookingScreen` | cooking: Prep, a step or Done, full screen or in the panel |
| `CookingTopBar` | the recipe name and the 44px close button while cooking |
| `PrepList` | the Prep checklist, grouped by step |
| `TickCircle`, `CheckMark` | the tick on a Prep row, and the check drawing |
| `StepPage` | one step: title, instruction sized by length, its list |
| `StepNeedsList` | the two-column amount list |
| `StepBar` | Prep, the step numbers and the arrow |
| `DoneScreen` | the Done page |

`RecipeModal` is inside `app/page.tsx`.

## Data

`data/recipes.json` is imported into the page, so there is no fetch and no loading state.

- The type is `Recipe` in `src/types/index.ts`. `src/lib/validateRecipes.ts` is the authority on what is valid; `npm run validate:recipes` runs it.
- **Adding a field** means changing three places: the type, the validator (its known fields), and `NewRecipeInput` with `addRecipe` in `src/lib/cookbook.ts`.
- `time` is a number of minutes. Show it with `formatTime`, and difficulty with `difficultyLabel`, both in `src/lib/ingredients.ts`.
- A photo is always `/icons/<recipe id>.jpg`, with a fallback image if it is missing. The `image` field exists but nothing reads it.

### What each step uses

`data/step-needs.json`, imported like the recipes (DECISIONS A7). Keyed by recipe id, one list per step. Entries: `{ingredient}` (all of it), `{ingredient, note}` (split inside a step, in the step's own words), `{ingredient, shared: true}` (used in several steps, shares not given), `{unlisted}` (named in the step, missing from the list: shows "some"), `{made, step}` (made in an earlier step). Types in `src/types/index.ts`, lines and Prep groups in `src/lib/stepNeeds.ts`, the check in `src/lib/validateStepNeeds.ts`, run by `npm run validate:recipes`. An entry that fails the check at runtime counts as unmapped.

Mapping rules: a step lists everything its instruction tells the cook to use, in its order; words that only say when it is done do not count. A greased or floured dish, tin or surface, and water for boiling, soaking or an ice bath, are kit. Sides the list does not hold ("serve with rice") are left out. Something made earlier is listed only when the step names it. When a step's instruction gives an amount for something the ingredient list leaves out, its line shows the instruction's words, not "some" (not built yet: the `unlisted` entry and the check need a small change). If any step cannot be mapped with confidence, leave the whole recipe out.

## Matching

`src/lib/matchRecipes.ts`, plain functions (DECISIONS A3).

- `recipeMatchesPick(recipe, pick)` is what the app uses. Names match if either contains the other, in lowercase; "sides" matches recipes tagged `side`.
- `matchRecipes(...)` scores recipes. Only the MCP search uses it; the app does not rank (DECISIONS P3).

The picks themselves are fixed lists in `src/lib/ingredients.ts`.

## The one server route

`app/api/mcp/[secret]/route.ts` lets an assistant search the cookbook and add recipes (DECISIONS A6). It uses `cookbook.ts` and `github.ts`, commits to `master` on GitHub, and needs `MCP_SECRET` and `GITHUB_TOKEN`.

So **GitHub can be ahead of this folder**: recipes added that way arrive as commits. Pull before building.

## Running it

`npm run dev` starts it; the hub uses port 3000, so add `-- -p 3100`. `npm run build` must pass. Do not build while the dev server is running: they share `.next` and the server breaks. There are no tests.

---

## Key rules

- **No inline styles.** Tailwind classes only.
- **No API calls from the pages.** All view-time data is local.
- **No global state library.**
- **Design tokens in `tailwind.config.ts`.** Never hardcode a color or a spacing value.
- **All copy follows TASTE.md.**
- **Matching stays in `src/lib/matchRecipes.ts`.**
- **Never edit `data/recipes.json` to map steps.** Step needs go in `data/step-needs.json`.
