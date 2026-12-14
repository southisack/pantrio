'use client'

import { useEffect, useRef, useState, type ReactNode, type RefCallback } from 'react'
import { MenuRow } from '@/src/components/MenuRow'
import { crossedOutCuisineName, crossedOutIngredientName } from '@/src/lib/browseCopy'
import { cascadeStep } from '@/src/lib/cascade'
import type { Cuisine } from '@/src/lib/cuisines'
import { PROTEINS, SIDES, STARCHES } from '@/src/lib/ingredients'

// On a phone only the first eight cuisines show, so Starches stay close; "N more" shows the rest in place.
const CUISINES_ON_PHONE = 8

const GROUP_TITLE = 'py-2 border-y-2 border-black font-mono font-bold text-label leading-none uppercase'

// Proteins, Cuisine, Starches, On the side: the order a cook thinks about dinner in.
export function IngredientMenu({
  selected, onToggle, cuisines, pickedCuisine, onPickCuisine, crossedOutIngredients, crossedOutCuisines,
  showAllCuisines, onShowAllCuisines, rowRef, footer,
}: {
  selected: Set<string>
  onToggle: (ingredient: string) => void
  cuisines: Cuisine[]
  pickedCuisine: Cuisine | null
  onPickCuisine: (slug: string) => void
  crossedOutIngredients: Set<string>
  crossedOutCuisines: Set<string>
  showAllCuisines: boolean
  onShowAllCuisines: () => void
  // Lets the page put focus back on a row (key: the ingredient, or "cuisine:<slug>").
  rowRef: (key: string) => RefCallback<HTMLButtonElement>
  footer?: ReactNode
}) {
  // The rest start shown when the picked cuisine is one of them (on load, or back from results), and stay shown.
  const pickedIndex = cuisines.findIndex(cuisine => cuisine.slug === pickedCuisine?.slug)
  const isPickedHidden = pickedIndex >= CUISINES_ON_PHONE
  useEffect(() => {
    if (isPickedHidden && !showAllCuisines) onShowAllCuisines()
  }, [isPickedHidden, showAllCuisines])
  const showsAll = showAllCuisines || isPickedHidden
  const hiddenCount = showsAll ? 0 : Math.max(cuisines.length - CUISINES_ON_PHONE, 0)

  // After "N more", focus goes to the first cuisine it showed, so the keyboard doesn't lose its place.
  const firstShownRef = useRef<HTMLButtonElement | null>(null)
  const [focusFirstShown, setFocusFirstShown] = useState(false)
  useEffect(() => {
    if (!focusFirstShown) return
    firstShownRef.current?.focus({ preventScroll: true })
    setFocusFirstShown(false)
  }, [focusFirstShown])

  let position = 0

  const ingredientGroup = (title: string, ingredients: string[]) => {
    const start = position
    position += ingredients.length
    return (
      <section key={title}>
        <h2 className={`cascade-item ${cascadeStep(start)} ${GROUP_TITLE}`}>{title}</h2>
        <div className="py-4">
          {ingredients.map((ingredient, index) => {
            const isCrossedOut = crossedOutIngredients.has(ingredient)
            return (
              <MenuRow
                key={ingredient}
                ref={rowRef(ingredient)}
                label={ingredient}
                isSelected={selected.has(ingredient)}
                isCrossedOut={isCrossedOut}
                mark="plus"
                accessibleName={isCrossedOut && pickedCuisine ? crossedOutIngredientName(ingredient, pickedCuisine.name) : undefined}
                cascadeClass={cascadeStep(start + index)}
                onClick={() => onToggle(ingredient)}
              />
            )
          })}
        </div>
      </section>
    )
  }

  const cuisineGroup = () => {
    if (cuisines.length === 0) return null
    const start = position
    position += cuisines.length
    return (
      <section>
        <h2 className={`cascade-item ${cascadeStep(start)} ${GROUP_TITLE}`}>Cuisine</h2>
        <div role="group" aria-label="Cuisine, pick one" className="py-4">
          {cuisines.map((cuisine, index) => {
            const isCrossedOut = crossedOutCuisines.has(cuisine.slug)
            const refFromPage = rowRef(`cuisine:${cuisine.slug}`)
            return (
              <MenuRow
                key={cuisine.slug}
                ref={element => {
                  if (index === CUISINES_ON_PHONE) firstShownRef.current = element
                  return refFromPage(element)
                }}
                label={cuisine.name}
                isSelected={cuisine.slug === pickedCuisine?.slug}
                isCrossedOut={isCrossedOut}
                mark="ring"
                accessibleName={isCrossedOut ? crossedOutCuisineName(cuisine.name) : undefined}
                hiddenOnPhone={!showsAll && index >= CUISINES_ON_PHONE}
                cascadeClass={cascadeStep(start + index)}
                onClick={() => onPickCuisine(cuisine.slug)}
              />
            )
          })}
          {hiddenCount > 0 && (
            <button
              onClick={() => {
                onShowAllCuisines()
                setFocusFirstShown(true)
              }}
              aria-expanded={false}
              className={`cascade-item ${cascadeStep(start + CUISINES_ON_PHONE)} min-h-11 mt-2 ml-row flex items-center gap-2 pl-3 pr-1.5 border-2 border-black rounded-full font-ui font-semibold text-base uppercase transition-colors duration-150 motion-reduce:transition-none hover:bg-yellow active:bg-yellow lg:hidden`}
            >
              {hiddenCount} more
              <span aria-hidden="true" className="w-7 h-7 flex items-center justify-center pb-0.5 border-2 border-current rounded-full text-xl leading-none">+</span>
            </button>
          )}
        </div>
      </section>
    )
  }

  return (
    <div className="cascade-bg-to-white flex-1 min-w-0 bg-yellow text-black px-4 lg:bg-white lg:px-14 lg:pt-menu-top lg:h-screen lg:overflow-y-auto">
      <div className="flex flex-col bg-white border-2 border-black rounded-card px-5 pt-5 pb-2 lg:p-0 lg:bg-transparent lg:border-0 lg:rounded-none">
        {ingredientGroup('Proteins', PROTEINS)}
        {cuisineGroup()}
        {ingredientGroup('Starches', STARCHES)}
        {ingredientGroup('On the side', [SIDES])}
      </div>
      {footer}
    </div>
  )
}
