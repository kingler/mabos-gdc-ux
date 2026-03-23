import { createServerFn } from '@tanstack/react-start'
import { db } from '../db'
import { actions } from '../db/schema'
import type { NewAction } from '../db/schema'
import { eq, and, desc } from 'drizzle-orm'
import { nanoid } from 'nanoid'

// ─── List actions with optional filters ──────────────────────────────────────

export const getActions = createServerFn({ method: 'GET' })
  .inputValidator(
    (input?: {
      taskId?: string
      type?: string
      tool?: string
      status?: string
    }) => input,
  )
  .handler(async ({ data: filters }) => {
    const conditions = []
    if (filters?.taskId) conditions.push(eq(actions.taskId, filters.taskId))
    if (filters?.type) conditions.push(eq(actions.type, filters.type))
    if (filters?.tool) conditions.push(eq(actions.tool, filters.tool))
    if (filters?.status) conditions.push(eq(actions.status, filters.status))

    return db.query.actions.findMany({
      where: conditions.length > 0 ? and(...conditions) : undefined,
      orderBy: [desc(actions.updatedAt)],
    })
  })

// ─── Get single action ──────────────────────────────────────────────────────

export const getAction = createServerFn({ method: 'GET' })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }) => {
    return db.query.actions.findFirst({
      where: eq(actions.id, id),
    })
  })

// ─── Create action ───────────────────────────────────────────────────────────

export const createAction = createServerFn({ method: 'POST' })
  .inputValidator((input: Omit<NewAction, 'id' | 'createdAt' | 'updatedAt'>) => input)
  .handler(async ({ data }) => {
    const now = Date.now()
    const id = nanoid()
    await db.insert(actions).values({
      ...data,
      id,
      createdAt: now,
      updatedAt: now,
    })
    return db.query.actions.findFirst({ where: eq(actions.id, id) })
  })

// ─── Update action ───────────────────────────────────────────────────────────

export const updateAction = createServerFn({ method: 'POST' })
  .inputValidator((input: { id: string } & Partial<NewAction>) => input)
  .handler(async ({ data: { id, ...updates } }) => {
    await db
      .update(actions)
      .set({ ...updates, updatedAt: Date.now() })
      .where(eq(actions.id, id))
    return db.query.actions.findFirst({ where: eq(actions.id, id) })
  })

// ─── Delete action ───────────────────────────────────────────────────────────

export const deleteAction = createServerFn({ method: 'POST' })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }) => {
    await db.delete(actions).where(eq(actions.id, id))
    return { success: true }
  })
