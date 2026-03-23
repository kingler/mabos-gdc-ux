import { mockAgent } from './mock-agent'
import type { AgentResponse } from './types'

export async function processAgentMessage(
  userMessage: string,
): Promise<AgentResponse> {
  const mode = process.env.VITE_AGENT_MODE || 'mock'

  if (mode === 'live') {
    // Only import claude agent when needed (lazy — avoids requiring ANTHROPIC_API_KEY when in mock mode)
    try {
      const { claudeAgent } = await import('./claude-agent')
      return await claudeAgent.processMessage(userMessage)
    } catch (err) {
      console.error('[agent-router] Claude agent failed, falling back to mock:', err)
      // Graceful fallback to mock agent
      return mockAgent.processMessage(userMessage)
    }
  }

  return mockAgent.processMessage(userMessage)
}

export type { AgentResponse } from './types'
