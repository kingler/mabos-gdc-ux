import { createServerFn } from '@tanstack/react-start'
import { db } from '../db'
import { workspace, missions } from '../db/schema'
import { eq } from 'drizzle-orm'
import { nanoid } from 'nanoid'

// ─── Get or create workspace (singleton — one per app) ──────────────────────

export const getWorkspace = createServerFn({ method: 'GET' })
  .handler(async () => {
    const workspaces = await db.select().from(workspace).limit(1)
    return workspaces[0] || null
  })

// ─── Create workspace (called on first onboarding step) ─────────────────────

export const createWorkspace = createServerFn({ method: 'POST' })
  .inputValidator((data: { companyName: string; industry?: string; stage?: string }) => data)
  .handler(async ({ data }) => {
    const now = Date.now()
    const id = nanoid()

    await db.insert(workspace).values({
      id,
      companyName: data.companyName,
      industry: data.industry || null,
      stage: data.stage || 'startup',
      onboardingStep: 0,
      createdAt: now,
      updatedAt: now,
    })

    return db.select().from(workspace).where(eq(workspace.id, id)).then(r => r[0])
  })

// ─── Update workspace ───────────────────────────────────────────────────────

export const updateWorkspace = createServerFn({ method: 'POST' })
  .inputValidator((data: { id: string; updates: Partial<{ companyName: string; industry: string; stage: string; logoUrl: string; website: string; foundedYear: number; onboardingStep: number; onboardingCompletedAt: number; missionId: string }> }) => data)
  .handler(async ({ data }) => {
    await db.update(workspace)
      .set({ ...data.updates, updatedAt: Date.now() })
      .where(eq(workspace.id, data.id))

    return db.select().from(workspace).where(eq(workspace.id, data.id)).then(r => r[0])
  })

// ─── Save mission + vision for workspace ────────────────────────────────────

export const saveMissionVision = createServerFn({ method: 'POST' })
  .inputValidator((data: { workspaceId: string; statement: string; vision?: string; visionStatement?: string; valuesJson?: string }) => data)
  .handler(async ({ data }) => {
    const now = Date.now()
    const missionId = nanoid()

    // Check if workspace already has a mission
    const ws = await db.select().from(workspace).where(eq(workspace.id, data.workspaceId)).then(r => r[0])

    if (ws?.missionId) {
      // Update existing mission
      await db.update(missions)
        .set({
          statement: data.statement,
          vision: data.vision,
          valuesJson: data.valuesJson,
          updatedAt: now,
        })
        .where(eq(missions.id, ws.missionId))
      return ws.missionId
    }

    // Create new mission
    await db.insert(missions).values({
      id: missionId,
      statement: data.statement,
      vision: data.vision,
      valuesJson: data.valuesJson,
      createdAt: now,
      updatedAt: now,
    })

    // Link to workspace
    await db.update(workspace)
      .set({ missionId, updatedAt: now })
      .where(eq(workspace.id, data.workspaceId))

    return missionId
  })

// ─── Get mission by ID ──────────────────────────────────────────────────────

export const getMission = createServerFn({ method: 'GET' })
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    return db.select().from(missions).where(eq(missions.id, data.id)).then(r => r[0] || null)
  })

// ─── Get workspace with mission (convenience) ──────────────────────────────

export const getWorkspaceWithMission = createServerFn({ method: 'GET' })
  .handler(async () => {
    const ws = await db.select().from(workspace).limit(1).then(r => r[0] || null)
    if (!ws) return null

    const mission = ws.missionId
      ? await db.select().from(missions).where(eq(missions.id, ws.missionId)).then(r => r[0] || null)
      : null

    return { ...ws, mission }
  })
