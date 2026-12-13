# SPEC.md — Pantrio v1

Updated 2026-12-10 to match the app. Earlier versions described a text input with chips and a separate results page; those were replaced (see DECISIONS D4 and the feature digests in `factory/features/`).

## What Is Pantrio

Pantrio is a web app that turns the ingredients you have into recipes you can actually make tonight. You tell it what you have, it finds recipes that use it from a curated recipe directory, and you cook.

No accounts. No AI-generated content. No friction. Just tell it what you have, get real recipes back.

## Who It's For

**One main cook.** They choose the recipe and cook it; the rest of the family eats. Design for them first.

They open the app:
- **to browse for ideas**, without knowing what they want
- **before groceries**, choosing what to make so they know what to buy
- **while cooking**, with the phone on the counter and busy hands

**Two ways in.** The main cook also asks an assistant, through the MCP endpoint, and today that is how they use Pantrio most. It suits knowing what you want. The app has to be just as good at the other two jobs: **browsing**, and **cooking from a recipe**. Both matter equally.

---

## Core Loop

```
Pick → Match → Browse → Cook
```

1. User opens the app and lands on the landing menu, beside a carousel of featured recipes
2. User picks what they have from a short fixed menu: proteins, starches, and "sides"
3. App finds every recipe that uses at least one of the picks
4. Results appear on the same page, as a list of recipes
5. User selects a recipe and sees the full recipe in a panel beside the list (a modal sheet on a phone)
6. User starts cooking: gets everything out on a Prep checklist, then follows one step per page, each with what it uses and how much.

---

## Platform

- **Target:** Web (desktop + mobile browser), mostly used on a phone
- **Framework:** Next.js (App Router)
- **Deployment:** Vercel

---

## Recipe Directory

- Curated JSON file, not AI-generated
- Target size: fewer than 100 recipes
- Lives at `/data/recipes.json`
- Every recipe is hand-authored and intentional. Quality over quantity
- Recipes can be added through the authenticated MCP endpoint, which validates them and commits the file to the repo (DECISIONS P5)
- What each step uses is a second hand-authored file, `data/step-needs.json` (DECISIONS A7). A recipe with no entry still cooks, showing its whole list at every step

---

## Matching Algorithm

- Normalize all ingredient names to lowercase before comparison
- A recipe ingredient matches a pick if either name contains the other
- A recipe shows if it matches at least one pick. With no picks, every recipe shows
- Results are not ranked (DECISIONS P3)
- "Sides" is a category, not an ingredient: it matches every recipe tagged `side`

---

## Screens

### 1. Landing and ingredient menu (`/`)
The entry point. Ingredient-first.

- A menu in three groups: Proteins (chicken, beef, pork, fish), Starches (pasta, rice, potato, noodles) and On the side
- A carousel of ten featured recipes, slowing on hover
- A sticky order card lists the picks ("Working with") and takes the user to the results
- Picks are kept in the URL as `?ingredients=`
- No typing, no autocomplete, no saved lists

### 2. Results (same page)
- A list of matching recipes, beside a panel that shows one recipe
- Each row: name, time, difficulty
- The arrow keys step through the list; the panel animates in the direction of the move
- Empty state when nothing matches, written in the TASTE.md voice
- Moves between the menu and the results use a staggered cascade. Matching is instant and client-side, so there is no loading state

### 3. Recipe detail (panel or modal)
- Time, difficulty and servings
- Ingredients with quantities, as one list
- Step-by-step instructions
- A photo, with a fallback image if one is missing
- A "Start cooking" bar at its foot

### 4. Cooking (same page)
- Prep: everything to get out, grouped by the step that first needs it, ticked off
- One page per step: the instruction, then what it uses with amounts
- A step bar to move between Prep and the steps, and a Done page
- Full screen on a phone; in the recipe panel on desktop results
- The place is in the URL, so a reload keeps it. Leaving partway asks first

---

## Recipe Data Shape

```json
{
  "id": "kebab-case-string",
  "name": "string",
  "summary": "string",
  "time": 45,
  "servings": 4,
  "difficulty": "easy | medium | hard",
  "ingredients": [{ "name": "string", "quantity": "string", "unit": "string" }],
  "steps": [{ "instruction": "string" }],
  "ratings": { "johnny": 0, "marieEve": 0, "mia": 0 },
  "mainIngredient": "optional",
  "tags": ["optional, e.g. side"],
  "cuisine": "optional",
  "source": "optional",
  "image": "optional"
}
```

`src/lib/validateRecipes.ts` is the authority on the shape; run `npm run validate:recipes`.

---

## Navigation Structure

One page. The menu and the results swap in place, and the selected recipe opens in a panel or modal. The URL carries the picks, and while cooking the recipe, the step and the ticks. No tabs and no persistent nav.

---

## Explicitly Out of Scope for v1

- User accounts / authentication
- Saving or bookmarking recipes
- Pantry inventory tracking
- Dietary preferences or filters
- Shopping list generation
- Meal planning
- Social or sharing features
- Offline mode
- Push notifications
- Onboarding flow
- Ingredient autocomplete
- AI-generated recipes
- Camera / photo capture
- Recipe search by name

---

## Error Handling Principles

- The app's pages make no API calls, so there are no async errors in the main flow
- The only "error" state is an empty match result. Handle it as its own state with personality (see TASTE.md)
- The MCP endpoint is the one place with real errors (bad secret, invalid recipe, a changed file). It returns clear messages to the assistant calling it
