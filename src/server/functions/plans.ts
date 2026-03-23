import { createServerFn } from '@tanstack/react-start'
import { db } from '../db'
import { plans, planSteps } from '../db/schema'
import type { NewPlan } from '../db/schema'
import { eq, and, desc, asc } from 'drizzle-orm'
import { nanoid } from 'nanoid'

// ─── List plans with optional filters ────────────────────────────────────────

export const getPlans = createServerFn({ method: 'GET' })
  .inputValidator(
    (input?: {
      goalId?: string
      projectId?: string
      status?: string
    }) => input,
  )
  .handler(async ({ data: filters }) => {
    const conditions = []
    if (filters?.goalId) conditions.push(eq(plans.goalId, filters.goalId))
    if (filters?.projectId) conditions.push(eq(plans.projectId, filters.projectId))
    if (filters?.status) conditions.push(eq(plans.status, filters.status))

    return db.query.plans.findMany({
      where: conditions.length > 0 ? and(...conditions) : undefined,
      orderBy: [desc(plans.updatedAt)],
    })
  })

// ─── Get single plan with steps ──────────────────────────────────────────────

export const getPlan = createServerFn({ method: 'GET' })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }) => {
    const plan = await db.query.plans.findFirst({
      where: eq(plans.id, id),
    })
    if (!plan) return null

    const steps = await db.query.planSteps.findMany({
      where: eq(planSteps.planId, id),
      orderBy: [asc(planSteps.stepNumber)],
    })

    return { ...plan, steps }
  })

// ─── Create plan ─────────────────────────────────────────────────────────────

export const createPlan = createServerFn({ method: 'POST' })
  .inputValidator((input: Omit<NewPlan, 'id' | 'createdAt' | 'updatedAt'>) => input)
  .handler(async ({ data }) => {
    const now = Date.now()
    const id = nanoid()
    await db.insert(plans).values({
      ...data,
      id,
      createdAt: now,
      updatedAt: now,
    })
    return db.query.plans.findFirst({ where: eq(plans.id, id) })
  })

// ─── Update plan ─────────────────────────────────────────────────────────────

export const updatePlan = createServerFn({ method: 'POST' })
  .inputValidator((input: { id: string } & Partial<NewPlan>) => input)
  .handler(async ({ data: { id, ...updates } }) => {
    await db
      .update(plans)
      .set({ ...updates, updatedAt: Date.now() })
      .where(eq(plans.id, id))
    return db.query.plans.findFirst({ where: eq(plans.id, id) })
  })

// ─── Delete plan ─────────────────────────────────────────────────────────────

export const deletePlan = createServerFn({ method: 'POST' })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }) => {
    // Delete related steps first
    await db.delete(planSteps).where(eq(planSteps.planId, id))
    await db.delete(plans).where(eq(plans.id, id))
    return { success: true }
  })
