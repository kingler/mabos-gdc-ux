import { createServerFn } from '@tanstack/react-start'
import { generateGoalsFromBmc } from './generate-goals'
import { decomposeGoal } from './decompose-goal'

// ─── Decompose all: full pipeline from BMC to actions ──────────────────────

interface DecomposeAllResult {
  categoriesCreated: number
  goalsCreated: number
  subGoalsCreated: number
  plansCreated: number
  tasksCreated: number
  actionsCreated: number
  summary: string
  categories: Array<{ name: string; goalCount: number }>
}

export const decomposeAllGoals = createServerFn({ method: 'POST' })
  .handler(async (): Promise<DecomposeAllResult> => {
    const result: DecomposeAllResult = {
      categoriesCreated: 0,
      goalsCreated: 0,
      subGoalsCreated: 0,
      plansCreated: 0,
      tasksCreated: 0,
      actionsCreated: 0,
      summary: '',
      categories: [],
    }

    // Stage 1: Generate categories and top-level goals from BMC
    const genResult = await generateGoalsFromBmc()

    result.categoriesCreated = genResult.categories.length
    result.goalsCreated = genResult.goals.length

    // Build category goal counts
    const categoryGoalCounts = new Map<string, number>()
    const categoryNames = new Map<string, string>()
    for (const cat of genResult.categories) {
      categoryGoalCounts.set(cat.id, 0)
      categoryNames.set(cat.id, cat.name)
    }
    for (const goal of genResult.goals) {
      const count = categoryGoalCounts.get(goal.categoryId) || 0
      categoryGoalCounts.set(goal.categoryId, count + 1)
    }

    // Stage 2: Decompose each top-level goal
    const errors: string[] = []

    for (const goal of genResult.goals) {
      try {
        const decomposed = await decomposeGoal({ goalId: goal.id })

        result.subGoalsCreated += decomposed.subGoals.length
        result.plansCreated += decomposed.plans.length
        result.tasksCreated += decomposed.tasks.length
        result.actionsCreated += decomposed.actions.length
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error'
        errors.push(`Failed to decompose ${goal.code}: ${msg}`)
        console.warn(`Failed to decompose goal ${goal.code}:`, err)
      }
    }

    // Build category summary
    result.categories = genResult.categories.map((cat) => ({
      name: cat.name,
      goalCount: categoryGoalCounts.get(cat.id) || 0,
    }))

    // Build summary
    const parts = [
      `Generated ${result.categoriesCreated} categories, ${result.goalsCreated} top-level goals, ${result.subGoalsCreated} sub-goals, ${result.plansCreated} plans, ${result.tasksCreated} tasks, and ${result.actionsCreated} actions.`,
    ]

    if (errors.length > 0) {
      parts.push(`${errors.length} goal(s) had errors during decomposition.`)
    }

    result.summary = parts.join(' ')

    return result
  })
