import { CheckMark } from '@/src/components/CheckMark'

// An empty circle that fills black with a yellow check once the ingredient is out.
export function TickCircle({ isOut }: { isOut: boolean }) {
  return (
    <span aria-hidden="true" className={`flex-none w-9 h-9 flex items-center justify-center border-2 border-black rounded-full ${isOut ? 'bg-black text-yellow' : ''}`}>
      {isOut && <CheckMark />}
    </span>
  )
}
