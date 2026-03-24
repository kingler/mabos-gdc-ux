import { createServerFn } from '@tanstack/react-start'
import { db } from '../db'
import { bmcBlocks } from '../db/schema'
import { eq, and } from 'drizzle-orm'
import { nanoid } from 'nanoid'

const BMC_BLOCK_TYPES = [
  'customer_segments',
  'value_propositions',
  'channels',
  'customer_relationships',
  'revenue_streams',
  'key_resources',
  'key_activities',
  'key_partners',
  'cost_structure',
] as const

export type BmcBlockType = typeof BMC_BLOCK_TYPES[number]

// ─── Initialize all 9 BMC blocks for a workspace ───────────────────────────

export const initializeBmcBlocks = createServerFn({ method: 'POST' })
  .inputValidator((data: { workspaceId: string }) => data)
  .handler(async ({ data }) => {
    const now = Date.now()
    const existing = await db.select().from(bmcBlocks).where(eq(bmcBlocks.workspaceId, data.workspaceId))

    if (existing.length > 0) return existing

    const blocks = BMC_BLOCK_TYPES.map(blockType => ({
      id: nanoid(),
      workspaceId: data.workspaceId,
      blockType,
      itemsJson: '[]',
      agentNotes: null,
      researchSummary: null,
      createdAt: now,
      updatedAt: now,
    }))

    await db.insert(bmcBlocks).values(blocks)
    return db.select().from(bmcBlocks).where(eq(bmcBlocks.workspaceId, data.workspaceId))
  })

// ─── Get all BMC blocks for a workspace ─────────────────────────────────────

export const getBmcBlocks = createServerFn({ method: 'GET' })
  .inputValidator((data: { workspaceId: string }) => data)
  .handler(async ({ data }) => {
    return db.select().from(bmcBlocks).where(eq(bmcBlocks.workspaceId, data.workspaceId))
  })

// ─── Update a specific BMC block ────────────────────────────────────────────

export const updateBmcBlock = createServerFn({ method: 'POST' })
  .inputValidator((data: { id: string; itemsJson?: string; agentNotes?: string; researchSummary?: string }) => data)
  .handler(async ({ data }) => {
    const { id, ...updates } = data
    await db.update(bmcBlocks)
      .set({ ...updates, updatedAt: Date.now() })
      .where(eq(bmcBlocks.id, id))
    return db.select().from(bmcBlocks).where(eq(bmcBlocks.id, id)).then(r => r[0])
  })

// ─── Get a single BMC block by type for a workspace ─────────────────────────

export const getBmcBlockByType = createServerFn({ method: 'GET' })
  .inputValidator((data: { workspaceId: string; blockType: string }) => data)
  .handler(async ({ data }) => {
    return db.select().from(bmcBlocks)
      .where(and(
        eq(bmcBlocks.workspaceId, data.workspaceId),
        eq(bmcBlocks.blockType, data.blockType)
      ))
      .then(r => r[0] || null)
  })
