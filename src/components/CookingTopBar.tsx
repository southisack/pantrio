// The recipe's name and the way out, above every cooking page.
// isInset lines the name up with "For step 1" in the Prep card.
export function CookingTopBar({ name, isInset, onStop }: { name: string; isInset: boolean; onStop: () => void }) {
  return (
    <header className="flex-none h-14 pl-4 pr-2 flex items-center gap-2 lg:h-20 lg:pl-14 lg:pr-10">
      <p className={`flex-1 min-w-0 truncate font-mono font-bold text-label uppercase ${isInset ? 'pl-hero-gap' : ''}`}>{name}</p>
      <button
        onClick={onStop}
        aria-label="Stop cooking"
        className="flex-none w-11 h-11 flex items-center justify-center pb-0.5 border-2 border-current rounded-full font-semibold text-2xl leading-none"
      >
        ×
      </button>
    </header>
  )
}
