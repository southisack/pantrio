import { CookingTopBar } from '@/src/components/CookingTopBar'
import { DoneScreen } from '@/src/components/DoneScreen'
import { PrepList } from '@/src/components/PrepList'
import { RecipeBar } from '@/src/components/RecipeBar'
import { StepBar } from '@/src/components/StepBar'
import { StepPage } from '@/src/components/StepPage'
import type { Cooking } from '@/src/lib/useCooking'

// Cooking mode: Prep on yellow, then one black page per step, then Done.
// Full screen, except in the desktop results panel, where it fills the panel and the list stays beside it.
export function CookingScreen({ cooking, inPanel }: { cooking: Cooking; inPanel: boolean }) {
  const { recipe, place } = cooking
  if (!recipe || place === null) return null
  const isPrep = place === 'prep'

  return (
    <div className={`flex flex-col ${inPanel ? 'h-full' : 'fixed inset-0 z-50'} ${isPrep ? 'bg-yellow text-black' : 'bg-black text-yellow'}`}>
      <CookingTopBar name={recipe.name} isInset={isPrep} onStop={cooking.stop} />
      {isPrep && <PrepList groups={cooking.groups} ticked={cooking.ticked} isMapped={cooking.isMapped} onTick={cooking.tick} />}
      {typeof place === 'number' && (
        <StepPage
          key={place}
          stepNumber={place}
          instruction={recipe.steps[place - 1].instruction}
          lines={cooking.lines}
          allLines={cooking.allLines}
          inPanel={inPanel}
        />
      )}
      {place === 'done' && <DoneScreen recipe={recipe} onStartOver={cooking.startOver} onClose={cooking.close} />}
      {place !== 'done' && (cooking.isAsking ? <RecipeBar recipe={recipe} cooking={cooking} /> : (
        <StepBar place={place} total={recipe.steps.length} cameFrom={cooking.from} onGo={cooking.go} onNext={cooking.next} />
      ))}
    </div>
  )
}
