'use client'

import type { RefCallback } from 'react'
import type { Cuisine } from '@/src/lib/cuisines'

const CHIP = 'min-h-11 flex items-center gap-2 pl-3.5 pr-1.5 bg-yellow text-black rounded-full font-display text-lg capitalize transition-colors duration-150 motion-reduce:transition-none hover:bg-white active:bg-white'

function RemoveMark() {
  return (
    <span aria-hidden="true" className="w-7 h-7 flex items-center justify-center pb-0.5 border-2 border-current rounded-full font-ui font-semibold text-xl leading-none">
      ×
    </span>
  )
}

// Lives inside the menu column and sticks to the bottom of its scroll area, so it always lines up with the rows.
// Every chip removes its pick, so nothing has to be unpicked from the list. The line says what a tap dropped.
export function OrderCard({ cuisine, chosen, total, note, onSubmit, onRemoveCuisine, onRemoveIngredient, chipRef }: {
  cuisine: Cuisine | null
  chosen: string[]
  total: number
  note: string | null
  onSubmit: () => void
  // fromKeyboard: the press came from a key (a click with no pointer), so focus may scroll the page.
  onRemoveCuisine: (fromKeyboard: boolean) => void
  onRemoveIngredient: (ingredient: string, fromKeyboard: boolean) => void
  // Lets the page move focus to a chip (key: the ingredient, or "cuisine:<slug>").
  chipRef: (key: string) => RefCallback<HTMLButtonElement>
}) {
  const hasOrder = cuisine !== null || chosen.length > 0

  return (
    <div
      aria-hidden={!hasOrder}
      inert={!hasOrder}
      className={`cascade-item cascade-down cascade-d1 sticky bottom-6 z-40 mt-8 mb-6 flex flex-col gap-4 py-row pl-7 pr-5 bg-black text-yellow border-2 border-yellow rounded-order ring-4 ring-black transition-[transform,opacity,visibility] duration-300 ease-pop xl:flex-row xl:items-center xl:gap-6 ${
        hasOrder ? 'translate-y-0 opacity-100 visible' : 'translate-y-40 opacity-0 invisible'
      }`}
    >
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        {cuisine && (
          <div>
            <p className="mb-2 font-mono font-bold text-label uppercase">Feeling</p>
            <div className="flex">
              <button ref={chipRef(`cuisine:${cuisine.slug}`)} onClick={event => onRemoveCuisine(event.detail === 0)} aria-label={`Remove ${cuisine.name}`} className={CHIP}>
                {cuisine.name}
                <RemoveMark />
              </button>
            </div>
          </div>
        )}
        {chosen.length > 0 && (
          <div>
            <p className="mb-2 font-mono font-bold text-label uppercase">Working with</p>
            <div className="flex flex-wrap gap-1.5">
              {chosen.map(ingredient => (
                <button
                  key={ingredient}
                  ref={chipRef(ingredient)}
                  onClick={event => onRemoveIngredient(ingredient, event.detail === 0)}
                  aria-label={`Remove ${ingredient}`}
                  className={CHIP}
                >
                  {ingredient}
                  <RemoveMark />
                </button>
              ))}
            </div>
          </div>
        )}
        <p role="status" className={note ? 'font-ui text-base leading-snug' : 'sr-only'}>{note ?? ''}</p>
      </div>
      <button
        onClick={onSubmit}
        className="flex-none px-6 py-3 bg-yellow text-black rounded-row font-semibold text-base uppercase xl:w-48"
      >
        {total === 1 ? 'Show 1 recipe' : `Show ${total} recipes`}
      </button>
    </div>
  )
}
