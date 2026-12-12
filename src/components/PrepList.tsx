import { TickCircle } from '@/src/components/TickCircle'
import type { PrepGroup } from '@/src/types'

// Prep: get everything out before step 1, ticking it off, grouped by the step that first needs it.
export function PrepList({ groups, ticked, isMapped, onTick }: {
  groups: PrepGroup[]
  ticked: Set<string>
  isMapped: boolean
  onTick: (key: string) => void
}) {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-8 lg:px-14">
      <h2 className="pt-8 pl-hero-gap text-balance font-ui font-semibold text-6xl leading-none tracking-tight lg:text-hero">First, get it all out.</h2>
      <p className="mt-4 mb-10 pl-hero-gap font-ui text-2xl leading-tight">
        {isMapped ? 'Measure it, chop it, tick it off.' : "This recipe doesn't say which step needs what, so here's all of it."}
      </p>
      <div className="max-w-recipe flex flex-col bg-white border-2 border-black rounded-card px-6 pt-6 pb-4 lg:pt-8">
        {groups.map(group => (
          <section key={group.title}>
            <h3 className="py-2 border-y-2 border-black font-mono font-bold text-label leading-none uppercase">{group.title}</h3>
            <div className="-mx-3 pt-3 pb-5">
              {group.rows.map(row => {
                const isOut = ticked.has(row.key)
                return (
                  <button
                    key={row.key}
                    onClick={() => onTick(row.key)}
                    aria-pressed={isOut}
                    className="w-full min-h-16 flex items-center gap-4 px-3 py-2 my-0.5 rounded-lg text-left transition-colors duration-150 lg:hover:bg-yellow"
                  >
                    <TickCircle isOut={isOut} />
                    <span className="flex-1 min-w-0">
                      <span className={`block font-display text-2xl leading-tight decoration-2 ${isOut ? 'line-through' : ''}`}>{row.name}</span>
                      {row.detail && <span className="block font-ui font-semibold text-base leading-tight">{row.detail}</span>}
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
