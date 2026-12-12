import { BlackBar, OUTLINE_BUTTON, YELLOW_BUTTON } from '@/src/components/BlackBar'
import type { Recipe } from '@/src/types'

const FALLBACK_PHOTO = '/icons/alfredo-burgos-HaO8q859TQo-unsplash.jpg'

// The end of cooking: the dish, then start again or close.
export function DoneScreen({ recipe, onStartOver, onClose }: { recipe: Recipe; onStartOver: () => void; onClose: () => void }) {
  return (
    <>
      <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-2 pb-6 lg:px-14">
        <h2 className="font-ui font-semibold text-6xl leading-none tracking-tight lg:text-hero">Call everyone to the table.</h2>
        <img
          src={`/icons/${recipe.id}.jpg`}
          onError={event => { event.currentTarget.src = FALLBACK_PHOTO }}
          alt={recipe.name}
          className="mt-6 w-full max-w-recipe aspect-photo object-cover border-2 border-yellow rounded-card"
        />
      </div>
      <BlackBar>
        <button onClick={onStartOver} className={`flex-1 ${OUTLINE_BUTTON}`}>Start over</button>
        <button onClick={onClose} className={`flex-1 ${YELLOW_BUTTON}`}>Close</button>
      </BlackBar>
    </>
  )
}
