'use client'

import { useState, useMemo, useEffect, useRef, Suspense, type ReactNode } from 'react'
import { useSearchParams } from 'next/navigation'
import { CookingScreen } from '@/src/components/CookingScreen'
import { IngredientMenu } from '@/src/components/IngredientMenu'
import { OrderCard } from '@/src/components/OrderCard'
import { RecipeBar } from '@/src/components/RecipeBar'
import { RecipeCarousel } from '@/src/components/RecipeCarousel'
import { RecipeDetail } from '@/src/components/RecipeDetail'
import { RecipePanel } from '@/src/components/RecipePanel'
import { RecipeList } from '@/src/components/RecipeList'
import { FEATURED_RECIPE_IDS } from '@/src/lib/ingredients'
import { recipeMatchesPick } from '@/src/lib/matchRecipes'
import { readMarks, useCooking, type CookingQuery } from '@/src/lib/useCooking'
import { useIsDesktop } from '@/src/lib/useIsDesktop'
import type { Recipe } from '@/src/types'
import recipesData from '@/data/recipes.json'

const recipes = recipesData as Recipe[]
const featuredRecipes = FEATURED_RECIPE_IDS.flatMap(id => recipes.filter(recipe => recipe.id === id))
type View = 'picker' | 'results'
type Phase = 'idle' | 'intro' | 'leaving' | 'entering'

const LEAVE_MS = 520
const ENTER_MS = 1300
const INTRO_MS = 1300

// Every address the page writes comes from here: the view and picks, then the cooking part, so no write drops the step.
function buildUrl(view: View, selected: Set<string>, cooking: CookingQuery | null): string {
  const parts: string[] = []
  if (selected.size > 0) parts.push(`ingredients=${encodeURIComponent([...selected].join(','))}`)
  else if (view === 'results') parts.push('view=results')
  if (cooking) {
    parts.push(`recipe=${encodeURIComponent(cooking.recipe)}`)
    if (cooking.step) parts.push(`step=${encodeURIComponent(cooking.step)}`)
    if (cooking.from) parts.push(`from=${cooking.from}`)
    if (cooking.out && cooking.out.length > 0) parts.push(`out=${cooking.out.map(encodeURIComponent).join(',')}`)
  }
  return parts.length > 0 ? `/?${parts.join('&')}` : '/'
}

// The recipe named in the address, if it is a real one.
function recipeInAddress(): string | null {
  const id = new URLSearchParams(window.location.search).get('recipe')
  return recipes.some(recipe => recipe.id === id) ? id : null
}

// The cooking part of the address as it stands (a cooking page, or the recipe it was started from),
// kept when the page rewrites the rest.
function cookingInAddress(): CookingQuery | null {
  const query = new URLSearchParams(window.location.search)
  const recipe = recipeInAddress()
  const step = query.get('step')
  if (!recipe) return null
  if (step === null) return { recipe }
  const from = Number(query.get('from'))
  const out = (query.get('out') ?? '').split(',').filter(Boolean)
  return { recipe, step, ...(Number.isInteger(from) && from > 0 ? { from } : {}), ...(out.length > 0 ? { out } : {}) }
}

// A recipe sheet: the recipe scrolls, its bar stays at the foot. Closing goes through guard, which may ask first.
function RecipeModal({ recipe, footer, onClose, guard }: {
  recipe: Recipe
  footer: ReactNode
  onClose: () => void
  guard: (action: () => void) => void
}) {
  const [closing, setClosing] = useState(false)
  const latest = useRef({ onClose, guard })
  latest.current = { onClose, guard }

  function handleClose() {
    latest.current.guard(() => {
      setClosing(true)
      setTimeout(latest.current.onClose, 175)
    })
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') handleClose() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" onClick={handleClose}>
      <div className={`absolute inset-0 bg-black/80 backdrop-blur-sm ${closing ? 'animate-fade-out' : 'animate-fade-in'}`} />
      <div
        className={`relative flex flex-col bg-white text-black border-2 border-black rounded-t-card sm:rounded-card overflow-hidden w-full sm:max-w-xl max-h-[92vh] ${closing ? 'animate-modal-out' : 'animate-modal-in'}`}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex-1 min-h-0 overflow-y-auto">
          <RecipeDetail
            recipe={recipe}
            variant="modal"
            onClose={handleClose}
          />
        </div>
        {footer}
      </div>
    </div>
  )
}

export default function HomePage() {
  return (
    <Suspense>
      <HomePageInner />
    </Suspense>
  )
}

function HomePageInner() {
  const searchParams = useSearchParams()
  const isDesktop = useIsDesktop()

  // A recipe in the address on load opens it. With a step it opens cooking, in the view it was cooked in.
  const recipeOnLoad = recipes.some(recipe => recipe.id === searchParams.get('recipe')) ? searchParams.get('recipe') : null
  const isCookingOnLoad = recipeOnLoad !== null && searchParams.get('step') !== null

  const [view, setView] = useState<View>(() => {
    if (searchParams.get('ingredients')) return 'results'
    if (isCookingOnLoad && searchParams.get('view') === 'results') return 'results'
    return 'picker'
  })

  const [selected, setSelected] = useState<Set<string>>(() => {
    const param = searchParams.get('ingredients')
    return param ? new Set(param.split(',').filter(Boolean)) : new Set()
  })

  const [expandedRecipeId, setExpandedRecipeId] = useState<string | null>(recipeOnLoad)

  const cooking = useCooking({
    recipes,
    urlFor: query => buildUrl(view, selected, query),
    pageState: () => ({ view, selected: [...selected] }),
  })
  const cookingRef = useRef(cooking)
  cookingRef.current = cooking
  const cookedRecipe = cooking.recipe
  const isCookedPartway = cookedRecipe !== null || cooking.kept !== null

  // Starting a recipe the desktop panel showed without it being picked picks it.
  useEffect(() => {
    if (cookedRecipe) setExpandedRecipeId(cookedRecipe.id)
  }, [cookedRecipe])

  // 'leaving': the current view's rows slip out. 'entering': the next view mounts and its rows rise in.
  // 'intro': first load, rows rise in without the panel color fade.
  const [phase, setPhase] = useState<Phase>('intro')
  const transitionId = useRef(0)

  useEffect(() => {
    const timer = window.setTimeout(() => setPhase(current => (current === 'intro' ? 'idle' : current)), INTRO_MS)
    return () => window.clearTimeout(timer)
  }, [])

  function runTransition(applyChange: () => void) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion) {
      applyChange()
      return
    }
    const id = ++transitionId.current
    setPhase('leaving')
    window.setTimeout(() => {
      if (id !== transitionId.current) return
      applyChange()
      setPhase('entering')
      window.setTimeout(() => {
        if (id === transitionId.current) setPhase('idle')
      }, ENTER_MS)
    }, LEAVE_MS)
  }

  function navigateTo(newView: View) {
    let url = '/'
    if (newView === 'results') {
      url = selected.size > 0 ? `/?ingredients=${encodeURIComponent([...selected].join(','))}` : '/?view=results'
    }
    window.history.pushState({ view: newView, selected: [...selected] }, '', url)
    runTransition(() => {
      setView(newView)
      setExpandedRecipeId(null)
    })
  }

  // Keeps the cooking part of the address (and its history marks), so a reload on a cooking page stays there.
  useEffect(() => {
    window.history.replaceState({ view, selected: [...selected], ...readMarks() }, '', buildUrl(view, selected, cookingInAddress()))
  }, [selected])

  // Takes the recipe out of the address, when the page moves off it without going back.
  function dropRecipeFromAddress() {
    if (recipeInAddress()) window.history.replaceState({ view, selected: [...selected] }, '', buildUrl(view, selected, null))
  }

  // The back button: cooking decides first (it may ask before leaving a recipe), then the view, picks and recipe follow the address.
  useEffect(() => {
    function handlePop(e: PopStateEvent) {
      if (cookingRef.current.handlePop()) return
      if (e.state?.view === 'picker' || e.state?.view === 'results') {
        setView(e.state.view)
        setSelected(new Set(e.state.selected))
      } else if (!e.state) {
        setView('picker')
      }
      setExpandedRecipeId(recipeInAddress())
    }
    window.addEventListener('popstate', handlePop)
    return () => window.removeEventListener('popstate', handlePop)
  }, [])

  function toggle(ingredient: string) {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(ingredient)) next.delete(ingredient)
      else next.add(ingredient)
      return next
    })
  }

  // A recipe shows up if it matches any of the picks.
  const displayedRecipes = useMemo(() => {
    if (selected.size === 0) return recipes
    return recipes.filter(recipe => [...selected].some(pick => recipeMatchesPick(recipe, pick)))
  }, [selected])

  function resetToStart() {
    runTransition(() => {
      setSelected(new Set())
      setView('picker')
      setExpandedRecipeId(null)
      window.history.replaceState({ view: 'picker', selected: [] }, '', '/')
    })
  }

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [view])

  const expandedRecipe = recipes.find(recipe => recipe.id === expandedRecipeId) ?? null
  const showsPanel = view === 'results' && isDesktop
  // On desktop the right panel always shows a recipe: the picked one if it is still in the list, else the first.
  // A recipe being cooked, or cooked partway, stays in the panel even if the list no longer holds it.
  const keptRecipe = cooking.kept?.recipe.id === expandedRecipeId ? cooking.kept?.recipe ?? null : null
  const panelRecipe = showsPanel
    ? cookedRecipe ?? displayedRecipes.find(recipe => recipe.id === expandedRecipeId) ?? keptRecipe ?? displayedRecipes[0] ?? null
    : null
  const cooksInPanel = showsPanel && cookedRecipe !== null
  const showsModal = expandedRecipe !== null && !showsPanel && cookedRecipe === null

  // Picking a recipe in the list. Picking the one being cooked does nothing; picking another while cooking asks first.
  function selectRecipe(recipeId: string) {
    if (recipeId === cookedRecipe?.id || recipeId === cooking.kept?.recipe.id) return
    cooking.guard(() => {
      dropRecipeFromAddress()
      setExpandedRecipeId(recipeId)
    })
  }

  function goBackToMenu() {
    cooking.guard(() => {
      dropRecipeFromAddress()
      resetToStart()
    })
  }

  // Closing the sheet. If cooking put the recipe in the address, going back takes it out again.
  function closeRecipe() {
    if (recipeInAddress() && readMarks().reading) {
      window.history.back()
      return
    }
    dropRecipeFromAddress()
    setExpandedRecipeId(null)
  }

  // Up/down arrows step through the recipe list while the side panel is showing, unless a recipe is cooked partway.
  const panelRecipeId = panelRecipe?.id ?? null
  useEffect(() => {
    if (!showsPanel) return
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
      if (isCookedPartway) return
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.target instanceof Element && event.target.closest('input, textarea, select, [contenteditable="true"]')) return
      const currentIndex = displayedRecipes.findIndex(recipe => recipe.id === panelRecipeId)
      const nextRecipe = displayedRecipes[currentIndex + (event.key === 'ArrowDown' ? 1 : -1)]
      event.preventDefault()
      if (nextRecipe) setExpandedRecipeId(nextRecipe.id)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [showsPanel, displayedRecipes, panelRecipeId, isCookedPartway])

  return (
    <>
      <main data-phase={phase}>
        {view === 'picker' ? (
          <div className="min-h-screen flex flex-col lg:flex-row lg:h-screen lg:overflow-hidden [html:has(&)]:bg-white">

            <div className="cascade-bg-to-yellow min-w-0 flex flex-col px-4 pt-11 pb-8 bg-yellow text-black lg:flex-none lg:w-panel lg:min-w-panel lg:h-screen lg:overflow-y-auto lg:pl-14 lg:pr-11 lg:pb-panel-bottom lg:border-r-2 lg:border-black">
              <h1 className="cascade-item cascade-up cascade-d0 mb-hero-gap max-w-lede font-ui font-semibold text-6xl leading-none tracking-tight lg:text-hero">
                What are you working with?
              </h1>
              <p className="cascade-item cascade-up cascade-d1 max-w-lede font-ui text-2xl leading-tight">
                Pick your main ingredient. We'll surface recipes that actually make sense with what you've got.
              </p>
              <RecipeCarousel recipes={featuredRecipes} onOpen={setExpandedRecipeId} />
            </div>

            <IngredientMenu
              selected={selected}
              onToggle={toggle}
              footer={<OrderCard chosen={[...selected]} onSubmit={() => navigateTo('results')} />}
            />

          </div>
        ) : (
          <div className="min-h-screen flex flex-col lg:flex-row lg:h-screen lg:overflow-hidden bg-yellow text-black">

            <div className="cascade-bg-to-yellow min-w-0 bg-yellow lg:order-2 lg:flex-1 lg:h-screen lg:flex lg:flex-col">
              {cooksInPanel ? <CookingScreen cooking={cooking} inPanel /> : (
                <>
                  <div data-panel-scroll className="min-w-0 px-4 pt-11 pb-8 lg:flex-1 lg:min-h-0 lg:overflow-y-auto lg:px-14 lg:pb-16">
                    <div className="lg:hidden">
                      <button
                        onClick={goBackToMenu}
                        className="cascade-item cascade-d0 mb-10 font-mono font-bold text-label uppercase text-left hover:opacity-70 transition-opacity"
                      >
                        ← Ingredients
                      </button>
                      <h1 className="cascade-item cascade-d1 mb-hero-gap max-w-lede font-ui font-semibold text-6xl leading-none tracking-tight">
                        Not bad, actually.
                      </h1>
                      <p className="cascade-item cascade-d2 max-w-lede font-ui text-2xl leading-tight">
                        Toggle ingredients to narrow things down. Or just cook everything.
                      </p>
                    </div>

                    {panelRecipe && (
                      <RecipePanel
                        recipe={panelRecipe}
                        index={displayedRecipes.findIndex(recipe => recipe.id === panelRecipe.id)}
                        canAnimate={phase === 'idle'}
                      />
                    )}
                  </div>
                  {panelRecipe && <RecipeBar recipe={panelRecipe} cooking={cooking} />}
                </>
              )}
            </div>

            <RecipeList
              recipes={displayedRecipes}
              activeId={panelRecipe?.id ?? null}
              onSelect={selectRecipe}
              onBack={goBackToMenu}
            />

          </div>
        )}
      </main>

      {showsModal && expandedRecipe && (
        <RecipeModal
          recipe={expandedRecipe}
          footer={<RecipeBar recipe={expandedRecipe} cooking={cooking} />}
          onClose={closeRecipe}
          guard={cooking.guard}
        />
      )}

      {cookedRecipe && !cooksInPanel && <CookingScreen cooking={cooking} inPanel={false} />}
    </>
  )
}
