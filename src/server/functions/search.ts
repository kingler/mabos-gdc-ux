import { createServerFn } from '@tanstack/react-start'
import { db } from '../db'
import { goals, plans, tasks, actions, categories, projects } from '../db/schema'
import { like } from 'drizzle-orm'

// ─── Search result type ─────────────────────────────────────────────────────

export interface SearchResult {
  entityType: 'goal' | 'plan' | 'task' | 'action' | 'category' | 'project'
  id: string
  code: string
  label: string // statement for goals, name for others
  priority?: string
}

// ─── Search across all entity types ─────────────────────────────────────────

export const searchEntities = createServerFn({ method: 'GET' })
  .inputValidator((query: string) => query)
  .handler(async ({ data: query }): Promise<SearchResult[]> => {
    if (!query || query.length < 2) return []

    const q = `%${query}%`
    const results: SearchResult[] = []

    // Search goals (code, statement)
    const matchedGoals = await db
      .select({
        id: goals.id,
        code: goals.code,
        statement: goals.statement,
        priority: goals.priority,
      })
      .from(goals)
      .where(like(goals.code, q))
      .limit(10)

    const matchedGoalsByStatement = await db
      .select({
        id: goals.id,
        code: goals.code,
        statement: goals.statement,
        priority: goals.priority,
      })
      .from(goals)
      .where(like(goals.statement, q))
      .limit(10)

    const goalIds = new Set<string>()
    for (const g of [...matchedGoals, ...matchedGoalsByStatement]) {
      if (!goalIds.has(g.id)) {
        goalIds.add(g.id)
        results.push({
          entityType: 'goal',
          id: g.id,
          code: g.code,
          label: g.statement,
          priority: g.priority,
        })
      }
    }

    // Search plans (code, name)
    const matchedPlans = await db
      .select({ id: plans.id, code: plans.code, name: plans.name })
      .from(plans)
      .where(like(plans.code, q))
      .limit(10)

    const matchedPlansByName = await db
      .select({ id: plans.id, code: plans.code, name: plans.name })
      .from(plans)
      .where(like(plans.name, q))
      .limit(10)

    const planIds = new Set<string>()
    for (const p of [...matchedPlans, ...matchedPlansByName]) {
      if (!planIds.has(p.id)) {
        planIds.add(p.id)
        results.push({
          entityType: 'plan',
          id: p.id,
          code: p.code,
          label: p.name,
        })
      }
    }

    // Search tasks (code, name)
    const matchedTasks = await db
      .select({ id: tasks.id, code: tasks.code, name: tasks.name })
      .from(tasks)
      .where(like(tasks.code, q))
      .limit(10)

    const matchedTasksByName = await db
      .select({ id: tasks.id, code: tasks.code, name: tasks.name })
      .from(tasks)
      .where(like(tasks.name, q))
      .limit(10)

    const taskIds = new Set<string>()
    for (const t of [...matchedTasks, ...matchedTasksByName]) {
      if (!taskIds.has(t.id)) {
        taskIds.add(t.id)
        results.push({
          entityType: 'task',
          id: t.id,
          code: t.code,
          label: t.name,
        })
      }
    }

    // Search actions (code, name)
    const matchedActions = await db
      .select({ id: actions.id, code: actions.code, name: actions.name })
      .from(actions)
      .where(like(actions.code, q))
      .limit(10)

    const matchedActionsByName = await db
      .select({ id: actions.id, code: actions.code, name: actions.name })
      .from(actions)
      .where(like(actions.name, q))
      .limit(10)

    const actionIds = new Set<string>()
    for (const a of [...matchedActions, ...matchedActionsByName]) {
      if (!actionIds.has(a.id)) {
        actionIds.add(a.id)
        results.push({
          entityType: 'action',
          id: a.id,
          code: a.code,
          label: a.name,
        })
      }
    }

    // Search categories (code, name)
    const matchedCategories = await db
      .select({ id: categories.id, code: categories.code, name: categories.name })
      .from(categories)
      .where(like(categories.code, q))
      .limit(10)

    const matchedCategoriesByName = await db
      .select({ id: categories.id, code: categories.code, name: categories.name })
      .from(categories)
      .where(like(categories.name, q))
      .limit(10)

    const categoryIds = new Set<string>()
    for (const c of [...matchedCategories, ...matchedCategoriesByName]) {
      if (!categoryIds.has(c.id)) {
        categoryIds.add(c.id)
        results.push({
          entityType: 'category',
          id: c.id,
          code: c.code,
          label: c.name,
        })
      }
    }

    // Search projects (code, name)
    const matchedProjects = await db
      .select({
        id: projects.id,
        code: projects.code,
        name: projects.name,
        priority: projects.priority,
      })
      .from(projects)
      .where(like(projects.code, q))
      .limit(10)

    const matchedProjectsByName = await db
      .select({
        id: projects.id,
        code: projects.code,
        name: projects.name,
        priority: projects.priority,
      })
      .from(projects)
      .where(like(projects.name, q))
      .limit(10)

    const projectIds = new Set<string>()
    for (const p of [...matchedProjects, ...matchedProjectsByName]) {
      if (!projectIds.has(p.id)) {
        projectIds.add(p.id)
        results.push({
          entityType: 'project',
          id: p.id,
          code: p.code,
          label: p.name,
          priority: p.priority ?? undefined,
        })
      }
    }

    // Sort: exact code matches first, then alphabetically
    const queryUpper = query.toUpperCase()
    results.sort((a, b) => {
      const aExact = a.code.toUpperCase() === queryUpper ? 0 : 1
      const bExact = b.code.toUpperCase() === queryUpper ? 0 : 1
      if (aExact !== bExact) return aExact - bExact

      const aStartsWith = a.code.toUpperCase().startsWith(queryUpper) ? 0 : 1
      const bStartsWith = b.code.toUpperCase().startsWith(queryUpper) ? 0 : 1
      if (aStartsWith !== bStartsWith) return aStartsWith - bStartsWith

      return a.code.localeCompare(b.code)
    })

    // Return max 20 results
    return results.slice(0, 20)
  })
