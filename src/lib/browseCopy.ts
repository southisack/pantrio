// The words on the landing menu and results that depend on counts and names (TASTE.md § Copy Voice, context/VOICE.md).
import { SIDES } from '@/src/lib/ingredients'

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve']
const TEENS: Record<number, string> = { 13: 'Thirteen', 14: 'Fourteen', 15: 'Fifteen', 16: 'Sixteen', 17: 'Seventeen', 18: 'Eighteen', 19: 'Nineteen' }
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

// "Ten", "Twenty-nine": counts read as words in results lines.
export function countWord(n: number): string {
  if (n < WORDS.length) return WORDS[n]
  if (TEENS[n]) return TEENS[n]
  if (n >= 100) return String(n)
  const tens = TENS[Math.floor(n / 10)]
  return n % 10 === 0 ? tens : `${tens}-${WORDS[n % 10].toLowerCase()}`
}

// A pick as it reads mid-sentence after "With": "sides" reads "the sides".
export function pickName(pick: string): string {
  return pick === SIDES ? 'the sides' : pick
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// "a or b", "a, b or c". No serial comma.
function listWith(words: string[], joiner: 'and' | 'or'): string {
  if (words.length < 2) return words.join('')
  return `${words.slice(0, -1).join(', ')} ${joiner} ${words[words.length - 1]}`
}

// The line under "Korean, tonight." when only a cuisine is picked.
export function cuisineResultsLine(n: number): string {
  if (n === 1) return 'Just the one. Make it count.'
  if (n <= 3) return `${countWord(n)} in the book. Short list, easy choice.`
  return `${countWord(n)} in the book. Plenty to argue about.`
}

// "With beef or rice. Three in the book." Zero only happens on a hand-typed address: "With pasta. None in the book."
export function withPicksLine(picks: string[], n: number): string {
  const count = n === 0 ? 'None' : countWord(n)
  return `With ${listWith(picks.map(pickName), 'or')}. ${count} in the book.`
}

// An ingredient was tapped that the picked cuisine has none of: "Korean is out. The book has no Korean pasta."
export function cuisineDroppedLine(cuisineName: string, ingredient: string): string {
  return `${cuisineName} is out. The book has no ${cuisineName} ${ingredient}.`
}

// What a screen reader hears on a crossed-out row.
export function crossedOutIngredientName(ingredient: string, cuisineName: string): string {
  return `${capitalise(ingredient)}, none in ${cuisineName}. Picking it drops ${cuisineName}.`
}

export function crossedOutCuisineName(cuisineName: string): string {
  return `${cuisineName}, none with what you picked. Picking it drops those.`
}

// A cuisine was tapped that never uses some picks: "Fish and rice are out. The book has no Greek fish or rice."
export function picksDroppedLine(cuisineName: string, dropped: string[]): string {
  const isPlural = dropped.length > 1 || dropped[0] === SIDES
  return `${capitalise(listWith(dropped, 'and'))} ${isPlural ? 'are' : 'is'} out. The book has no ${cuisineName} ${listWith(dropped, 'or')}.`
}
