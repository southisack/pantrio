# DECISIONS.md — Pantrio

## Purpose

This file logs every decision that has been made and settled for Pantrio v1. Do not reopen these questions, propose alternatives, or deviate from these choices without an explicit conversation with the developer first.

If you encounter a situation not covered here, flag it — don't decide unilaterally.

---

## Product Decisions

### P1 — No user accounts in v1
**Decision:** No authentication, no user accounts, no saved data.
**Why:** The core value of Pantrio is zero-friction. Adding auth adds a signup screen, a login screen, session management, and a backend. None of that is the product. Ship the core loop first.
**Implication:** All session data is ephemeral. When the user closes the tab, everything clears.

### P2 — Curated recipe directory, not AI-generated recipes
**Decision:** Recipes come from a hand-authored JSON file. No AI recipe generation.
**Why:** Curated recipes mean consistent quality, predictable output, and zero per-query API costs. The app is faster, cheaper to run, and the recipes are actually good because they were chosen intentionally.
**Implication:** Someone has to write and maintain the recipes. That's the product. `/data/recipes.json` is the source of truth.

### P3 — Ingredient matching, not keyword search (amended 2026-12-10)
**Decision:** A recipe shows if it uses at least one of the user's picks. Results are not ranked or scored, and there is no text search.
**Why:** Text search would require the user to know what they want to make. The whole point of Pantrio is surfacing recipes they didn't know they could make. Ingredient-based matching is the product differentiator.
**Amended:** the original ranked results by match score and hid those below 30%. The owner dropped that on purpose.

### P4 — Web app, not native app
**Decision:** Pantrio v1 is a web app built with Next.js, deployed to Vercel.
**Why:** Removes the friction of app store distribution, Android Studio setup, and device-specific development. A web app can be shared as a URL, works on any device, and ships faster.
**Implication:** React Native and Expo are gone. Next.js App Router is the framework.

### P5 — No AI / Claude API in v1 (amended 2026-12-10)
**Decision:** No Anthropic API calls in v1. The app's pages make no API calls at view time. One authenticated endpoint exists: `/api/mcp/<secret>` lets an assistant search the cookbook and add recipes, by validating them and committing `data/recipes.json` to the repo (see A6).
**Amended:** the original text said no API routes at all. The MCP endpoint was built after it, so this records what is true. The rule's intent, no AI-generated content and no per-query costs, is unchanged.
**Why:** The pivot to a curated recipe directory eliminates the need for AI-generated content. The matching algorithm is deterministic and runs client-side. Zero running costs, zero API key management, zero rate limiting.
**Implication:** No `/src/api` folder. No API keys. No environment variables needed for v1.

### P8 — Ingredients are one way to find a recipe, not the only one (2026-12-10)
**Decision:** The app should also let people explore by cuisine, by mood or meal type (comfort food, healthy, a feast) and by dish type (main, side, salad, sauce). Not built yet.
**Why:** The owner mostly uses the assistant, because ingredients alone are a poor way to browse.
**Implication:** Amends P3, which still rules out text search and ranking. Most recipes have no cuisine or tags, so the first such feature must also plan how they get labelled. "Healthy" here is a mood, not a diet: dietary filters stay out of scope (SPEC).

### P6 — Fewer than 100 recipes to start
**Decision:** Launch with a curated set of fewer than 100 recipes.
**Why:** Quality over quantity. 50 excellent recipes are more valuable than 500 mediocre ones. The directory can grow over time — starting small means every recipe gets proper attention.
**Implication:** The matching algorithm must work well with a small corpus. Results should feel good even when the directory is lean.

### P9 — Cooking is one step per page, with prep up front (2026-12-12)
**Decision:** "Start cooking" opens a Prep checklist of everything to get out, grouped by the step that first needs it. Then each step is its own page, with only that step's ingredients and amounts, then a Done page. A step does not say what to get out for the next one: Prep covers it.
**Why:** Losing the step while cooking was the owner's first problem. The owner asked for "each step is a page" (Gate 1), picked Raid the fridge (Gate 2) and dropped the next-step reminder while refining ("Yes, drop it"). See feature 010.
**Implication:** Ticks are prep for this dinner, kept in the address and gone with the tab. They are not pantry tracking (SPEC § Out of Scope) and not the have/need split A4 dropped: the recipe page keeps its one list.
**Replaces:** nothing.

---

## Architecture Decisions

### A1 — Next.js App Router for navigation
**Decision:** File-based routing via Next.js App Router.
**Why:** Clean, idiomatic, minimal configuration.
**Since then:** the three screens became one page with two views. The URL still carries the picks, so results can be shared.

### A2 — No global state library
**Decision:** Component state (`useState`) + URL search params only.
**Why:** The data flow is simple: one page holds the picks and the opened recipe, and the URL carries the picks. Nothing needs to be shared globally. Zustand would be overengineering.

### A3 — Matching logic is a pure utility function
**Decision:** `/src/lib/matchRecipes.ts` owns all matching logic. It's a plain function, not a hook.
**Why:** Matching is synchronous, side-effect-free, and deterministic. A pure function is simpler, easier to test, and easier to reason about than a hook.

### A4 — Recipe detail shows one plain ingredient list (replaced 2026-12-10)
**Decision:** The recipe detail shows one ingredient list. It does not separate what the user has from what they need, and it does not show family ratings.
**Replaces:** the original A4, which set matched and missing ingredients apart. The owner dropped it on purpose, along with showing ratings. The data still holds ratings.

### A5 — Ingredients passed via URL query param
**Decision:** The picked ingredients are serialized as a comma-separated URL query param (`?ingredients=garlic,chicken,lemon`).
**Why:** Keeps state in the URL, which means the back button works correctly, results are bookmarkable, and there's no need for a state store. URL is the right place for navigation state.

### A7 — What each step uses lives in `data/step-needs.json` (2026-12-12)
**Decision:** A separate file, keyed by recipe id, holds one list per step of what it uses. `data/recipes.json` is not touched. Amounts are copied from the recipe, never worked out. A recipe that cannot be mapped with confidence is left out and cooks unmapped, showing the whole list at every step.
**Why:** Gate 1 of feature 010 allowed adding step needs with the recipe wording untouched, and `recipes.json` is protected. "Wrong amounts would be worse than none."
**Implication:** Mapping is done by hand and checked by the owner. `npm run validate:recipes` checks the file. A recipe added through the MCP arrives unmapped (A6). Amends P2: recipes stay in `recipes.json`; step needs are a second hand-authored file.

### A8 — The cooking place lives in the URL (2026-12-12)
**Decision:** While cooking, the URL holds `recipe`, `step` (`prep`, a number or `done`), `from` (the step left to look at Prep) and `out` (the ticks), beside `ingredients` and `view`.
**Why:** Unlocking the phone, coming back from another app or a reload must show the same step, and nothing may be saved (P1).
**Implication:** Amends A2 and A5, where the URL carried only the picks. Nothing survives the tab closing (P1 unchanged). Reading a recipe without cooking still adds nothing to the URL.

---

## Design Decisions

### A6 — Recipes can be added through an MCP endpoint (2026-12-10)
**Decision:** An MCP endpoint (`app/api/mcp/[secret]/route.ts`) offers `search_recipes`, `get_recipe` and `add_recipe`. `add_recipe` validates with `validateRecipes.ts` and commits to the repo through the GitHub contents API. The secret is the last part of the path.
**Why:** Adding recipes by hand-editing JSON was slow. The data stays plain JSON in version control.
**Implication:** Needs `MCP_SECRET` and `GITHUB_TOKEN`. Amends P5.

### D1 — English only
**Decision:** The app is in English only, recipes included. Recipes from French sources are translated; dish names stay as they are (confirmed 2026-12-10).
**Why:** Scope control. Not in v1.
**Implication:** All copy is hardcoded in English following the voice in TASTE.md and VOICE.md.

### D2 — No inline styles
**Decision:** All styles use Tailwind utility classes. Design tokens live in `tailwind.config.ts`.
**Why:** Consistency and maintainability. Inline styles bypass the token system.
**Implication:** Never write `style={{ color: '#fff' }}`. Use Tailwind classes or token-based values.

### D3 — No placeholder copy
**Decision:** Every string in the UI — including empty states and validation messages — must follow the voice in TASTE.md.
**Why:** The copy is half the personality of Pantrio. Generic copy makes it feel like any other app.
**Implication:** Before writing any UI string, read TASTE.md. No "Loading...", no "No results found.", no "Please enter at least one ingredient."

### D4 — Landing page is a split menu, no images
**Decision:** The landing page has text and an auto-scrolling recipe carousel on a yellow panel, with ingredients as a white menu beside them. Type is Inter Tight (headline, body), Fraunces (ingredient and recipe names) and Space Mono (small labels). Yellow is `#FFE63B`.
**Why:** Chosen through design iterations on the canvas. It replaces the photo cards on teal and the Orelega One slab.
**Implication:** `IngredientCard` is no longer used on the landing page. It stays in the repo in case photos come back.
**Since then:** recipe photos were added on 2026-11-08 (generated locally in a cobalt studio style, shown in a 5:3 frame; see feature 006). "No images" now means no ingredient photos on the landing page. The type and yellow above match the code.

### D5 — Headlines are plain while cooking (2026-12-11)
**Decision:** On Prep, the step pages and Done, a headline names the task ("First, get it all out."). Everywhere else headlines stay cheeky.
**Why:** The owner turned down "Raid the fridge." while refining: "id rather have something that says about taking things out or doing the prep". Settled as "Plain while cooking".
**Replaces:** For the cooking screens only, VOICE.md § By surface, "Headlines … Cheeky".
