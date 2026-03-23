import type { AgentResponse, ChatComponentRef } from './types'

class MockAgentService {
  processMessage(userMessage: string): AgentResponse {
    const msg = userMessage.toLowerCase()

    // "show" or "list" + entity type
    if (this.matches(msg, ['show', 'list'], ['goal'])) {
      return {
        markdown: 'Here are your goals:',
        components: [
          {
            type: 'goal-list',
            entityType: 'goal',
            actions: ['expand', 'edit'],
            config: { category: 'all' },
          },
        ],
      }
    }

    if (this.matches(msg, ['show', 'list'], ['plan'])) {
      return {
        markdown: 'Here are the plans:',
        components: [
          {
            type: 'plan-list',
            entityType: 'plan',
            actions: ['expand', 'edit'],
          },
        ],
      }
    }

    if (this.matches(msg, ['show', 'list'], ['task'])) {
      return {
        markdown: 'Here are the tasks:',
        components: [
          {
            type: 'task-list',
            entityType: 'task',
            actions: ['expand', 'edit'],
          },
        ],
      }
    }

    if (this.matches(msg, ['show', 'list'], ['action'])) {
      return {
        markdown: 'Here are the actions:',
        components: [
          {
            type: 'action-list',
            entityType: 'action',
            actions: ['expand'],
          },
        ],
      }
    }

    // "create" or "add" + goal
    if (this.matches(msg, ['create', 'add'], ['goal'])) {
      return {
        markdown: 'I\'ve drafted a new goal for your review:',
        components: [
          {
            type: 'goal-card',
            entityType: 'goal',
            actions: ['approve', 'edit', 'cancel'],
          },
        ],
      }
    }

    // "edit" or "change" or "update" + goal
    if (this.matches(msg, ['edit', 'change', 'update'], ['goal'])) {
      return {
        markdown: 'Here are the proposed changes to the goal:',
        components: [
          {
            type: 'diff-view',
            entityType: 'goal',
            actions: ['approve', 'reject', 'edit'],
          },
        ],
      }
    }

    // "delete" or "remove"
    if (this.matches(msg, ['delete', 'remove'], [])) {
      return {
        markdown: 'Are you sure you want to delete this item? This will also affect dependent entities.',
        components: [
          {
            type: 'delete-confirmation',
            actions: ['confirm', 'cancel'],
          },
        ],
      }
    }

    // "trace"
    if (msg.includes('trace')) {
      return {
        markdown: 'Here is the execution trace:',
        components: [
          {
            type: 'trace-chain',
            actions: ['expand', 'inspect'],
          },
        ],
      }
    }

    // "tree" or "decompose"
    if (msg.includes('tree') || msg.includes('decompose')) {
      return {
        markdown: 'Here is the goal decomposition tree:',
        components: [
          {
            type: 'goal-tree',
            entityType: 'goal',
            actions: ['expand', 'collapse', 'edit'],
          },
        ],
      }
    }

    // Default: markdown-only response
    return {
      markdown: `I understand your request: "${userMessage}". Let me know if you'd like to see goals, plans, tasks, or actions. You can also ask me to create, edit, or delete items.`,
      components: [],
    }
  }

  /**
   * Check if the message contains at least one word from `verbs` AND
   * at least one word from `nouns`. If `nouns` is empty, only check verbs.
   */
  private matches(msg: string, verbs: string[], nouns: string[]): boolean {
    const hasVerb = verbs.length === 0 || verbs.some((v) => msg.includes(v))
    const hasNoun = nouns.length === 0 || nouns.some((n) => msg.includes(n))
    return hasVerb && hasNoun
  }
}

export const mockAgent = new MockAgentService()
