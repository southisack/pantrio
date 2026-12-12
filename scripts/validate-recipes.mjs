import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { PROTEINS, STARCHES } from '../src/lib/ingredients.ts'
import { validateRecipes } from '../src/lib/validateRecipes.ts'
import { validateStepNeeds } from '../src/lib/validateStepNeeds.ts'

const root = fileURLToPath(new URL('..', import.meta.url))
const recipes = JSON.parse(readFileSync(process.argv[2] ?? `${root}data/recipes.json`, 'utf8'))

const { errors, warnings } = validateRecipes(recipes, {
  mainIngredients: [...PROTEINS, ...STARCHES],
  imageExists: publicPath => existsSync(`${root}public${publicPath}`),
})

const missingPhotos = warnings.filter(w => w.includes('no photo yet'))
const otherWarnings = warnings.filter(w => !w.includes('no photo yet'))

otherWarnings.forEach(w => console.warn(`warn  ${w}`))
if (missingPhotos.length > 0) console.warn(`warn  ${missingPhotos.length} of ${recipes.length} recipes have no photo yet`)
errors.forEach(e => console.error(`error ${e}`))

// What each step uses (data/step-needs.json, or the file given second). Its errors fail the check too.
const stepNeeds = JSON.parse(readFileSync(process.argv[3] ?? `${root}data/step-needs.json`, 'utf8'))
const stepCheck = validateStepNeeds(stepNeeds, recipes)
stepCheck.warnings.forEach(w => console.warn(`warn  step-needs ${w}`))
if (stepCheck.unmapped.length > 0) console.warn(`warn  ${stepCheck.unmapped.length} of ${recipes.length} recipes have no step needs yet`)
stepCheck.errors.forEach(e => console.error(`error step-needs ${e}`))

if (errors.length > 0 || stepCheck.errors.length > 0) {
  if (errors.length > 0) console.error(`\n${errors.length} problem(s) in data/recipes.json`)
  if (stepCheck.errors.length > 0) console.error(`\n${stepCheck.errors.length} problem(s) in data/step-needs.json`)
  process.exit(1)
}
console.log(`\n${recipes.length} recipes OK, ${recipes.length - stepCheck.unmapped.length} with step needs`)
