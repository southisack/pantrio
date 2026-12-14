import type { Recipe } from '@/src/types'

// Cuisines are read from the recipes on every load: nothing here names one, so a recipe added with a new cuisine shows up by itself.
export type Cuisine = { slug: string; name: string; count: number }

// A label with a trailing "-inspired" (any case) reads as the cuisine itself: "Korean-inspired" is Korean.
function plainLabel(label: string): string {
  return label.trim().replace(/[-\s]inspired$/i, '').trim()
}

// "Korean-inspired" and "korean " are korean; "Québécois" is quebecois. Empty means no cuisine.
export function cuisineSlug(label: string): string {
  return plainLabel(label)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function cuisineOf(recipe: Recipe): string | null {
  if (!recipe.cuisine) return null
  const slug = cuisineSlug(recipe.cuisine)
  return slug === '' ? null : slug
}

// Every cuisine with at least one recipe, biggest first, then by name. A cuisine is named after the first recipe that has it.
export function listCuisines(recipes: Recipe[]): Cuisine[] {
  const bySlug = new Map<string, Cuisine>()
  for (const recipe of recipes) {
    const slug = cuisineOf(recipe)
    if (!slug || !recipe.cuisine) continue
    const known = bySlug.get(slug)
    if (known) {
      known.count += 1
    } else {
      const label = plainLabel(recipe.cuisine)
      bySlug.set(slug, { slug, name: label.charAt(0).toUpperCase() + label.slice(1), count: 1 })
    }
  }
  return [...bySlug.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'en'))
}

export function findCuisine(cuisines: Cuisine[], slug: string | null): Cuisine | null {
  return cuisines.find(cuisine => cuisine.slug === slug) ?? null
}
