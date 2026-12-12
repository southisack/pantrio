import { StepNeedsList } from '@/src/components/StepNeedsList'
import type { StepLine } from '@/src/types'

// The instruction's size, by its length. Each size has one rule per kind of screen, and the rules never overlap:
// a phone, a short phone (under 700px tall), from 768px wide, and from 768px wide but under 800px tall.
// In the desktop panel the "wide" rules start at 1280px instead, so a narrow panel keeps the phone sizes,
// one size smaller under 800px tall.
const SCREEN_SIZES = [
  'text-4xl leading-tight [@media(max-width:767px)_and_(max-height:700px)]:text-3xl [@media(min-width:768px)_and_(min-height:801px)]:text-6xl [@media(min-width:768px)_and_(max-height:800px)]:text-4xl',
  'text-3xl leading-tight [@media(max-width:767px)_and_(max-height:700px)]:text-2xl [@media(min-width:768px)_and_(min-height:801px)]:text-4xl [@media(min-width:768px)_and_(max-height:800px)]:text-3xl',
  'text-2xl leading-tight [@media(min-width:768px)_and_(min-height:801px)]:text-4xl [@media(min-width:768px)_and_(max-height:800px)]:text-3xl',
  'text-2xl leading-tight [@media(min-width:768px)_and_(min-height:801px)]:text-3xl [@media(min-width:768px)_and_(max-height:800px)]:text-2xl',
]
const PANEL_SIZES = [
  'text-4xl leading-tight [@media(max-width:1279px)_and_(max-height:800px)]:text-3xl [@media(min-width:1280px)_and_(min-height:801px)]:text-6xl [@media(min-width:1280px)_and_(max-height:800px)]:text-4xl',
  'text-3xl leading-tight [@media(max-width:1279px)_and_(max-height:800px)]:text-2xl [@media(min-width:1280px)_and_(min-height:801px)]:text-4xl [@media(min-width:1280px)_and_(max-height:800px)]:text-3xl',
  'text-2xl leading-tight [@media(min-width:1280px)_and_(min-height:801px)]:text-4xl [@media(min-width:1280px)_and_(max-height:800px)]:text-3xl',
  'text-2xl leading-tight [@media(min-width:1280px)_and_(min-height:801px)]:text-3xl [@media(min-width:1280px)_and_(max-height:800px)]:text-2xl',
]

function sizeFor(instruction: string, inPanel: boolean): string {
  const tier = instruction.length < 100 ? 0 : instruction.length < 150 ? 1 : instruction.length < 220 ? 2 : 3
  return (inPanel ? PANEL_SIZES : SCREEN_SIZES)[tier]
}

// One step: its number, what to do, then what goes in. lines null: the recipe does not say, so it lists everything.
export function StepPage({ stepNumber, instruction, lines, allLines, inPanel }: {
  stepNumber: number
  instruction: string
  lines: StepLine[] | null
  allLines: StepLine[]
  inPanel: boolean
}) {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 pt-10 pb-8 [@media(max-height:700px)]:pt-4 animate-fade-up motion-reduce:animate-none lg:px-14">
      <h2 className="mb-6 [@media(max-height:700px)]:mb-4 font-mono font-bold text-lg leading-none uppercase">Step {stepNumber}</h2>
      <p className={`max-w-recipe font-ui font-semibold tracking-tight ${sizeFor(instruction, inPanel)}`}>{instruction}</p>
      {lines && lines.length > 0 && <StepNeedsList lines={lines} />}
      {lines && lines.length === 0 && <p className="mt-8 font-mono font-bold text-label uppercase">Nothing new goes in</p>}
      {!lines && <StepNeedsList lines={allLines} label="The recipe doesn't say what goes in here. All of it:" />}
    </div>
  )
}
