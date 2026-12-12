import type { ReactNode } from 'react'

// The buttons of the black bars, in the order card's colours.
export const YELLOW_BUTTON = 'min-h-14 px-5 py-3 bg-yellow text-black border-2 border-yellow rounded-row font-semibold text-base uppercase lg:whitespace-nowrap active:bg-white active:border-white'
export const OUTLINE_BUTTON = 'min-h-14 px-4 py-3 border-2 border-yellow text-yellow rounded-row font-semibold text-base uppercase lg:whitespace-nowrap active:bg-white active:text-black'

// The black bar at the foot of a recipe or a cooking page: an optional line of text, then its buttons.
export function BlackBar({ text, children }: { text?: string; children: ReactNode }) {
  return (
    <div className="flex-none bg-black text-yellow border-t-2 border-black px-4 py-3 flex flex-col gap-3 lg:flex-row lg:items-center lg:px-14 lg:py-4">
      {text && <p className="flex-1 min-w-0 font-ui font-semibold text-lg leading-tight">{text}</p>}
      <div className={`flex gap-3 ${text ? '' : 'flex-1'}`}>{children}</div>
    </div>
  )
}
