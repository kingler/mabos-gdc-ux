import { createServerFn } from '@tanstack/react-start'
import { db } from '../db'
import { goals, obstacles } from '../db/schema'
import type { NewGoal } from '../db/schema'
import { eq, and, desc } from 'drizzle-orm'
import { nanoid } from 'nanoid'

// ─── List goals with optional filters ────────────────────────────────────────

export const getGoals = createServerFn({ method: 'GET' })
  .inputValidator(
    (input?: {
      categoryId?: string
      type?: string
      priority?: string
      parentGoalId?: string | null
      status?: string
    }) => input,
  )
  .handler(async ({ data: filters }) => {
    const conditions = []
    if (filters?.categoryId) conditions.push(eq(goals.categoryId, filters.categoryId))
    if (filters?.type) conditions.push(eq(goals.type, filters.type))
    if (filters?.priority) conditions.push(eq(goals.priority, filters.priority))
    if (filters?.parentGoalId !== undefined) {
      if (filters.parentGoalId === null) {
        // top-level goals only — parentGoalId IS NULL
        // drizzle-orm doesn't have isNull on query builder easily, so use raw condition
      } else {
        conditions.push(eq(goals.parentGoalId, filters.parentGoalId))
      }
    }
    if (filters?.status) conditions.push(eq(goals.status, filters.status))

    return db.query.goals.findMany({
      where: conditions.length > 0 ? and(...conditions) : undefined,
      orderBy: [desc(goals.updatedAt)],
    })
  })

// ─── Get single goal with obstacles ──────────────────────────────────────────

export const getGoal = createServerFn({ method: 'GET' })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }) => {
    const goal = await db.query.goals.findFirst({
      where: eq(goals.id, id),
    })
    if (!goal) return null

    const goalObstacles = await db.query.obstacles.findMany({
      where: eq(obstacles.goalId, id),
    })

    return { ...goal, obstacles: goalObstacles }
  })

// ─── Get goal tree (recursive descendants) ───────────────────────────────────

export const getGoalTree = createServerFn({ method: 'GET' })
  .inputValidator((rootId: string) => rootId)
  .handler(async ({ data: rootId }) => {
    const root = await db.query.goals.findFirst({
      where: eq(goals.id, rootId),
    })
    if (!root) return null

    // Fetch all goals and build tree in memory (efficient for small-medium datasets)
    const allGoals = await db.query.goals.findMany()
    type GoalNode = typeof root & { children: GoalNode[] }

    const goalMap = new Map<string, GoalNode>()
    for (const g of allGoals) {
      goalMap.set(g.id, { ...g, children: [] })
    }

    // Build parent-child relationships
    for (const g of allGoals) {
      if (g.parentGoalId && goalMap.has(g.parentGoalId)) {
        goalMap.get(g.parentGoalId)!.children.push(goalMap.get(g.id)!)
      }
    }

    // Return subtree rooted at rootId
    const rootNode = goalMap.get(rootId)
    return rootNode ?? null
  })

// ─── Create goal ─────────────────────────────────────────────────────────────

export const createGoal = createServerFn({ method: 'POST' })
  .inputValidator((input: Omit<NewGoal, 'id' | 'createdAt' | 'updatedAt'>) => input)
  .handler(async ({ data }) => {
    const now = Date.now()
    const id = nanoid()
    await db.insert(goals).values({
      ...data,
      id,
      createdAt: now,
      updatedAt: now,
    })
    return db.query.goals.findFirst({ where: eq(goals.id, id) })
  })

// ─── Update goal ─────────────────────────────────────────────────────────────

export const updateGoal = createServerFn({ method: 'POST' })
  .inputValidator((input: { id: string } & Partial<NewGoal>) => input)
  .handler(async ({ data: { id, ...updates } }) => {
    await db
      .update(goals)
      .set({ ...updates, updatedAt: Date.now() })
      .where(eq(goals.id, id))
    return db.query.goals.findFirst({ where: eq(goals.id, id) })
  })

// ─── Delete goal ─────────────────────────────────────────────────────────────

export const deleteGoal = createServerFn({ method: 'POST' })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }) => {
    // Delete related obstacles first
    await db.delete(obstacles).where(eq(obstacles.goalId, id))
    await db.delete(goals).where(eq(goals.id, id))
    return { success: true }
  })
