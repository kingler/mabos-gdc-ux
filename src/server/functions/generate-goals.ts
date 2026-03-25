import { createServerFn } from '@tanstack/react-start'
import Anthropic from '@anthropic-ai/sdk'
import { db } from '../db'
import * as schema from '../db/schema'
import { eq } from 'drizzle-orm'
import { nanoid } from 'nanoid'

// ─── System prompt for goal generation ─────────────────────────────────────

const GOAL_GENERATION_PROMPT = `You are a strategic business planner. Given a company's Business Model Canvas, mission, and vision, generate strategic goals organized by category.

Rules:
- Create 4-6 strategic categories that cover the key areas of the business
- Each category should have a 2-3 letter code (e.g., RG for Revenue & Growth, CA for Customer Acquisition, OP for Operations, PD for Product Development, BR for Brand & Marketing, FN for Finance)
- Generate 3-5 SMART goals per category
- Each goal must be Specific, Measurable, Achievable, Relevant, Time-bound
- Goals should be a mix of ACHIEVE (reach a target) and MAINTAIN (sustain a level)
- Assign realistic KPI metrics and targets based on the company's stage
- Set timeframes appropriate to company stage (startup = shorter 3-6 months, growth = 6-12 months, mature = 12-24 months)
- Priority: critical (1-2 per category), high (2-3), medium (rest)
- Goal codes follow pattern: {category_code}-{number} (e.g., RG-001, CA-002)

You MUST respond with valid JSON only. No markdown, no code fences, no explanation text. Just the JSON object.

Response format:
{
  "categories": [
    {
      "code": "RG",
      "name": "Revenue & Growth",
      "rationale": "Why this category matters for the business",
      "sortOrder": 1
    }
  ],
  "goals": [
    {
      "categoryCode": "RG",
      "code": "RG-001",
      "statement": "Achieve $100K monthly recurring revenue within 6 months",
      "type": "achieve",
      "priority": "critical",
      "achievementCondition": "MRR reaches $100,000 for two consecutive months",
      "kpiMetric": "Monthly Recurring Revenue (MRR)",
      "kpiTarget": "$100,000",
      "kpiCurrent": "$0",
      "timeframe": "6 months",
      "strategicAlignment": "How this goal connects to the mission"
    }
  ],
  "summary": "Brief description of what was generated and why these categories/goals were chosen"
}`

// ─── Helper: extract JSON from Claude response ─────────────────────────────

function extractJson(text: string): unknown {
  // Try direct parse first
  try {
    return JSON.parse(text)
  } catch {
    // Try extracting from code fences
    const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/)
    if (fenceMatch) {
      try {
        return JSON.parse(fenceMatch[1].trim())
      } catch {
        // fall through
      }
    }
    // Try finding the first { to last }
    const firstBrace = text.indexOf('{')
    const lastBrace = text.lastIndexOf('}')
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(text.slice(firstBrace, lastBrace + 1))
      } catch {
        // fall through
      }
    }
    throw new Error('Failed to parse JSON from Claude response')
  }
}

// ─── Build business context prompt ─────────────────────────────────────────

function buildBusinessContextPrompt(
  ws: schema.Workspace,
  mission: schema.Mission | null,
  bmcBlocks: schema.BmcBlock[],
): string {
  const bmcSections = bmcBlocks
    .map((block) => {
      const items = JSON.parse(block.itemsJson || '[]')
      const blockName = block.blockType.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      return `### ${blockName}\n${items.length > 0 ? items.map((item: string | { text?: string; name?: string; description?: string }) => `- ${typeof item === 'string' ? item : item.text || item.name || item.description || JSON.stringify(item)}`).join('\n') : '(Not yet defined)'}`
    })
    .join('\n\n')

  return `# Business Context

## Company Information
- **Name:** ${ws.companyName}
- **Industry:** ${ws.industry || 'Not specified'}
- **Stage:** ${ws.stage}
${ws.foundedYear ? `- **Founded:** ${ws.foundedYear}` : ''}
${ws.website ? `- **Website:** ${ws.website}` : ''}

## Mission & Vision
${mission ? `- **Mission:** ${mission.statement}` : '- **Mission:** Not yet defined'}
${mission?.vision ? `- **Vision:** ${mission.vision}` : ''}
${mission?.visionStatement ? `- **Vision Statement:** ${mission.visionStatement}` : ''}

## Business Model Canvas

${bmcSections}

---

Based on this business context, generate strategic categories and goals. Consider the company's stage (${ws.stage}) when setting timeframes and KPI targets. Focus on what matters most for a ${ws.stage}-stage ${ws.industry || ''} company.`
}

// ─── Generate goals from BMC ───────────────────────────────────────────────

interface GenerateGoalsResult {
  categories: Array<{ id: string; code: string; name: string; rationale: string | null }>
  goals: Array<{
    id: string
    code: string
    categoryId: string
    statement: string
    type: string
    priority: string
    kpiMetric: string | null
    kpiTarget: string | null
    timeframe: string | null
  }>
  summary: string
}

export const generateGoalsFromBmc = createServerFn({ method: 'POST' })
  .handler(async (): Promise<GenerateGoalsResult> => {
    // 1. Fetch workspace
    const ws = await db.select().from(schema.workspace).limit(1).then((r) => r[0])
    if (!ws) throw new Error('No workspace found. Complete onboarding first.')

    // 2. Fetch mission
    let mission: schema.Mission | null = null
    if (ws.missionId) {
      mission = await db.query.missions.findFirst({
        where: eq(schema.missions.id, ws.missionId),
      }) ?? null
    }

    // 3. Fetch BMC blocks
    const bmcBlocks = await db
      .select()
      .from(schema.bmcBlocks)
      .where(eq(schema.bmcBlocks.workspaceId, ws.id))

    if (bmcBlocks.length === 0) {
      throw new Error('No BMC blocks found. Complete BMC canvas first.')
    }

    // 4. Build prompt and call Claude
    const businessContextPrompt = buildBusinessContextPrompt(ws, mission, bmcBlocks)

    const client = new Anthropic()
    const response = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 8192,
      thinking: { type: 'enabled', budget_tokens: 4096 },
      system: GOAL_GENERATION_PROMPT,
      messages: [{ role: 'user', content: businessContextPrompt }],
    })

    // 5. Parse response
    const textContent = response.content
      .filter((b): b is Anthropic.TextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('')

    const parsed = extractJson(textContent) as {
      categories: Array<{
        code: string
        name: string
        rationale: string
        sortOrder: number
      }>
      goals: Array<{
        categoryCode: string
        code: string
        statement: string
        type: string
        priority: string
        achievementCondition?: string
        kpiMetric?: string
        kpiTarget?: string
        kpiCurrent?: string
        timeframe?: string
        strategicAlignment?: string
      }>
      summary: string
    }

    if (!parsed.categories || !parsed.goals) {
      throw new Error('Invalid response structure from Claude: missing categories or goals')
    }

    // 6. Get mission ID for categories
    if (!ws.missionId) {
      throw new Error('No mission linked to workspace. Complete mission setup first.')
    }

    const now = Date.now()

    // 7. Insert categories
    const categoryMap = new Map<string, string>() // code -> id
    const insertedCategories: GenerateGoalsResult['categories'] = []

    for (const cat of parsed.categories) {
      const id = nanoid()
      categoryMap.set(cat.code, id)
      await db.insert(schema.categories).values({
        id,
        missionId: ws.missionId,
        name: cat.name,
        code: cat.code,
        rationale: cat.rationale || null,
        sortOrder: cat.sortOrder || 0,
        createdAt: now,
        updatedAt: now,
      })
      insertedCategories.push({ id, code: cat.code, name: cat.name, rationale: cat.rationale || null })
    }

    // 8. Insert goals
    const insertedGoals: GenerateGoalsResult['goals'] = []

    for (const goal of parsed.goals) {
      const categoryId = categoryMap.get(goal.categoryCode)
      if (!categoryId) {
        console.warn(`Skipping goal ${goal.code}: category ${goal.categoryCode} not found`)
        continue
      }

      const id = nanoid()
      await db.insert(schema.goals).values({
        id,
        categoryId,
        parentGoalId: null,
        code: goal.code,
        statement: goal.statement,
        type: goal.type || 'achieve',
        priority: goal.priority || 'medium',
        achievementCondition: goal.achievementCondition || null,
        kpiMetric: goal.kpiMetric || null,
        kpiTarget: goal.kpiTarget || null,
        kpiCurrent: goal.kpiCurrent || null,
        timeframe: goal.timeframe || null,
        strategicAlignment: goal.strategicAlignment || null,
        refinementType: null,
        status: 'active',
        createdAt: now,
        updatedAt: now,
      })

      insertedGoals.push({
        id,
        code: goal.code,
        categoryId,
        statement: goal.statement,
        type: goal.type,
        priority: goal.priority,
        kpiMetric: goal.kpiMetric || null,
        kpiTarget: goal.kpiTarget || null,
        timeframe: goal.timeframe || null,
      })
    }

    return {
      categories: insertedCategories,
      goals: insertedGoals,
      summary: parsed.summary || `Generated ${insertedCategories.length} categories with ${insertedGoals.length} strategic goals.`,
    }
  })
