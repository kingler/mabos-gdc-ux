import { createServerFn } from '@tanstack/react-start'
import { db } from '../db'
import { workspace, missions, bmcBlocks } from '../db/schema'
import { eq, and } from 'drizzle-orm'
import { nanoid } from 'nanoid'

// ─── Types ────────────────────────────────────────────────────────────────────

interface BmcItem {
  title: string
  description: string
}

interface OnboardingData {
  companyName: string
  industry: string
  stage: string
  vision: string
  mission: string
  values: string[]
  bmcBlocks: Record<string, BmcItem[]>
}

// ─── Complete onboarding: persist workspace + BMC + trigger pipeline ─────────

export const completeOnboarding = createServerFn({ method: 'POST' })
  .inputValidator((data: OnboardingData) => data)
  .handler(async ({ data }) => {
    const now = Date.now()

    // 1. Create or update workspace
    const existing = await db.select().from(workspace).limit(1).then(r => r[0])
    let workspaceId: string

    if (existing) {
      workspaceId = existing.id
      await db.update(workspace).set({
        companyName: data.companyName,
        industry: data.industry,
        stage: data.stage,
        onboardingCompletedAt: now,
        updatedAt: now,
      }).where(eq(workspace.id, existing.id))
    } else {
      workspaceId = nanoid()
      await db.insert(workspace).values({
        id: workspaceId,
        companyName: data.companyName,
        industry: data.industry,
        stage: data.stage,
        onboardingStep: 10,
        onboardingCompletedAt: now,
        createdAt: now,
        updatedAt: now,
      })
    }

    // 2. Create or update mission/vision
    const ws = await db.select().from(workspace).where(eq(workspace.id, workspaceId)).then(r => r[0])
    let missionId: string

    if (ws?.missionId) {
      missionId = ws.missionId
      await db.update(missions).set({
        statement: data.mission,
        vision: data.vision,
        valuesJson: JSON.stringify(data.values),
        updatedAt: now,
      }).where(eq(missions.id, ws.missionId))
    } else {
      missionId = nanoid()
      await db.insert(missions).values({
        id: missionId,
        statement: data.mission,
        vision: data.vision,
        valuesJson: JSON.stringify(data.values),
        createdAt: now,
        updatedAt: now,
      })
      await db.update(workspace).set({
        missionId,
        updatedAt: now,
      }).where(eq(workspace.id, workspaceId))
    }

    // 3. Persist BMC blocks
    const BMC_BLOCK_TYPES = [
      'customer_segments', 'value_propositions', 'channels',
      'customer_relationships', 'revenue_streams', 'key_resources',
      'key_activities', 'key_partners', 'cost_structure',
    ]

    for (const blockType of BMC_BLOCK_TYPES) {
      const items = data.bmcBlocks[blockType] || []
      const existingBlock = await db.select().from(bmcBlocks)
        .where(and(eq(bmcBlocks.workspaceId, workspaceId), eq(bmcBlocks.blockType, blockType)))
        .then(r => r[0])

      if (existingBlock) {
        await db.update(bmcBlocks).set({
          itemsJson: JSON.stringify(items),
          updatedAt: now,
        }).where(eq(bmcBlocks.id, existingBlock.id))
      } else {
        await db.insert(bmcBlocks).values({
          id: nanoid(),
          workspaceId,
          blockType,
          itemsJson: JSON.stringify(items),
          createdAt: now,
          updatedAt: now,
        })
      }
    }

    // 4. Generate documents in background (don't block)
    const { generateBusinessPlan } = await import('./documents')
    const { generateBmcCanvas } = await import('./documents')
    generateBusinessPlan({ data: { workspaceId } }).catch(console.error)
    generateBmcCanvas({ data: { workspaceId } }).catch(console.error)

    return {
      workspaceId,
      missionId,
      success: true,
    }
  })

// ─── Trigger goal generation (separate call, can be slow) ───────────────────

export const triggerGoalGeneration = createServerFn({ method: 'POST' })
  .handler(async () => {
    try {
      const { decomposeAllGoals } = await import('./decompose-all')
      const result = await decomposeAllGoals({ data: {} })
      return { success: true, ...result }
    } catch (err: any) {
      console.error('[complete-onboarding] Goal generation failed:', err)
      return { success: false, error: err.message || 'Goal generation failed' }
    }
  })
