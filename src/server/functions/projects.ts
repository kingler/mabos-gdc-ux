import { createServerFn } from '@tanstack/react-start'
import { db } from '../db'
import { projects, projectGoals, goals } from '../db/schema'
import type { NewProject } from '../db/schema'
import { eq, and, desc } from 'drizzle-orm'
import { nanoid } from 'nanoid'

// ─── List projects with optional filters ─────────────────────────────────────

export const getProjects = createServerFn({ method: 'GET' })
  .inputValidator(
    (input?: {
      wave?: number
      priority?: string
      status?: string
    }) => input,
  )
  .handler(async ({ data: filters }) => {
    const conditions = []
    if (filters?.wave !== undefined) conditions.push(eq(projects.wave, filters.wave))
    if (filters?.priority) conditions.push(eq(projects.priority, filters.priority))
    if (filters?.status) conditions.push(eq(projects.status, filters.status))

    return db.query.projects.findMany({
      where: conditions.length > 0 ? and(...conditions) : undefined,
      orderBy: [desc(projects.updatedAt)],
    })
  })

// ─── Get single project with linked goals ────────────────────────────────────

export const getProject = createServerFn({ method: 'GET' })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }) => {
    const project = await db.query.projects.findFirst({
      where: eq(projects.id, id),
    })
    if (!project) return null

    // Fetch linked goals via join table
    const links = await db.query.projectGoals.findMany({
      where: eq(projectGoals.projectId, id),
    })

    const linkedGoals = await Promise.all(
      links.map((link) =>
        db.query.goals.findFirst({ where: eq(goals.id, link.goalId) }),
      ),
    )

    return {
      ...project,
      goals: linkedGoals.filter(Boolean),
    }
  })

// ─── Create project ──────────────────────────────────────────────────────────

export const createProject = createServerFn({ method: 'POST' })
  .inputValidator(
    (input: Omit<NewProject, 'id' | 'createdAt' | 'updatedAt'>) => input,
  )
  .handler(async ({ data }) => {
    const now = Date.now()
    const id = nanoid()
    await db.insert(projects).values({
      ...data,
      id,
      createdAt: now,
      updatedAt: now,
    })
    return db.query.projects.findFirst({ where: eq(projects.id, id) })
  })

// ─── Update project ──────────────────────────────────────────────────────────

export const updateProject = createServerFn({ method: 'POST' })
  .inputValidator((input: { id: string } & Partial<NewProject>) => input)
  .handler(async ({ data: { id, ...updates } }) => {
    await db
      .update(projects)
      .set({ ...updates, updatedAt: Date.now() })
      .where(eq(projects.id, id))
    return db.query.projects.findFirst({ where: eq(projects.id, id) })
  })

// ─── Delete project ──────────────────────────────────────────────────────────

export const deleteProject = createServerFn({ method: 'POST' })
  .inputValidator((id: string) => id)
  .handler(async ({ data: id }) => {
    // Remove project-goal associations first
    await db.delete(projectGoals).where(eq(projectGoals.projectId, id))
    await db.delete(projects).where(eq(projects.id, id))
    return { success: true }
  })

// ─── Link goal to project ────────────────────────────────────────────────────

export const linkGoalToProject = createServerFn({ method: 'POST' })
  .inputValidator((input: { projectId: string; goalId: string }) => input)
  .handler(async ({ data }) => {
    await db.insert(projectGoals).values(data)
    return { success: true }
  })

// ─── Unlink goal from project ────────────────────────────────────────────────

export const unlinkGoalFromProject = createServerFn({ method: 'POST' })
  .inputValidator((input: { projectId: string; goalId: string }) => input)
  .handler(async ({ data }) => {
    await db
      .delete(projectGoals)
      .where(
        and(
          eq(projectGoals.projectId, data.projectId),
          eq(projectGoals.goalId, data.goalId),
        ),
      )
    return { success: true }
  })
