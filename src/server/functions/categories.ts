import { createServerFn } from '@tanstack/react-start'
import { db } from '../db'
import { categories, missions } from '../db/schema'
import type { NewCategory } from '../db/schema'
import { eq, asc } from 'drizzle-orm'
import { nanoid } from 'nanoid'

// ─── List categories ordered by sortOrder, with mission info ─────────────────

export const getCategories = createServerFn({ method: 'GET' }).handler(
  async () => {
    const allCategories = await db.query.categories.findMany({
      orderBy: [asc(categories.sortOrder)],
    })

    // Fetch associated missions
    const missionIds = [...new Set(allCategories.map((c) => c.missionId))]
    const allMissions = await Promise.all(
      missionIds.map((mid) =>
        db.query.missions.findFirst({ where: eq(missions.id, mid) }),
      ),
    )
    const missionMap = new Map(
      allMissions.filter(Boolean).map((m) => [m!.id, m!]),
    )

    return allCategories.map((cat) => ({
      ...cat,
      mission: missionMap.get(cat.missionId) ?? null,
    }))
  },
)

// ─── Get single category ─────────────────────────────────────────────────────

export const getCategory = createServerFn({ method: 'GET' })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }) => {
    const category = await db.query.categories.findFirst({
      where: eq(categories.id, id),
    })
    if (!category) return null

    const mission = await db.query.missions.findFirst({
      where: eq(missions.id, category.missionId),
    })

    return { ...category, mission: mission ?? null }
  })

// ─── Create category ─────────────────────────────────────────────────────────

export const createCategory = createServerFn({ method: 'POST' })
  .inputValidator(
    (input: Omit<NewCategory, 'id' | 'createdAt' | 'updatedAt'>) => input,
  )
  .handler(async ({ data }) => {
    const now = Date.now()
    const id = nanoid()
    await db.insert(categories).values({
      ...data,
      id,
      createdAt: now,
      updatedAt: now,
    })
    return db.query.categories.findFirst({ where: eq(categories.id, id) })
  })

// ─── Update category ─────────────────────────────────────────────────────────

export const updateCategory = createServerFn({ method: 'POST' })
  .inputValidator((input: { id: string } & Partial<NewCategory>) => input)
  .handler(async ({ data: { id, ...updates } }) => {
    await db
      .update(categories)
      .set({ ...updates, updatedAt: Date.now() })
      .where(eq(categories.id, id))
    return db.query.categories.findFirst({ where: eq(categories.id, id) })
  })

// ─── Delete category ─────────────────────────────────────────────────────────

export const deleteCategory = createServerFn({ method: 'POST' })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }) => {
    await db.delete(categories).where(eq(categories.id, id))
    return { success: true }
  })
