'use client'

import type { Ref } from 'react'

// One row of the landing menu. Ingredients end in a + that becomes × (pick several); cuisines end in a ring that fills (pick one).
// Crossed out: picking it would drop something. It can still be tapped, and the page says what it dropped.
export function MenuRow({ label, isSelected, isCrossedOut, mark, accessibleName, hiddenOnPhone, cascadeClass, onClick, ref }: {
  label: string
  isSelected: boolean
  isCrossedOut: boolean
  mark: 'plus' | 'ring'
  accessibleName?: string
  hiddenOnPhone?: boolean
  cascadeClass: string
  onClick: () => void
  ref?: Ref<HTMLButtonElement>
}) {
  return (
    <button
      ref={ref}
      onClick={onClick}
      aria-pressed={isSelected}
      aria-label={accessibleName}
      className={`cascade-item ${cascadeClass} w-full h-16 items-center gap-4 px-row my-0.5 rounded-lg text-left transition-colors duration-150 motion-reduce:transition-none ${
        hiddenOnPhone ? 'hidden lg:flex' : 'flex'
      } ${isSelected ? 'bg-black text-yellow' : 'bg-transparent text-black hover:bg-yellow active:bg-yellow'}`}
    >
      <span className={`flex-1 min-w-0 font-display text-4xl leading-none tracking-tight capitalize lg:text-menu ${isCrossedOut ? 'line-through' : ''}`}>
        {label}
      </span>
      {mark === 'ring' ? (
        <span aria-hidden="true" className="flex-none w-9 h-9 flex items-center justify-center border-2 border-current rounded-full">
          {isSelected && <span className="w-4 h-4 rounded-full bg-current" />}
        </span>
      ) : (
        <span
          aria-hidden="true"
          className="flex-none w-9 h-9 flex items-center justify-center pb-0.5 border-2 border-current rounded-full font-semibold text-2xl leading-none"
        >
          {isSelected ? '×' : '+'}
        </span>
      )}
    </button>
  )
}
