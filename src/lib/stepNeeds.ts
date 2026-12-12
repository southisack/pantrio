import type { PrepGroup, PrepRow, Recipe, RecipeIngredient, StepLine, StepNeedEntry } from '@/src/types'

// What each step of a recipe uses, from data/step-needs.json, turned into the lines the cooking pages show.
// Plain functions, no React. Only type imports, so the recipe check script can run this file with plain node.

type Json = Record<string, unknown>

const isRecord = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value)
const hasOnlyKeys = (value: Json, allowed: string[]) => Object.keys(value).every(key => allowed.includes(key))

// "1 tsp", "5 minced", "1". Empty when the recipe gives no quantity.
export function amountOf(ingredient: RecipeIngredient): string {
  if (!ingredient.quantity) return ''
  return [ingredient.quantity, ingredient.unit].filter(Boolean).join(' ')
}

// A listed ingredient with no quantity has no plain amount: its line is the name, plus its unit if it has one.
function nameWithUnit(ingredient: RecipeIngredient): string {
  return !ingredient.quantity && ingredient.unit ? `${ingredient.name}, ${ingredient.unit}` : ingredient.name
}

export function ingredientKey(index: number): string {
  return `i${index}`
}

export function unlistedKey(name: string): string {
  return `u-${name.toLowerCase().replace(/[^a-z]+/g, '-')}`
}

function madeKey(name: string, step: number): string {
  return `m${step}-${name.toLowerCase().replace(/[^a-z]+/g, '-')}`
}

// "1 and 2", "1, 3 and 7"
export function listSteps(steps: number[]): string {
  if (steps.length < 2) return steps.join('')
  return `${steps.slice(0, -1).join(', ')} and ${steps[steps.length - 1]}`
}

// The entry shape check. Returns the entry if it is one of the three kinds, else null.
export function asEntry(value: unknown): StepNeedEntry | null {
  if (!isRecord(value)) return null
  if (typeof value.ingredient === 'string' && hasOnlyKeys(value, ['ingredient', 'note', 'shared'])) {
    if (value.note !== undefined && (typeof value.note !== 'string' || !value.note.trim())) return null
    if (value.shared !== undefined && value.shared !== true) return null
    if (value.note !== undefined && value.shared !== undefined) return null
    return value as StepNeedEntry
  }
  if (typeof value.unlisted === 'string' && value.unlisted.trim() && hasOnlyKeys(value, ['unlisted'])) return value as StepNeedEntry
  if (typeof value.made === 'string' && value.made.trim() && Number.isInteger(value.step) && hasOnlyKeys(value, ['made', 'step'])) {
    return value as StepNeedEntry
  }
  return null
}

// The runtime check: the recipe's entry, or null if it is missing or does not fit the recipe.
// null means the recipe is cooked unmapped.
export function resolveStepNeeds(recipe: Recipe, value: unknown): StepNeedEntry[][] | null {
  if (!Array.isArray(value) || value.length !== recipe.steps.length) return null
  const names = recipe.ingredients.map(ingredient => ingredient.name)
  const steps: StepNeedEntry[][] = []
  for (const [index, stepValue] of value.entries()) {
    if (!Array.isArray(stepValue)) return null
    const entries: StepNeedEntry[] = []
    for (const entryValue of stepValue) {
      const entry = asEntry(entryValue)
      if (!entry) return null
      if ('ingredient' in entry && !names.includes(entry.ingredient)) return null
      if ('made' in entry && (entry.step < 1 || entry.step > index)) return null
      entries.push(entry)
    }
    steps.push(entries)
  }
  return steps
}

// The steps (1-based) that use a listed ingredient.
function stepsUsing(steps: StepNeedEntry[][], name: string): number[] {
  return steps.flatMap((entries, index) => (entries.some(entry => 'ingredient' in entry && entry.ingredient === name) ? [index + 1] : []))
}

function sharedNote(steps: StepNeedEntry[][], name: string): string {
  return `for steps ${listSteps(stepsUsing(steps, name))} together`
}

// The lines for one step (index from 0), as the step page shows them.
export function stepLines(recipe: Recipe, steps: StepNeedEntry[][], index: number): StepLine[] {
  return steps[index].map((entry): StepLine => {
    if ('made' in entry) return { key: madeKey(entry.made, entry.step), amount: `from step ${entry.step}`, text: entry.made }
    if ('unlisted' in entry) return { key: unlistedKey(entry.unlisted), amount: 'some', text: entry.unlisted }

    const ingredientIndex = recipe.ingredients.findIndex(ingredient => ingredient.name === entry.ingredient)
    const ingredient = recipe.ingredients[ingredientIndex]
    const key = ingredientKey(ingredientIndex)
    const amount = amountOf(ingredient)

    if (entry.shared) {
      const using = stepsUsing(steps, entry.ingredient)
      const stepNumber = index + 1
      if (stepNumber === using[0]) {
        const text = `${amount ? ingredient.name : nameWithUnit(ingredient)}, ${sharedNote(steps, entry.ingredient)}`
        return { key, amount: amount || null, text }
      }
      const share = stepNumber === using[using.length - 1] ? 'the rest' : 'some'
      return { key, amount: null, text: `${share} of the ${ingredient.name}${amount ? `, ${amount} in all` : ''}` }
    }
    if (!amount) return { key, amount: null, text: [nameWithUnit(ingredient), entry.note].filter(Boolean).join(', ') }
    return { key, amount, text: [ingredient.name, entry.note].filter(Boolean).join(', ') }
  })
}

// Every ingredient, in recipe order: the list for a recipe nobody has mapped.
export function allLines(recipe: Recipe): StepLine[] {
  return recipe.ingredients.map((ingredient, index) => {
    const amount = amountOf(ingredient)
    return { key: ingredientKey(index), amount: amount || null, text: amount ? ingredient.name : nameWithUnit(ingredient) }
  })
}

function prepRow(recipe: Recipe, steps: StepNeedEntry[][], entry: StepNeedEntry): PrepRow | null {
  if ('made' in entry) return null
  if ('unlisted' in entry) return { key: unlistedKey(entry.unlisted), name: entry.unlisted, detail: 'some' }
  const index = recipe.ingredients.findIndex(ingredient => ingredient.name === entry.ingredient)
  const ingredient = recipe.ingredients[index]
  const amount = amountOf(ingredient)
  const words = entry.shared ? sharedNote(steps, entry.ingredient) : entry.note
  return { key: ingredientKey(index), name: ingredient.name, detail: amount ? [amount, words].filter(Boolean).join(', ') : null }
}

// The Prep checklist. steps null: the recipe is unmapped, so it is one group with everything.
export function prepGroups(recipe: Recipe, steps: StepNeedEntry[][] | null): PrepGroup[] {
  const plainRow = (ingredient: RecipeIngredient, index: number): PrepRow => {
    const amount = amountOf(ingredient)
    return { key: ingredientKey(index), name: ingredient.name, detail: amount || null }
  }
  if (!steps) return [{ title: 'For all of it', rows: recipe.ingredients.map(plainRow) }]

  const seen = new Set<string>()
  const groups: PrepGroup[] = steps.map((entries, index) => ({
    title: `For step ${index + 1}`,
    rows: entries.flatMap(entry => {
      const row = prepRow(recipe, steps, entry)
      if (!row || seen.has(row.key)) return []
      seen.add(row.key)
      return [row]
    }),
  }))
  const unused = recipe.ingredients.flatMap((ingredient, index) => (seen.has(ingredientKey(index)) ? [] : [plainRow(ingredient, index)]))
  groups.push({ title: 'Not in the steps', rows: unused })
  return groups.filter(group => group.rows.length > 0)
}

// Every key a Prep row can have, so the ticks in the address can be checked.
export function prepKeys(groups: PrepGroup[]): Set<string> {
  return new Set(groups.flatMap(group => group.rows.map(row => row.key)))
}
