import type { StepLine } from '@/src/types'

// What a step uses, right under what to do, below a yellow rule. Amounts share a column so each one sits beside its food.
// A line with no plain amount ("the rest of the salt, 1 tsp in all") runs across both columns.
// label: a line above the list, for a recipe that does not say which step uses what.
export function StepNeedsList({ lines, label }: { lines: StepLine[]; label?: string }) {
  return (
    <div className="max-w-recipe mt-10 pt-8 border-t-2 border-yellow [@media(max-height:700px)]:mt-4 [@media(max-height:700px)]:pt-3">
      {label && <p className="mb-4 [@media(max-height:700px)]:mb-2 font-mono font-bold text-label uppercase">{label}</p>}
      <ul className="flex flex-col gap-1 font-ui text-lg leading-snug [@media(max-height:700px)]:gap-0.5 md:text-2xl lg:text-xl">
        {lines.map(line => (
          <li key={line.key} className="flex gap-4">
            {line.amount !== null && <span className="flex-none w-32 font-semibold md:w-48">{line.amount}</span>}
            <span className="flex-1 min-w-0">{line.text}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
