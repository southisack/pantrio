// The check for data/step-needs.json, run by `npm run validate:recipes` with plain node: no imports.
// Errors make the check fail. Warnings print.

type Json = Record<string, unknown>

interface RecipeLike {
  id: string
  ingredients: { name: string }[]
  steps: { instruction: string }[]
}

export interface StepNeedsResult {
  errors: string[]
  warnings: string[]
  unmapped: string[]   // recipe ids with no entry
}

const isRecord = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value)
const isText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0
const hasOnlyKeys = (value: Json, allowed: string[]) => Object.keys(value).every(key => allowed.includes(key))

// Numbers and fractions as the recipes write them: 2, 1.5, 1/2, ½, 2¼
const AMOUNT_PATTERN = /\d+(?:[.,/]\d+)?|[½¼¾⅓⅔⅛]/g

export function validateStepNeeds(file: unknown, recipes: RecipeLike[]): StepNeedsResult {
  const errors: string[] = []
  const warnings: string[] = []
  if (!isRecord(file)) return { errors: ['step-needs must be an object keyed by recipe id'], warnings, unmapped: [] }

  for (const [id, value] of Object.entries(file)) {
    const fail = (message: string) => errors.push(`${id}: ${message}`)
    const warn = (message: string) => warnings.push(`${id}: ${message}`)
    const recipe = recipes.find(candidate => candidate.id === id)
    if (!recipe) { fail('no recipe has this id'); continue }
    if (!Array.isArray(value)) { fail('must be a list with one entry list per step'); continue }
    if (value.length !== recipe.steps.length) fail(`${value.length} steps listed, the recipe has ${recipe.steps.length}`)

    const names = recipe.ingredients.map(ingredient => ingredient.name)
    const used = new Map<string, number[]>()   // listed ingredient → steps using it
    const shared = new Set<string>()

    value.forEach((stepValue: unknown, index: number) => {
      const stepNumber = index + 1
      if (!Array.isArray(stepValue)) { fail(`step ${stepNumber} must be a list`); return }
      stepValue.forEach((entry: unknown) => {
        const where = `step ${stepNumber}`
        if (!isRecord(entry)) { fail(`${where}: an entry must be an object`); return }

        if ('ingredient' in entry) {
          if (!hasOnlyKeys(entry, ['ingredient', 'note', 'shared'])) { fail(`${where}: unknown key in ${JSON.stringify(entry)}`); return }
          if (!isText(entry.ingredient)) { fail(`${where}: ingredient must be a name`); return }
          if (!names.includes(entry.ingredient)) fail(`${where}: "${entry.ingredient}" is not one of the recipe's ingredients`)
          if (entry.shared !== undefined && entry.shared !== true) fail(`${where}: shared can only be true`)
          if (entry.note !== undefined && !isText(entry.note)) fail(`${where}: note must be words`)
          if (entry.note !== undefined && entry.shared !== undefined) fail(`${where}: an entry is either split (note) or shared, not both`)
          if (entry.shared === true) shared.add(entry.ingredient)
          used.set(entry.ingredient, [...(used.get(entry.ingredient) ?? []), stepNumber])
          if (isText(entry.note)) {
            const instruction = recipe.steps[index]?.instruction ?? ''
            const missing = (entry.note.match(AMOUNT_PATTERN) ?? []).filter(amount => !instruction.includes(amount))
            if (missing.length > 0) warn(`${where}: the note on "${entry.ingredient}" has ${missing.join(', ')}, which the step does not say`)
          }
        } else if ('unlisted' in entry) {
          if (!hasOnlyKeys(entry, ['unlisted'])) { fail(`${where}: unknown key in ${JSON.stringify(entry)}`); return }
          if (!isText(entry.unlisted)) fail(`${where}: unlisted must be a name`)
        } else if ('made' in entry) {
          if (!hasOnlyKeys(entry, ['made', 'step'])) { fail(`${where}: unknown key in ${JSON.stringify(entry)}`); return }
          if (!isText(entry.made)) fail(`${where}: made must be a name`)
          if (!Number.isInteger(entry.step) || (entry.step as number) < 1 || (entry.step as number) >= stepNumber) {
            fail(`${where}: "${String(entry.made)}" must come from an earlier step, not ${String(entry.step)}`)
          }
        } else {
          fail(`${where}: unknown entry ${JSON.stringify(entry)}`)
        }
      })
    })

    shared.forEach(name => {
      if ((used.get(name) ?? []).length < 2) fail(`"${name}" is shared but used in fewer than two steps`)
    })
    names.forEach(name => {
      if (!used.has(name)) warn(`"${name}" is in no step`)
    })
  }

  const unmapped = recipes.filter(recipe => !(recipe.id in file)).map(recipe => recipe.id)
  return { errors, warnings, unmapped }
}
