import { createServerFn } from '@tanstack/react-start'
import { db } from '../db'
import { tasks, taskDependencies, taskIo, actions } from '../db/schema'
import type { NewTask } from '../db/schema'
import { eq, and, desc, sql } from 'drizzle-orm'
import { nanoid } from 'nanoid'

// ─── List tasks with optional filters ────────────────────────────────────────

export const getTasks = createServerFn({ method: 'GET' })
  .inputValidator(
    (input?: {
      planId?: string
      agentType?: string
      phase?: number
      status?: string
    }) => input,
  )
  .handler(async ({ data: filters }) => {
    const conditions = []
    if (filters?.planId) conditions.push(eq(tasks.planId, filters.planId))
    if (filters?.agentType) conditions.push(eq(tasks.agentType, filters.agentType))
    if (filters?.phase !== undefined) conditions.push(eq(tasks.phase, filters.phase))
    if (filters?.status) conditions.push(eq(tasks.status, filters.status))

    return db.query.tasks.findMany({
      where: conditions.length > 0 ? and(...conditions) : undefined,
      orderBy: [desc(tasks.updatedAt)],
    })
  })

// ─── Get single task with dependencies, IO, and action count ─────────────────

export const getTask = createServerFn({ method: 'GET' })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }) => {
    const task = await db.query.tasks.findFirst({
      where: eq(tasks.id, id),
    })
    if (!task) return null

    const [dependencies, io, actionCountResult] = await Promise.all([
      db.query.taskDependencies.findMany({
        where: eq(taskDependencies.taskId, id),
      }),
      db.query.taskIo.findMany({
        where: eq(taskIo.taskId, id),
      }),
      db
        .select({ count: sql<number>`count(*)` })
        .from(actions)
        .where(eq(actions.taskId, id)),
    ])

    return {
      ...task,
      dependencies,
      io,
      actionsCount: actionCountResult[0]?.count ?? 0,
    }
  })

// ─── Create task ─────────────────────────────────────────────────────────────

export const createTask = createServerFn({ method: 'POST' })
  .inputValidator((input: Omit<NewTask, 'id' | 'createdAt' | 'updatedAt'>) => input)
  .handler(async ({ data }) => {
    const now = Date.now()
    const id = nanoid()
    await db.insert(tasks).values({
      ...data,
      id,
      createdAt: now,
      updatedAt: now,
    })
    return db.query.tasks.findFirst({ where: eq(tasks.id, id) })
  })

// ─── Update task ─────────────────────────────────────────────────────────────

export const updateTask = createServerFn({ method: 'POST' })
  .inputValidator((input: { id: string } & Partial<NewTask>) => input)
  .handler(async ({ data: { id, ...updates } }) => {
    await db
      .update(tasks)
      .set({ ...updates, updatedAt: Date.now() })
      .where(eq(tasks.id, id))
    return db.query.tasks.findFirst({ where: eq(tasks.id, id) })
  })

// ─── Delete task ─────────────────────────────────────────────────────────────

export const deleteTask = createServerFn({ method: 'POST' })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }) => {
    // Delete related entities first
    await db.delete(actions).where(eq(actions.taskId, id))
    await db.delete(taskIo).where(eq(taskIo.taskId, id))
    await db.delete(taskDependencies).where(eq(taskDependencies.taskId, id))
    await db
      .delete(taskDependencies)
      .where(eq(taskDependencies.dependsOnTaskId, id))
    await db.delete(tasks).where(eq(tasks.id, id))
    return { success: true }
  })

// ─── Create task dependency ──────────────────────────────────────────────────

export const createTaskDependency = createServerFn({ method: 'POST' })
  .inputValidator((input: { taskId: string; dependsOnTaskId: string }) => input)
  .handler(async ({ data }) => {
    await db.insert(taskDependencies).values(data)
    return { success: true }
  })

// ─── Delete task dependency ──────────────────────────────────────────────────

export const deleteTaskDependency = createServerFn({ method: 'POST' })
  .inputValidator((input: { taskId: string; dependsOnTaskId: string }) => input)
  .handler(async ({ data }) => {
    await db
      .delete(taskDependencies)
      .where(
        and(
          eq(taskDependencies.taskId, data.taskId),
          eq(taskDependencies.dependsOnTaskId, data.dependsOnTaskId),
        ),
      )
    return { success: true }
  })
