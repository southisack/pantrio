import { CheckMark } from '@/src/components/CheckMark'
import type { CookingPlace } from '@/src/lib/useCooking'

// The way around a recipe: Prep, every step, and an arrow to the next page. Black on the yellow Prep page, yellow on the black steps.
// cameFrom: on Prep, the step the cook left to look at it. It is ringed, and the arrow goes back to it.
// The numbers wrap to a second row when they do not fit, so every one stays in view and tappable.
export function StepBar({ place, total, cameFrom, onGo, onNext }: {
  place: CookingPlace
  total: number
  cameFrom: number | null
  onGo: (place: CookingPlace) => void
  onNext: () => void
}) {
  const isPrep = place === 'prep'
  const isLast = place === total
  const arrowName = isPrep ? `Go to step ${cameFrom ?? 1}` : isLast ? 'Done' : 'Next step'
  const stops: { place: CookingPlace; label: string; name: string }[] = [
    { place: 'prep', label: 'Prep', name: 'Prep' },
    ...Array.from({ length: total }, (_, index) => ({ place: index + 1, label: String(index + 1), name: `Step ${index + 1}` })),
  ]

  return (
    <div className={`flex-none flex items-center gap-2 pr-4 py-4 lg:pr-14 ${isPrep ? 'bg-black text-yellow pl-4 lg:pl-14' : 'bg-yellow text-black pl-1 lg:pl-11'}`}>
      <nav aria-label="Steps" className="flex-1 min-w-0 flex flex-wrap">
        {stops.map(stop => {
          const isHere = stop.place === place
          const isRinged = isPrep && stop.place === cameFrom
          return (
            <button
              key={stop.place}
              onClick={() => onGo(stop.place)}
              aria-current={isHere ? 'step' : undefined}
              aria-label={stop.name}
              className={`min-w-11 h-11 px-3 rounded-full font-mono font-bold ${isHere ? (isPrep ? 'bg-yellow text-black' : 'bg-black text-yellow') : ''} ${isRinged ? 'border-2 border-yellow' : ''}`}
            >
              {stop.label}
            </button>
          )
        })}
      </nav>
      <button
        onClick={onNext}
        aria-label={arrowName}
        className="flex-none w-16 h-14 md:w-24 flex items-center justify-center border-2 border-current rounded-full font-semibold text-2xl active:bg-white active:text-black"
      >
        {isLast ? <CheckMark /> : <span aria-hidden="true">→</span>}
      </button>
    </div>
  )
}
