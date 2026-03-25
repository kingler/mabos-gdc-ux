import Anthropic from '@anthropic-ai/sdk'
import type { AgentResponse, ChatComponentRef } from './types'
import { db } from '../db'
import {
  goals,
  plans,
  tasks,
  actions,
  categories,
  obstacles,
  missions,
  projects,
  planSteps,
  taskDependencies,
  taskIo,
} from '../db/schema'
import { eq, and, like, sql, desc, asc } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { generateGoalsFromBmc } from '../functions/generate-goals'
import { decomposeGoal } from '../functions/decompose-goal'

// ─── System prompt ──────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are the GDC (Goal Decomposition Canvas) AI agent. You help users manage their strategic goals by creating, reading, updating, and deleting entities in a goal decomposition hierarchy.

The hierarchy is: Mission → Category → Goal → Leaf Goal → Project → Plan → Task → Action

You have access to tools for CRUD operations on all entity types. When you perform an operation, always describe what you did and include the relevant entity data in your response.

Available commands users might give you:
- "show [code]" - Display an entity by its code
- "create goal [description]" - Create a new goal
- "edit [code] [field] to [value]" - Update an entity
- "delete [code]" - Delete an entity
- "trace [code]" - Show lineage from mission to entity
- "decompose [code]" - Show goal tree
- "plans for [code]" - Show plans for a goal
- "tasks for [code]" - Show tasks for a plan
- "list goals/plans/tasks/actions" - List entities
- "search [query]" - Search across entities
- "run pipeline for [code]" - Run decomposition pipeline
- "generate goals from my BMC" - Auto-generate strategic goals from BMC data
- "decompose [code]" - Fully decompose a goal into sub-goals, plans, tasks, and actions

When you create, update, or delete entities, use the appropriate tools. After performing an operation, describe the result and suggest next steps.

Keep your responses concise and actionable. Use markdown formatting for readability.`

// ─── Tool definitions ───────────────────────────────────────────────────────

const tools: Anthropic.Tool[] = [
  {
    name: 'lookup_entity',
    description:
      'Look up an entity by its code across all types (goals, plans, tasks, actions, categories). Returns full entity data.',
    input_schema: {
      type: 'object' as const,
      properties: {
        code: {
          type: 'string',
          description: 'The entity code (e.g. RG-001, PLN-001, TSK-001, ACT-001)',
        },
      },
      required: ['code'],
    },
  },
  {
    name: 'list_entities',
    description:
      'List entities of a given type with optional filters. Returns an array of entities.',
    input_schema: {
      type: 'object' as const,
      properties: {
        entity_type: {
          type: 'string',
          enum: ['goal', 'plan', 'task', 'action', 'category'],
          description: 'The type of entity to list',
        },
        filters: {
          type: 'object',
          description: 'Optional filters to narrow results',
          properties: {
            category_id: { type: 'string' },
            goal_id: { type: 'string' },
            plan_id: { type: 'string' },
            task_id: { type: 'string' },
            status: { type: 'string' },
            priority: { type: 'string' },
          },
        },
      },
      required: ['entity_type'],
    },
  },
  {
    name: 'create_goal',
    description:
      'Create a new goal. Requires a statement and category code. Returns the created goal.',
    input_schema: {
      type: 'object' as const,
      properties: {
        statement: {
          type: 'string',
          description: 'The goal statement',
        },
        category_code: {
          type: 'string',
          description: 'Code of the parent category (e.g. CAT-001)',
        },
        type: {
          type: 'string',
          enum: ['achieve', 'maintain'],
          description: 'Goal type: achieve or maintain. Defaults to achieve.',
        },
        priority: {
          type: 'string',
          enum: ['critical', 'high', 'medium', 'low'],
          description: 'Goal priority. Defaults to medium.',
        },
        parent_goal_code: {
          type: 'string',
          description: 'Optional code of a parent goal to nest under',
        },
      },
      required: ['statement', 'category_code'],
    },
  },
  {
    name: 'update_entity',
    description:
      'Update fields on an existing entity. Specify the entity type, its code, and the fields to update.',
    input_schema: {
      type: 'object' as const,
      properties: {
        entity_type: {
          type: 'string',
          enum: ['goal', 'plan', 'task', 'action'],
          description: 'The type of entity to update',
        },
        code: {
          type: 'string',
          description: 'The entity code to update',
        },
        updates: {
          type: 'object',
          description:
            'Key-value pairs of fields to update. For goals: statement, type, priority, status, achievement_condition, kpi_metric, kpi_target. For plans: name, status, approach, success_criteria. For tasks: name, status, agent_type, phase. For actions: name, status, type, tool.',
        },
      },
      required: ['entity_type', 'code', 'updates'],
    },
  },
  {
    name: 'delete_entity',
    description:
      'Delete an entity by type and code. This will cascade-delete related child entities.',
    input_schema: {
      type: 'object' as const,
      properties: {
        entity_type: {
          type: 'string',
          enum: ['goal', 'plan', 'task', 'action'],
          description: 'The type of entity to delete',
        },
        code: {
          type: 'string',
          description: 'The entity code to delete',
        },
      },
      required: ['entity_type', 'code'],
    },
  },
  {
    name: 'trace_entity',
    description:
      'Get the lineage trace for an entity, showing the full hierarchy from mission down to this entity.',
    input_schema: {
      type: 'object' as const,
      properties: {
        code: {
          type: 'string',
          description: 'The entity code to trace',
        },
      },
      required: ['code'],
    },
  },
  {
    name: 'search_entities',
    description:
      'Search across all entity types (goals, plans, tasks, actions, categories, projects) by keyword. Returns matching entities with codes and labels.',
    input_schema: {
      type: 'object' as const,
      properties: {
        query: {
          type: 'string',
          description: 'The search query string',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_impact',
    description:
      'Get an impact analysis showing what would be affected by updating or deleting an entity.',
    input_schema: {
      type: 'object' as const,
      properties: {
        code: {
          type: 'string',
          description: 'The entity code to analyze',
        },
        change_type: {
          type: 'string',
          enum: ['update', 'delete'],
          description: 'The type of change to analyze',
        },
      },
      required: ['code', 'change_type'],
    },
  },
  {
    name: 'generate_goals_from_bmc',
    description:
      'Analyze the Business Model Canvas and generate strategic categories and goals. Call this when the user wants to auto-generate goals from their BMC data. Returns created categories and goals.',
    input_schema: {
      type: 'object' as const,
      properties: {},
      required: [],
    },
  },
  {
    name: 'decompose_goal',
    description:
      'Decompose a goal into the full hierarchy: sub-goals, plans, tasks, and actions. Takes a goal ID or code and runs the complete decomposition pipeline.',
    input_schema: {
      type: 'object' as const,
      properties: {
        goal_code: {
          type: 'string',
          description:
            'The code of the goal to decompose (e.g., RG-001). The goal must already exist in the database.',
        },
      },
      required: ['goal_code'],
    },
  },
]

// ─── Tool execution helpers ─────────────────────────────────────────────────

interface ToolResult {
  data: unknown
  component?: ChatComponentRef
}

async function lookupByCode(
  code: string,
): Promise<{ entityType: string; entity: Record<string, unknown> } | null> {
  const goal = await db.query.goals.findFirst({ where: eq(goals.code, code) })
  if (goal) return { entityType: 'goal', entity: goal as unknown as Record<string, unknown> }

  const plan = await db.query.plans.findFirst({ where: eq(plans.code, code) })
  if (plan) return { entityType: 'plan', entity: plan as unknown as Record<string, unknown> }

  const task = await db.query.tasks.findFirst({ where: eq(tasks.code, code) })
  if (task) return { entityType: 'task', entity: task as unknown as Record<string, unknown> }

  const action = await db.query.actions.findFirst({ where: eq(actions.code, code) })
  if (action) return { entityType: 'action', entity: action as unknown as Record<string, unknown> }

  const category = await db.query.categories.findFirst({ where: eq(categories.code, code) })
  if (category) return { entityType: 'category', entity: category as unknown as Record<string, unknown> }

  return null
}

async function executeTool(name: string, input: Record<string, unknown>): Promise<ToolResult> {
  switch (name) {
    case 'lookup_entity': {
      const code = (input.code as string).toUpperCase()
      const result = await lookupByCode(code)
      if (!result) {
        return { data: { error: `No entity found with code "${code}"` } }
      }
      const typeToComponent: Record<string, string> = {
        goal: 'goal-card',
        plan: 'plan-card',
        task: 'task-card',
        action: 'action-card',
      }
      const componentType = typeToComponent[result.entityType]
      return {
        data: { entityType: result.entityType, entity: result.entity },
        component: componentType
          ? {
              type: componentType as ChatComponentRef['type'],
              entityType: result.entityType as ChatComponentRef['entityType'],
              entityId: result.entity.id as string,
              actions: ['expand', 'edit', 'delete'],
            }
          : undefined,
      }
    }

    case 'list_entities': {
      const entityType = input.entity_type as string
      const filters = (input.filters ?? {}) as Record<string, string | undefined>

      let results: unknown[] = []
      const typeToListComponent: Record<string, string> = {
        goal: 'goal-list',
        plan: 'plan-list',
        task: 'task-list',
        action: 'action-list',
      }

      if (entityType === 'goal') {
        const conditions = []
        if (filters.category_id) conditions.push(eq(goals.categoryId, filters.category_id))
        if (filters.status) conditions.push(eq(goals.status, filters.status))
        if (filters.priority) conditions.push(eq(goals.priority, filters.priority))
        results = await db.query.goals.findMany({
          where: conditions.length > 0 ? and(...conditions) : undefined,
          orderBy: [desc(goals.updatedAt)],
        })
      } else if (entityType === 'plan') {
        const conditions = []
        if (filters.goal_id) conditions.push(eq(plans.goalId, filters.goal_id))
        if (filters.status) conditions.push(eq(plans.status, filters.status))
        results = await db.query.plans.findMany({
          where: conditions.length > 0 ? and(...conditions) : undefined,
          orderBy: [desc(plans.updatedAt)],
        })
      } else if (entityType === 'task') {
        const conditions = []
        if (filters.plan_id) conditions.push(eq(tasks.planId, filters.plan_id))
        if (filters.status) conditions.push(eq(tasks.status, filters.status))
        results = await db.query.tasks.findMany({
          where: conditions.length > 0 ? and(...conditions) : undefined,
          orderBy: [desc(tasks.updatedAt)],
        })
      } else if (entityType === 'action') {
        const conditions = []
        if (filters.task_id) conditions.push(eq(actions.taskId, filters.task_id))
        if (filters.status) conditions.push(eq(actions.status, filters.status))
        results = await db.query.actions.findMany({
          where: conditions.length > 0 ? and(...conditions) : undefined,
          orderBy: [desc(actions.updatedAt)],
        })
      } else if (entityType === 'category') {
        results = await db.query.categories.findMany({
          orderBy: [asc(categories.sortOrder)],
        })
      }

      const componentType = typeToListComponent[entityType]
      const config: Record<string, unknown> = {}
      if (filters.goal_id) config.goalId = filters.goal_id
      if (filters.plan_id) config.planId = filters.plan_id
      if (filters.task_id) config.taskId = filters.task_id

      return {
        data: { entityType, count: results.length, entities: results },
        component: componentType
          ? {
              type: componentType as ChatComponentRef['type'],
              entityType: entityType as ChatComponentRef['entityType'],
              actions: ['expand', 'edit'],
              config: Object.keys(config).length > 0 ? config : { category: 'all' },
            }
          : undefined,
      }
    }

    case 'create_goal': {
      const statement = input.statement as string
      const categoryCode = (input.category_code as string).toUpperCase()
      const type = (input.type as string) ?? 'achieve'
      const priority = (input.priority as string) ?? 'medium'
      const parentGoalCode = input.parent_goal_code as string | undefined

      // Resolve category
      const category = await db.query.categories.findFirst({
        where: eq(categories.code, categoryCode),
      })
      if (!category) {
        // Fall back to first category
        const firstCat = await db.query.categories.findFirst()
        if (!firstCat) {
          return { data: { error: 'No categories exist. Cannot create goal.' } }
        }
        // Use fallback
        const now = Date.now()
        const id = nanoid()
        const code = `DRAFT-${id.slice(0, 4).toUpperCase()}`
        let parentGoalId: string | null = null
        if (parentGoalCode) {
          const parent = await db.query.goals.findFirst({
            where: eq(goals.code, parentGoalCode.toUpperCase()),
          })
          if (parent) parentGoalId = parent.id
        }
        await db.insert(goals).values({
          id,
          categoryId: firstCat.id,
          parentGoalId,
          code,
          statement,
          type,
          priority,
          status: 'draft',
          createdAt: now,
          updatedAt: now,
        })
        const created = await db.query.goals.findFirst({ where: eq(goals.id, id) })
        return {
          data: { message: `Created goal ${code} (used fallback category ${firstCat.code})`, goal: created },
          component: {
            type: 'goal-card',
            entityType: 'goal',
            entityId: id,
            actions: ['approve', 'edit', 'cancel'],
          },
        }
      }

      const now = Date.now()
      const id = nanoid()
      const code = `DRAFT-${id.slice(0, 4).toUpperCase()}`
      let parentGoalId: string | null = null
      if (parentGoalCode) {
        const parent = await db.query.goals.findFirst({
          where: eq(goals.code, parentGoalCode.toUpperCase()),
        })
        if (parent) parentGoalId = parent.id
      }

      await db.insert(goals).values({
        id,
        categoryId: category.id,
        parentGoalId,
        code,
        statement,
        type,
        priority,
        status: 'draft',
        createdAt: now,
        updatedAt: now,
      })

      const created = await db.query.goals.findFirst({ where: eq(goals.id, id) })
      return {
        data: { message: `Created goal ${code}`, goal: created },
        component: {
          type: 'goal-card',
          entityType: 'goal',
          entityId: id,
          actions: ['approve', 'edit', 'cancel'],
        },
      }
    }

    case 'update_entity': {
      const entityType = input.entity_type as string
      const code = (input.code as string).toUpperCase()
      const updates = input.updates as Record<string, unknown>

      const result = await lookupByCode(code)
      if (!result) {
        return { data: { error: `No entity found with code "${code}"` } }
      }

      const entityId = result.entity.id as string
      const now = Date.now()

      // Convert snake_case keys to camelCase for DB updates
      const dbUpdates: Record<string, unknown> = { updatedAt: now }
      for (const [key, value] of Object.entries(updates)) {
        const camelKey = key.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
        dbUpdates[camelKey] = value
      }

      if (entityType === 'goal') {
        await db.update(goals).set(dbUpdates).where(eq(goals.id, entityId))
        const updated = await db.query.goals.findFirst({ where: eq(goals.id, entityId) })
        return {
          data: { message: `Updated goal ${code}`, entity: updated },
          component: {
            type: 'goal-card',
            entityType: 'goal',
            entityId,
            actions: ['expand', 'edit', 'delete'],
          },
        }
      } else if (entityType === 'plan') {
        await db.update(plans).set(dbUpdates).where(eq(plans.id, entityId))
        const updated = await db.query.plans.findFirst({ where: eq(plans.id, entityId) })
        return {
          data: { message: `Updated plan ${code}`, entity: updated },
          component: {
            type: 'plan-card',
            entityType: 'plan',
            entityId,
            actions: ['expand', 'edit', 'delete'],
          },
        }
      } else if (entityType === 'task') {
        await db.update(tasks).set(dbUpdates).where(eq(tasks.id, entityId))
        const updated = await db.query.tasks.findFirst({ where: eq(tasks.id, entityId) })
        return {
          data: { message: `Updated task ${code}`, entity: updated },
          component: {
            type: 'task-card',
            entityType: 'task',
            entityId,
            actions: ['expand', 'edit', 'delete'],
          },
        }
      } else if (entityType === 'action') {
        await db.update(actions).set(dbUpdates).where(eq(actions.id, entityId))
        const updated = await db.query.actions.findFirst({ where: eq(actions.id, entityId) })
        return {
          data: { message: `Updated action ${code}`, entity: updated },
          component: {
            type: 'action-card',
            entityType: 'action',
            entityId,
            actions: ['expand', 'edit', 'delete'],
          },
        }
      }

      return { data: { error: `Unsupported entity type "${entityType}"` } }
    }

    case 'delete_entity': {
      const entityType = input.entity_type as string
      const code = (input.code as string).toUpperCase()

      const result = await lookupByCode(code)
      if (!result) {
        return { data: { error: `No entity found with code "${code}"` } }
      }

      const entityId = result.entity.id as string

      if (entityType === 'goal') {
        await db.delete(obstacles).where(eq(obstacles.goalId, entityId))
        await db.delete(goals).where(eq(goals.id, entityId))
      } else if (entityType === 'plan') {
        await db.delete(planSteps).where(eq(planSteps.planId, entityId))
        await db.delete(plans).where(eq(plans.id, entityId))
      } else if (entityType === 'task') {
        await db.delete(actions).where(eq(actions.taskId, entityId))
        await db.delete(taskIo).where(eq(taskIo.taskId, entityId))
        await db.delete(taskDependencies).where(eq(taskDependencies.taskId, entityId))
        await db
          .delete(taskDependencies)
          .where(eq(taskDependencies.dependsOnTaskId, entityId))
        await db.delete(tasks).where(eq(tasks.id, entityId))
      } else if (entityType === 'action') {
        await db.delete(actions).where(eq(actions.id, entityId))
      } else {
        return { data: { error: `Unsupported entity type "${entityType}" for deletion` } }
      }

      return {
        data: {
          message: `Deleted ${entityType} ${code}`,
          deletedCode: code,
          deletedType: entityType,
        },
      }
    }

    case 'trace_entity': {
      const code = (input.code as string).toUpperCase()
      const result = await lookupByCode(code)
      if (!result) {
        return { data: { error: `No entity found with code "${code}"` } }
      }

      const entityId = result.entity.id as string
      const entityType = result.entityType

      // Build trace nodes inline (same logic as trace.ts)
      interface TraceNode {
        icon: string
        code: string
        label: string
        type: string
      }
      const nodes: TraceNode[] = []

      async function traceFromPlan(planId: string) {
        const plan = await db.query.plans.findFirst({ where: eq(plans.id, planId) })
        if (!plan) return
        nodes.unshift({ icon: '\uD83D\uDCCB', code: plan.code, label: plan.name, type: 'plan' })
        await traceFromGoal(plan.goalId)
      }

      async function traceFromGoal(goalId: string) {
        const goal = await db.query.goals.findFirst({ where: eq(goals.id, goalId) })
        if (!goal) return
        nodes.unshift({ icon: '\uD83C\uDFAF', code: goal.code, label: goal.statement, type: 'goal' })
        let currentGoal = goal
        while (currentGoal.parentGoalId) {
          const parent = await db.query.goals.findFirst({
            where: eq(goals.id, currentGoal.parentGoalId),
          })
          if (!parent) break
          nodes.unshift({ icon: '\uD83C\uDFAF', code: parent.code, label: parent.statement, type: 'goal' })
          currentGoal = parent
        }
        await traceFromCategory(currentGoal.categoryId)
      }

      async function traceFromCategory(categoryId: string) {
        const category = await db.query.categories.findFirst({
          where: eq(categories.id, categoryId),
        })
        if (!category) return
        nodes.unshift({ icon: '\uD83D\uDCC2', code: category.code, label: category.name, type: 'category' })
        const mission = await db.query.missions.findFirst({
          where: eq(missions.id, category.missionId),
        })
        if (mission) {
          nodes.unshift({ icon: '\uD83C\uDF1F', code: 'MISSION', label: mission.statement, type: 'mission' })
        }
      }

      try {
        if (entityType === 'action') {
          const action = await db.query.actions.findFirst({ where: eq(actions.id, entityId) })
          if (action) {
            nodes.unshift({ icon: '\u26A1', code: action.code, label: action.name, type: 'action' })
            const task = await db.query.tasks.findFirst({ where: eq(tasks.id, action.taskId) })
            if (task) {
              nodes.unshift({ icon: '\u2611', code: task.code, label: task.name, type: 'task' })
              await traceFromPlan(task.planId)
            }
          }
        } else if (entityType === 'task') {
          const task = await db.query.tasks.findFirst({ where: eq(tasks.id, entityId) })
          if (task) {
            nodes.unshift({ icon: '\u2611', code: task.code, label: task.name, type: 'task' })
            await traceFromPlan(task.planId)
          }
        } else if (entityType === 'plan') {
          await traceFromPlan(entityId)
        } else if (entityType === 'goal') {
          await traceFromGoal(entityId)
        } else if (entityType === 'category') {
          await traceFromCategory(entityId)
        }
      } catch {
        // Return whatever we collected
      }

      return {
        data: { trace: nodes },
        component: {
          type: 'trace-chain' as const,
          entityType: entityType as ChatComponentRef['entityType'],
          entityId,
          config: { entityType, entityId },
        },
      }
    }

    case 'search_entities': {
      const query = input.query as string
      if (!query || query.length < 2) {
        return { data: { results: [], message: 'Query too short (minimum 2 characters)' } }
      }

      const q = `%${query}%`
      const results: Array<{ entityType: string; id: string; code: string; label: string }> = []

      // Search goals
      const matchedGoals = await db
        .select({ id: goals.id, code: goals.code, statement: goals.statement })
        .from(goals)
        .where(like(goals.statement, q))
        .limit(10)
      const matchedGoalsByCode = await db
        .select({ id: goals.id, code: goals.code, statement: goals.statement })
        .from(goals)
        .where(like(goals.code, q))
        .limit(10)
      const goalIds = new Set<string>()
      for (const g of [...matchedGoals, ...matchedGoalsByCode]) {
        if (!goalIds.has(g.id)) {
          goalIds.add(g.id)
          results.push({ entityType: 'goal', id: g.id, code: g.code, label: g.statement })
        }
      }

      // Search plans
      const matchedPlans = await db
        .select({ id: plans.id, code: plans.code, name: plans.name })
        .from(plans)
        .where(like(plans.name, q))
        .limit(10)
      const matchedPlansByCode = await db
        .select({ id: plans.id, code: plans.code, name: plans.name })
        .from(plans)
        .where(like(plans.code, q))
        .limit(10)
      const planIds = new Set<string>()
      for (const p of [...matchedPlans, ...matchedPlansByCode]) {
        if (!planIds.has(p.id)) {
          planIds.add(p.id)
          results.push({ entityType: 'plan', id: p.id, code: p.code, label: p.name })
        }
      }

      // Search tasks
      const matchedTasks = await db
        .select({ id: tasks.id, code: tasks.code, name: tasks.name })
        .from(tasks)
        .where(like(tasks.name, q))
        .limit(10)
      const matchedTasksByCode = await db
        .select({ id: tasks.id, code: tasks.code, name: tasks.name })
        .from(tasks)
        .where(like(tasks.code, q))
        .limit(10)
      const taskIds = new Set<string>()
      for (const t of [...matchedTasks, ...matchedTasksByCode]) {
        if (!taskIds.has(t.id)) {
          taskIds.add(t.id)
          results.push({ entityType: 'task', id: t.id, code: t.code, label: t.name })
        }
      }

      // Search actions
      const matchedActions = await db
        .select({ id: actions.id, code: actions.code, name: actions.name })
        .from(actions)
        .where(like(actions.name, q))
        .limit(10)
      const matchedActionsByCode = await db
        .select({ id: actions.id, code: actions.code, name: actions.name })
        .from(actions)
        .where(like(actions.code, q))
        .limit(10)
      const actionIds = new Set<string>()
      for (const a of [...matchedActions, ...matchedActionsByCode]) {
        if (!actionIds.has(a.id)) {
          actionIds.add(a.id)
          results.push({ entityType: 'action', id: a.id, code: a.code, label: a.name })
        }
      }

      return {
        data: { results: results.slice(0, 20), totalCount: results.length },
      }
    }

    case 'get_impact': {
      const code = (input.code as string).toUpperCase()
      const changeType = input.change_type as 'update' | 'delete'

      const result = await lookupByCode(code)
      if (!result) {
        return { data: { error: `No entity found with code "${code}"` } }
      }

      const entityId = result.entity.id as string
      const entityType = result.entityType

      interface ImpactItem {
        entityType: string
        count: number
        description: string
        severity: 'high' | 'medium' | 'low'
      }
      const impacts: ImpactItem[] = []

      if (entityType === 'goal') {
        const childGoals = await db
          .select({ count: sql<number>`count(*)` })
          .from(goals)
          .where(eq(goals.parentGoalId, entityId))
        const childCount = childGoals[0]?.count ?? 0
        if (childCount > 0) {
          impacts.push({
            entityType: 'goal',
            count: childCount,
            description: `${childCount} sub-goal${childCount > 1 ? 's' : ''} will ${changeType === 'delete' ? 'be orphaned' : 'be affected'}`,
            severity: childCount > 3 ? 'high' : childCount > 1 ? 'medium' : 'low',
          })
        }

        const goalPlans = await db
          .select({ count: sql<number>`count(*)` })
          .from(plans)
          .where(eq(plans.goalId, entityId))
        const planCount = goalPlans[0]?.count ?? 0
        if (planCount > 0) {
          impacts.push({
            entityType: 'plan',
            count: planCount,
            description: `${planCount} plan${planCount > 1 ? 's' : ''} will ${changeType === 'delete' ? 'be deleted' : 'be affected'}`,
            severity: planCount > 2 ? 'high' : 'medium',
          })
        }
      } else if (entityType === 'plan') {
        const planTasks = await db
          .select({ count: sql<number>`count(*)` })
          .from(tasks)
          .where(eq(tasks.planId, entityId))
        const taskCount = planTasks[0]?.count ?? 0
        if (taskCount > 0) {
          impacts.push({
            entityType: 'task',
            count: taskCount,
            description: `${taskCount} task${taskCount > 1 ? 's' : ''} will ${changeType === 'delete' ? 'be deleted' : 'be affected'}`,
            severity: taskCount > 5 ? 'high' : taskCount > 2 ? 'medium' : 'low',
          })
        }
      } else if (entityType === 'task') {
        const taskActions = await db
          .select({ count: sql<number>`count(*)` })
          .from(actions)
          .where(eq(actions.taskId, entityId))
        const actionCount = taskActions[0]?.count ?? 0
        if (actionCount > 0) {
          impacts.push({
            entityType: 'action',
            count: actionCount,
            description: `${actionCount} action${actionCount > 1 ? 's' : ''} will ${changeType === 'delete' ? 'be deleted' : 'be affected'}`,
            severity: actionCount > 3 ? 'high' : actionCount > 1 ? 'medium' : 'low',
          })
        }
      }

      return {
        data: {
          code,
          entityType,
          changeType,
          impacts,
          totalAffected: impacts.reduce((sum, i) => sum + i.count, 0),
        },
        component:
          impacts.length > 0
            ? {
                type: 'impact-analysis' as const,
                entityType: entityType as ChatComponentRef['entityType'],
                entityId,
                config: {
                  entityCode: code,
                  changeType,
                  impacts,
                  totalAffected: impacts.reduce((sum, i) => sum + i.count, 0),
                },
              }
            : undefined,
      }
    }

    case 'generate_goals_from_bmc': {
      const result = await generateGoalsFromBmc()
      return {
        data: {
          message: `Generated ${result.categories.length} categories and ${result.goals.length} goals from BMC.`,
          categories: result.categories,
          goals: result.goals,
          summary: result.summary,
        },
        component: {
          type: 'goal-list' as const,
          entityType: 'goal' as const,
          actions: ['expand', 'edit'],
          config: { category: 'all' },
        },
      }
    }

    case 'decompose_goal': {
      const goalCode = (input.goal_code as string).toUpperCase()
      const goal = await db.query.goals.findFirst({
        where: eq(goals.code, goalCode),
      })
      if (!goal) {
        return { data: { error: `No goal found with code "${goalCode}"` } }
      }

      const result = await decomposeGoal({ goalId: goal.id })
      return {
        data: {
          message: `Decomposed ${goalCode} into ${result.subGoals.length} sub-goals, ${result.plans.length} plans, ${result.tasks.length} tasks, and ${result.actions.length} actions.`,
          ...result,
        },
        component: {
          type: 'goal-tree' as const,
          entityType: 'goal' as const,
          entityId: goal.id,
          actions: ['expand'],
        },
      }
    }

    default:
      return { data: { error: `Unknown tool: ${name}` } }
  }
}

// ─── Claude Agent Service ───────────────────────────────────────────────────

class ClaudeAgentService {
  private client: Anthropic

  constructor() {
    this.client = new Anthropic() // reads ANTHROPIC_API_KEY from env
  }

  async processMessage(userMessage: string): Promise<AgentResponse> {
    const componentRefs: ChatComponentRef[] = []

    let messages: Anthropic.MessageParam[] = [{ role: 'user', content: userMessage }]

    // Agentic loop — keep calling until stop_reason is end_turn
    let iterations = 0
    const maxIterations = 10

    while (iterations < maxIterations) {
      iterations++

      const response = await this.client.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: 4096,
        system: SYSTEM_PROMPT,
        tools,
        messages,
      })

      // Check if we're done (no tool calls)
      if (response.stop_reason === 'end_turn') {
        return this.buildResponse(response, componentRefs)
      }

      // Extract tool use blocks
      const toolUseBlocks = response.content.filter(
        (b): b is Anthropic.ContentBlockParam & { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> } =>
          b.type === 'tool_use',
      )

      if (toolUseBlocks.length === 0) {
        // No tool calls and not explicitly end_turn — treat as done
        return this.buildResponse(response, componentRefs)
      }

      // Push assistant message with the full content (text + tool_use blocks)
      messages.push({ role: 'assistant', content: response.content })

      // Execute each tool and collect results
      const toolResultBlocks: Anthropic.ToolResultBlockParam[] = []
      for (const toolBlock of toolUseBlocks) {
        try {
          const result = await executeTool(toolBlock.name, toolBlock.input)
          toolResultBlocks.push({
            type: 'tool_result',
            tool_use_id: toolBlock.id,
            content: JSON.stringify(result.data),
          })
          if (result.component) {
            componentRefs.push(result.component)
          }
        } catch (err) {
          toolResultBlocks.push({
            type: 'tool_result',
            tool_use_id: toolBlock.id,
            content: JSON.stringify({
              error: err instanceof Error ? err.message : 'Tool execution failed',
            }),
            is_error: true,
          })
        }
      }

      // Push tool results as user message
      messages.push({ role: 'user', content: toolResultBlocks })
    }

    // If we hit max iterations, return what we have
    return {
      markdown: 'I reached the maximum number of tool calls. Here is what I found so far.',
      components: componentRefs,
    }
  }

  private buildResponse(
    response: Anthropic.Message,
    componentRefs: ChatComponentRef[],
  ): AgentResponse {
    const text = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('\n')

    return { markdown: text, components: componentRefs }
  }
}

export const claudeAgent = new ClaudeAgentService()
