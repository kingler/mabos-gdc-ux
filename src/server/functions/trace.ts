import { createServerFn } from '@tanstack/react-start'
import { db } from '../db'
import { missions, categories, goals, plans, tasks, actions } from '../db/schema'
import { eq } from 'drizzle-orm'

export interface TraceNode {
  icon: string
  code: string
  label: string
  type: string
}

// ─── Trace entity lineage from any entity up to mission ─────────────────────

export const traceEntity = createServerFn({ method: 'GET' })
  .inputValidator((input: { entityType: string; entityId: string }) => input)
  .handler(async ({ data }): Promise<TraceNode[]> => {
    const nodes: TraceNode[] = []

    try {
      if (data.entityType === 'action') {
        const action = await db.query.actions.findFirst({
          where: eq(actions.id, data.entityId),
        })
        if (!action) return []
        nodes.unshift({
          icon: '\u26A1',
          code: action.code,
          label: action.name,
          type: 'action',
        })
        // Continue up to task
        const task = await db.query.tasks.findFirst({
          where: eq(tasks.id, action.taskId),
        })
        if (task) {
          nodes.unshift({
            icon: '\u2611',
            code: task.code,
            label: task.name,
            type: 'task',
          })
          await traceFromPlan(task.planId, nodes)
        }
      } else if (data.entityType === 'task') {
        const task = await db.query.tasks.findFirst({
          where: eq(tasks.id, data.entityId),
        })
        if (!task) return []
        nodes.unshift({
          icon: '\u2611',
          code: task.code,
          label: task.name,
          type: 'task',
        })
        await traceFromPlan(task.planId, nodes)
      } else if (data.entityType === 'plan') {
        await traceFromPlan(data.entityId, nodes)
      } else if (data.entityType === 'goal') {
        await traceFromGoal(data.entityId, nodes)
      } else if (data.entityType === 'category') {
        await traceFromCategory(data.entityId, nodes)
      }
    } catch {
      // Return whatever we've collected so far
    }

    return nodes
  })

async function traceFromPlan(planId: string, nodes: TraceNode[]) {
  const plan = await db.query.plans.findFirst({
    where: eq(plans.id, planId),
  })
  if (!plan) return
  nodes.unshift({
    icon: '\uD83D\uDCCB',
    code: plan.code,
    label: plan.name,
    type: 'plan',
  })
  await traceFromGoal(plan.goalId, nodes)
}

async function traceFromGoal(goalId: string, nodes: TraceNode[]) {
  const goal = await db.query.goals.findFirst({
    where: eq(goals.id, goalId),
  })
  if (!goal) return

  nodes.unshift({
    icon: '\uD83C\uDFAF',
    code: goal.code,
    label: goal.statement,
    type: 'goal',
  })

  // Follow parent goal chain
  let currentGoal = goal
  while (currentGoal.parentGoalId) {
    const parent = await db.query.goals.findFirst({
      where: eq(goals.id, currentGoal.parentGoalId),
    })
    if (!parent) break
    nodes.unshift({
      icon: '\uD83C\uDFAF',
      code: parent.code,
      label: parent.statement,
      type: 'goal',
    })
    currentGoal = parent
  }

  await traceFromCategory(currentGoal.categoryId, nodes)
}

async function traceFromCategory(categoryId: string, nodes: TraceNode[]) {
  const category = await db.query.categories.findFirst({
    where: eq(categories.id, categoryId),
  })
  if (!category) return

  nodes.unshift({
    icon: '\uD83D\uDCC2',
    code: category.code,
    label: category.name,
    type: 'category',
  })

  const mission = await db.query.missions.findFirst({
    where: eq(missions.id, category.missionId),
  })
  if (mission) {
    nodes.unshift({
      icon: '\uD83C\uDF1F',
      code: 'MISSION',
      label: mission.statement,
      type: 'mission',
    })
  }
}

// ─── Lookup entity by code across all tables ─────────────────────────────────

export const lookupByCode = createServerFn({ method: 'GET' })
  .inputValidator((code: string) => code)
  .handler(async ({ data: code }) => {
    // Try goals first
    const goal = await db.query.goals.findFirst({
      where: eq(goals.code, code),
    })
    if (goal) return { entityType: 'goal' as const, entity: goal }

    // Try plans
    const plan = await db.query.plans.findFirst({
      where: eq(plans.code, code),
    })
    if (plan) return { entityType: 'plan' as const, entity: plan }

    // Try tasks
    const task = await db.query.tasks.findFirst({
      where: eq(tasks.code, code),
    })
    if (task) return { entityType: 'task' as const, entity: task }

    // Try actions
    const action = await db.query.actions.findFirst({
      where: eq(actions.code, code),
    })
    if (action) return { entityType: 'action' as const, entity: action }

    // Try categories
    const category = await db.query.categories.findFirst({
      where: eq(categories.code, code),
    })
    if (category) return { entityType: 'category' as const, entity: category }

    return null
  })
