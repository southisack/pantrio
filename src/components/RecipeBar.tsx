import { BlackBar, OUTLINE_BUTTON, YELLOW_BUTTON } from '@/src/components/BlackBar'
import type { Cooking, KeptPlace } from '@/src/lib/useCooking'
import type { Recipe } from '@/src/types'

function placeName(place: KeptPlace): string {
  return typeof place === 'number' ? `step ${place}` : 'Prep'
}

// The bar under a recipe: start cooking it, or come back to where you stopped, or say whether to leave it.
export function RecipeBar({ recipe, cooking }: { recipe: Recipe; cooking: Cooking }) {
  const { kept } = cooking
  if (kept && cooking.isAsking) {
    return (
      <BlackBar text={`${kept.recipe.name} is on ${placeName(kept.place)}. Leave it?`}>
        <button onClick={cooking.leave} className={`flex-1 ${OUTLINE_BUTTON}`}>Leave</button>
        <button onClick={cooking.stay} className={`flex-1 ${YELLOW_BUTTON}`}>Keep cooking</button>
      </BlackBar>
    )
  }
  if (kept && kept.recipe.id === recipe.id) {
    return (
      <BlackBar>
        {kept.place !== 'prep' && <button onClick={cooking.startOver} className={`flex-1 ${OUTLINE_BUTTON}`}>Start over</button>}
        <button onClick={cooking.resume} className={`flex-1 ${YELLOW_BUTTON}`}>Back to {placeName(kept.place)}</button>
      </BlackBar>
    )
  }
  return (
    <BlackBar>
      <button onClick={() => cooking.start(recipe.id)} className={`flex-1 ${YELLOW_BUTTON}`}>Start cooking · {recipe.steps.length} steps</button>
    </BlackBar>
  )
}
