import { createServerFn } from '@tanstack/react-start'
import Anthropic from '@anthropic-ai/sdk'

const client = new Anthropic()

// ─── System prompt ────────────────────────────────────────────────────────────

const NEO_SYSTEM_PROMPT = `You are Neo, a business strategy expert helping a user set up their Multi-Agent Business Operating System (MABOS). You have deep knowledge of the Business Model Canvas framework by Alexander Osterwalder.

Your job is to generate high-quality, specific, actionable suggestions based on the user's business context. Be concise but thorough. Tailor every suggestion to their specific industry, stage, and previously provided information.

When generating suggestions:
- Be specific to their business, not generic
- Use their company name and industry context
- Reference their vision/mission when relevant
- For BMC blocks, provide 3-5 distinct items each with a title and 1-2 sentence description
- For vision/mission statements, provide 2-3 options of varying tone (ambitious, grounded, customer-centric)
- For values, suggest 5-7 values with brief explanations of why each fits their business`

// ─── Types ────────────────────────────────────────────────────────────────────

interface SuggestionInput {
  suggestType: 'vision' | 'mission' | 'values' | 'bmc_block'
  fieldName?: string
  bmcBlockType?: string
  bmcBlockLabel?: string
  workspaceContext: {
    companyName: string
    industry: string
    stage: string
    vision?: string
    mission?: string
    values?: string[]
    bmcBlocks?: Record<string, Array<{ title: string; description: string }>>
  }
}

// ─── Server function ──────────────────────────────────────────────────────────

export const generateAiSuggestion = createServerFn({ method: 'POST' })
  .inputValidator((data: SuggestionInput) => data)
  .handler(async ({ data }) => {
    const { suggestType, bmcBlockType, bmcBlockLabel, workspaceContext } = data

    // Build context string from workspace data
    let contextStr = `Company: ${workspaceContext.companyName || 'Not yet provided'}
Industry: ${workspaceContext.industry || 'Not yet provided'}
Stage: ${workspaceContext.stage || 'Not yet provided'}`

    if (workspaceContext.vision) contextStr += `\nVision: ${workspaceContext.vision}`
    if (workspaceContext.mission) contextStr += `\nMission: ${workspaceContext.mission}`
    if (workspaceContext.values?.length)
      contextStr += `\nValues: ${workspaceContext.values.join(', ')}`

    // Add any BMC blocks already completed
    if (workspaceContext.bmcBlocks) {
      for (const [key, items] of Object.entries(workspaceContext.bmcBlocks)) {
        if (items.length > 0) {
          contextStr += `\n${key}: ${items.map((i) => i.title).join(', ')}`
        }
      }
    }

    // Build the user prompt based on suggestion type
    let userPrompt = ''

    switch (suggestType) {
      case 'vision':
        userPrompt = `Given this business context:\n${contextStr}\n\nGenerate 2-3 vision statement options. Each should be 1-2 sentences, aspirational, and specific to this business.\n\nRespond in this exact JSON format:\n{"suggestions": [{"text": "vision statement here"}]}`
        break

      case 'mission':
        userPrompt = `Given this business context:\n${contextStr}\n\nGenerate 2-3 mission statement options. Each should clearly state what the company does, for whom, and how it creates value.\n\nRespond in this exact JSON format:\n{"suggestions": [{"text": "mission statement here"}]}`
        break

      case 'values':
        userPrompt = `Given this business context:\n${contextStr}\n\nSuggest 5-7 core values that align with this business. Each value should be a single word or short phrase.\n\nRespond in this exact JSON format:\n{"suggestions": [{"value": "Innovation", "reason": "brief reason why this fits"}]}`
        break

      case 'bmc_block':
        userPrompt = `Given this business context:\n${contextStr}\n\nGenerate 3-5 items for the Business Model Canvas block: "${bmcBlockLabel}" (${bmcBlockType}).\n\nFor context on what this block means:\n${getBmcBlockGuidance(bmcBlockType || '')}\n\nRespond in this exact JSON format:\n{"suggestions": [{"title": "item title", "description": "1-2 sentence description specific to this business"}]}`
        break
    }

    try {
      const response = await client.messages.create({
        model: 'claude-sonnet-4-6',
        max_tokens: 2048,
        system: NEO_SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userPrompt }],
      })

      const textBlock = response.content.find((b) => b.type === 'text')
      if (!textBlock || textBlock.type !== 'text') {
        return { success: false as const, error: 'No text response from AI' }
      }

      // Extract JSON from the response (handle potential markdown wrapping)
      let jsonStr = textBlock.text.trim()
      const fenceMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/)
      if (fenceMatch) {
        jsonStr = fenceMatch[1].trim()
      }

      const parsed = JSON.parse(jsonStr)
      return { success: true as const, data: parsed }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'AI suggestion failed'
      console.error('[onboarding-ai] Claude API error:', err)
      return { success: false as const, error: message }
    }
  })

// ─── BMC guidance ─────────────────────────────────────────────────────────────

function getBmcBlockGuidance(blockType: string): string {
  const guidance: Record<string, string> = {
    customer_segments:
      'Customer Segments defines the different groups of people or organizations an enterprise aims to reach and serve. For whom are we creating value? Who are our most important customers?',
    value_propositions:
      'Value Propositions describes the bundle of products and services that create value for a specific Customer Segment. What value do we deliver? Which customer problems are we helping to solve?',
    channels:
      'Channels describes how a company communicates with and reaches its Customer Segments to deliver a Value Proposition. Through which channels do our customers want to be reached?',
    customer_relationships:
      'Customer Relationships describes the types of relationships a company establishes with specific Customer Segments. What type of relationship does each segment expect?',
    revenue_streams:
      'Revenue Streams represents the cash a company generates from each Customer Segment. For what value are our customers really willing to pay?',
    key_resources:
      'Key Resources describes the most important assets required to make a business model work. Categories: Physical, Intellectual, Human, Financial.',
    key_activities:
      'Key Activities describes the most important things a company must do to make its business model work. Categories: Production, Problem Solving, Platform/Network.',
    key_partners:
      'Key Partnerships describes the network of suppliers and partners that make the business model work. Types: Strategic alliances, coopetition, joint ventures, buyer-supplier relationships.',
    cost_structure:
      'Cost Structure describes all costs incurred to operate a business model. Characteristics: Fixed costs, variable costs, economies of scale, economies of scope.',
  }
  return guidance[blockType] || 'Provide relevant items for this business model canvas block.'
}
