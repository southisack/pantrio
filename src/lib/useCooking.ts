'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { allLines, prepGroups, prepKeys, resolveStepNeeds, stepLines } from '@/src/lib/stepNeeds'
import type { PrepGroup, Recipe, StepLine, StepNeedEntry } from '@/src/types'
import stepNeedsData from '@/data/step-needs.json'

const stepNeedsFile = stepNeedsData as Record<string, unknown>

export type CookingPlace = 'prep' | number | 'done'
// Where a cook who stepped away stopped: a step, or Prep when they had not left it for a step.
export type KeptPlace = 'prep' | number

// The cooking part of the address. The page adds its view and picks around it.
export interface CookingQuery {
  recipe: string
  step?: string
  from?: number
  out?: string[]
}

// What this hook keeps in each history entry, beside the page's view and picks.
// reading: the entry shows a recipe being read, pushed when cooking started.
// cook: how many entries up from that reading entry this one is. overStep: Done, pushed over the last step.
export interface Marks {
  reading?: true
  cook?: number
  overStep?: true
}

interface Kept {
  id: string
  place: KeptPlace
  out: string[]
}

export interface Cooking {
  recipe: Recipe | null            // the recipe being cooked: a cooking page is showing
  place: CookingPlace | null
  from: number | null              // on Prep: the step the cook came from
  ticked: Set<string>
  isMapped: boolean
  groups: PrepGroup[]
  lines: StepLine[] | null         // the step on screen; null on an unmapped recipe
  allLines: StepLine[]
  kept: { recipe: Recipe; place: KeptPlace } | null   // cooked partway, while its recipe is being read
  isAsking: boolean
  start: (recipeId: string) => void
  startOver: () => void
  resume: () => void
  go: (place: CookingPlace) => void
  next: () => void
  tick: (key: string) => void
  stop: () => void
  close: () => void
  guard: (action: () => void) => void
  leave: () => void
  stay: () => void
  handlePop: () => boolean
}

// This hook's marks on the current history entry. The page keeps them when it rewrites the address.
export function readMarks(): Marks {
  const state: unknown = window.history.state
  if (typeof state !== 'object' || state === null) return {}
  const { reading, cook, overStep } = state as Record<string, unknown>
  return {
    ...(reading === true ? { reading: true } : {}),
    ...(typeof cook === 'number' ? { cook } : {}),
    ...(overStep === true ? { overStep: true } : {}),
  }
}

function placeFrom(step: string, total: number): CookingPlace {
  if (step === 'done') return 'done'
  if (step.trim() === '' || !Number.isFinite(Number(step))) return 'prep'
  return Math.min(Math.max(Math.trunc(Number(step)), 1), total)
}

// Cooking mode, kept in the address (?recipe=…&step=2&from=…&out=…) so a reload, an unlock or a trip to another app
// comes back to the same page. Called once, from the home page.
// urlFor builds an address from the page's view and picks plus this query; pageState is the page's own history state.
export function useCooking({ recipes, urlFor, pageState }: {
  recipes: Recipe[]
  urlFor: (query: CookingQuery | null) => string
  pageState: () => Record<string, unknown>
}): Cooking {
  const params = useSearchParams()
  const recipeParam = recipes.find(candidate => candidate.id === params.get('recipe')) ?? null
  const stepParam = params.get('step')
  const recipe = recipeParam && stepParam !== null ? recipeParam : null
  const total = recipe?.steps.length ?? 0
  const place: CookingPlace | null = recipe && stepParam !== null ? placeFrom(stepParam, total) : null
  const fromParam = Number(params.get('from'))
  const from = place === 'prep' && Number.isInteger(fromParam) && fromParam >= 1 && fromParam <= total ? fromParam : null

  const steps = useMemo<StepNeedEntry[][] | null>(
    () => (recipe ? resolveStepNeeds(recipe, stepNeedsFile[recipe.id]) : null),
    [recipe],
  )
  const groups = useMemo(() => (recipe ? prepGroups(recipe, steps) : []), [recipe, steps])
  const outParam = params.get('out') ?? ''
  const ticked = useMemo(() => {
    const known = prepKeys(groups)
    return new Set(outParam.split(',').filter(key => known.has(key)))
  }, [outParam, groups])

  // Kept in refs as well as state: the back button's handler runs before the page redraws.
  const [kept, setKeptState] = useState<Kept | null>(null)
  const keptRef = useRef<Kept | null>(null)
  const [asking, setAskingState] = useState<{ action: () => void } | null>(null)
  const askingRef = useRef<{ action: () => void } | null>(null)
  const afterPop = useRef<(() => void) | null>(null)
  const isCookingRef = useRef(false)
  isCookingRef.current = recipe !== null

  function setKept(value: Kept | null) {
    keptRef.current = value
    setKeptState(value)
  }
  function setAsking(value: { action: () => void } | null) {
    askingRef.current = value
    setAskingState(value)
  }

  // Remember where the cook is, so the recipe can offer "Back to step N" once they step away. Done forgets it.
  const tickedKey = [...ticked].join(',')
  useEffect(() => {
    if (!recipe || place === null) return
    if (place === 'done') { setKept(null); return }
    setKept({ id: recipe.id, place: place === 'prep' ? from ?? 'prep' : place, out: tickedKey ? tickedKey.split(',') : [] })
  }, [recipe, place, from, tickedKey])

  function write(query: CookingQuery | null, push: boolean, marks: Marks) {
    const state = { ...pageState(), ...marks }
    if (push) window.history.pushState(state, '', urlFor(query))
    else window.history.replaceState(state, '', urlFor(query))
  }

  function queryFor(recipeId: string, to: CookingPlace, out: string[], fromStep: number | null = null): CookingQuery {
    return { recipe: recipeId, step: String(to), ...(fromStep ? { from: fromStep } : {}), ...(out.length > 0 ? { out } : {}) }
  }

  // Back to the recipe being read: down the history if this hook put the reading entry there, else in place.
  function showRecipe(recipeId: string) {
    const { cook } = readMarks()
    if (cook) window.history.go(-cook)
    else write({ recipe: recipeId }, false, { reading: true })
  }

  function start(recipeId: string) {
    setAsking(null)
    setKept(null)
    if (new URLSearchParams(window.location.search).get('recipe') !== recipeId) write({ recipe: recipeId }, true, { reading: true })
    write(queryFor(recipeId, 'prep', []), true, { cook: 1 })
  }

  function startOver() {
    setAsking(null)
    const current = keptRef.current?.id ?? recipe?.id
    if (!current) return
    if (place === 'done' && readMarks().overStep) {
      // Off Done first, so the back button from Prep still leads to the recipe.
      afterPop.current = () => write(queryFor(current, 'prep', []), false, readMarks())
      window.history.back()
      return
    }
    if (place !== null) write(queryFor(current, 'prep', []), false, readMarks())
    else write(queryFor(current, 'prep', []), true, { cook: 1 })
  }

  function resume() {
    setAsking(null)
    const stopped = keptRef.current
    if (stopped) write(queryFor(stopped.id, stopped.place, stopped.out), true, { cook: 1 })
  }

  function go(to: CookingPlace) {
    if (!recipe || place === null || to === place) return
    const out = [...ticked]
    if (to === 'done') {
      const { cook } = readMarks()
      write(queryFor(recipe.id, 'done', out), true, { ...(cook ? { cook: cook + 1 } : {}), overStep: true })
      return
    }
    if (place === 'done' && readMarks().overStep) {
      afterPop.current = () => write(queryFor(recipe.id, to, out), false, readMarks())
      window.history.back()
      return
    }
    const cameFrom = to === 'prep' ? (typeof place === 'number' ? place : from) : null
    write(queryFor(recipe.id, to, out, cameFrom), false, readMarks())
  }

  function next() {
    if (place === 'prep') go(from ?? 1)
    else if (typeof place === 'number') go(place < total ? place + 1 : 'done')
  }

  function back() {
    if (place === 'done') go(total)
    else if (typeof place === 'number') go(place > 1 ? place - 1 : 'prep')
  }

  function tick(key: string) {
    if (!recipe || place === null) return
    const out = new Set(ticked)
    if (!out.delete(key)) out.add(key)
    write(queryFor(recipe.id, place, [...out], from), false, readMarks())
  }

  // ×, Escape: back to the recipe, which offers to come back here. From Done, the cooking is over.
  function stop() {
    if (!recipe) return
    if (place === 'done') setKept(null)
    showRecipe(recipe.id)
  }

  function close() {
    if (!recipe) return
    setKept(null)
    showRecipe(recipe.id)
  }

  // Anything that would leave a recipe cooked partway asks first.
  function guard(action: () => void) {
    if (keptRef.current) setAsking({ action })
    else action()
  }

  function leave() {
    const pending = askingRef.current
    setAsking(null)
    setKept(null)
    pending?.action()
  }

  function stay() {
    setAsking(null)
    if (!isCookingRef.current) resume()
  }

  // Called by the page's popstate handler first. True: handled here, the page leaves its state alone.
  function handlePop(): boolean {
    if (afterPop.current) {
      const run = afterPop.current
      afterPop.current = null
      run()
      return true
    }
    const stopped = keptRef.current
    const goingTo = new URLSearchParams(window.location.search).get('recipe')
    if (!stopped || goingTo === stopped.id) return false
    if (askingRef.current) {
      // Back while asking means Leave.
      setAsking(null)
      setKept(null)
      return false
    }
    // Leaving a cooking page with no reading entry under it: show the recipe, like ×.
    // Leaving the recipe itself: stay on it and ask.
    if (!isCookingRef.current) setAsking({ action: () => window.history.back() })
    write({ recipe: stopped.id }, true, { reading: true })
    return true
  }

  // Arrow keys move between pages; Escape stops cooking. Not while the bar is asking.
  const keys = useRef({ next, back, stop })
  keys.current = { next, back, stop }
  const isCooking = recipe !== null
  useEffect(() => {
    if (!isCooking) return
    function onKey(event: KeyboardEvent) {
      if (askingRef.current || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.key === 'ArrowRight') { event.preventDefault(); keys.current.next() }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); keys.current.back() }
      else if (event.key === 'Escape') keys.current.stop()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isCooking])

  const keptRecipe = kept ? recipes.find(candidate => candidate.id === kept.id) ?? null : null
  return {
    recipe,
    place,
    from,
    ticked,
    isMapped: steps !== null,
    groups,
    lines: recipe && steps && typeof place === 'number' ? stepLines(recipe, steps, place - 1) : null,
    allLines: recipe ? allLines(recipe) : [],
    kept: kept && keptRecipe ? { recipe: keptRecipe, place: kept.place } : null,
    isAsking: asking !== null && kept !== null,
    start, startOver, resume, go, next, tick, stop, close, guard, leave, stay, handlePop,
  }
}
