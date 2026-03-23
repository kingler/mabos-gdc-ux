import type { AgentResponse } from './types'
import { db } from '../db'
import {
  goals,
  plans,
  tasks,
  actions,
  categories,
  obstacles,
} from '../db/schema'
import { eq, sql } from 'drizzle-orm'
import { nanoid } from 'nanoid'
import { getImpactAnalysis } from '../functions/impact'
import { searchEntities } from '../functions/search'

class MockAgentService {
  async processMessage(userMessage: string): Promise<AgentResponse> {
    const msg = userMessage.toLowerCase().trim()

    // ── "search {query}" or "find {query}" ──────────────────────────────
    const searchMatch = msg.match(/^(?:search|find)\s+(.+)/i)
    if (searchMatch) {
      const query = searchMatch[1]!.trim()
      const results = await searchEntities({ data: query })

      if (results.length === 0) {
        return {
          markdown: `No results found for "${query}". Try a different search term.`,
          components: [],
        }
      }

      const typeToComponent: Record<string, string> = {
        goal: 'goal-list',
        plan: 'plan-list',
        task: 'task-list',
        action: 'action-list',
      }

      // Group results by entity type
      const grouped = new Map<string, typeof results>()
      for (const r of results) {
        if (!grouped.has(r.entityType)) grouped.set(r.entityType, [])
        grouped.get(r.entityType)!.push(r)
      }

      const summaryLines = [...grouped.entries()].map(
        ([type, items]) => `- **${items.length}** ${type}${items.length > 1 ? 's' : ''}`,
      )

      return {
        markdown: `Found **${results.length}** results for "${query}":\n\n${summaryLines.join('\n')}\n\n${results.map((r) => `- \`${r.code}\` (${r.entityType}) — ${r.label}`).join('\n')}`,
        components: [],
      }
    }

    // ── "trace {code}" ────────────────────────────────────────────────────
    const traceMatch = msg.match(/^trace\s+(\S+)/i)
    if (traceMatch) {
      const code = traceMatch[1]!.toUpperCase()
      const result = await this.lookupByCode(code)
      if (result) {
        return {
          markdown: `Here is the lineage trace for **${code}**:`,
          components: [
            {
              type: 'trace-chain',
              entityType: result.entityType as any,
              entityId: result.entity.id,
              config: { entityType: result.entityType, entityId: result.entity.id },
            },
          ],
        }
      }
      return {
        markdown: `Could not find an entity with code "${code}". Try a valid code like RG-001, PLN-001, TSK-001, or ACT-001.`,
        components: [],
      }
    }

    // ── "show {code}" — show a specific entity card ──────────────────────
    const showCodeMatch = msg.match(/^show\s+(\S+)$/i)
    if (showCodeMatch) {
      const code = showCodeMatch[1]!.toUpperCase()
      const result = await this.lookupByCode(code)
      if (result) {
        const typeMap: Record<string, string> = {
          goal: 'goal-card',
          plan: 'plan-card',
          task: 'task-card',
          action: 'action-card',
        }
        const componentType = typeMap[result.entityType]
        if (componentType) {
          return {
            markdown: `Here is **${code}**. Want to explore further?`,
            components: [
              {
                type: componentType as any,
                entityType: result.entityType as any,
                entityId: result.entity.id,
                actions: ['expand', 'edit', 'delete'],
              },
              {
                type: 'option-selector',
                config: {
                  options: [
                    { label: 'Show trace', value: `trace ${code}` },
                    { label: 'Show plans', value: `plans for ${code}` },
                    { label: 'No thanks', value: 'no' },
                  ],
                },
              },
            ],
          }
        }
      }
      return {
        markdown: `Could not find an entity with code "${code}".`,
        components: [],
      }
    }

    // ── "generate tasks for {code}" — batch approval flow ────────────────
    const generateTasksMatch = msg.match(/^generate\s+tasks?\s+(?:for\s+)?(\S+)/i)
    if (generateTasksMatch) {
      const code = generateTasksMatch[1]!.toUpperCase()
      const plan = await db.query.plans.findFirst({
        where: eq(plans.code, code),
      })
      if (plan) {
        const planTasks = await db.query.tasks.findMany({
          where: eq(tasks.planId, plan.id),
        })

        if (planTasks.length === 0) {
          return {
            markdown: `No tasks found for plan **${code}**. The plan has no tasks yet.`,
            components: [],
          }
        }

        // Group tasks by phase
        const phaseMap = new Map<number, typeof planTasks>()
        for (const task of planTasks) {
          const phase = task.phase ?? 0
          if (!phaseMap.has(phase)) phaseMap.set(phase, [])
          phaseMap.get(phase)!.push(task)
        }

        const phases = Array.from(phaseMap.entries())
          .sort(([a], [b]) => a - b)
          .map(([phase, items]) => ({
            label: `Phase ${phase}`,
            items: items.map((t) => ({
              id: t.id,
              code: t.code,
              name: t.name,
              approved: true,
            })),
          }))

        return {
          markdown: `I found **${planTasks.length}** tasks for plan **${code}**. Review and approve:`,
          components: [
            {
              type: 'batch-approval',
              config: { phases, planCode: code },
            },
            {
              type: 'option-selector',
              config: {
                options: [
                  { label: 'Approve all', value: `approved all tasks for ${code}` },
                  { label: 'Reject all', value: `rejected tasks for ${code}` },
                ],
              },
            },
          ],
        }
      }
      return {
        markdown: `Could not find a plan with code "${code}".`,
        components: [],
      }
    }

    // ── "delete {code}" ──────────────────────────────────────────────────
    const deleteMatch = msg.match(/^(?:delete|remove)\s+(\S+)/i)
    if (deleteMatch) {
      const code = deleteMatch[1]!.toUpperCase()
      const result = await this.lookupByCode(code)
      if (result) {
        const cascadeItems = await this.getCascadeInfo(
          result.entityType,
          result.entity.id,
        )

        // Compute impact analysis
        const impacts = await getImpactAnalysis({
          data: {
            entityType: result.entityType,
            entityId: result.entity.id,
            changeType: 'delete',
          },
        })

        const deleteComponents: AgentResponse['components'] = [
          {
            type: 'delete-confirmation',
            entityType: result.entityType as any,
            entityId: result.entity.id,
            actions: ['confirm', 'cancel'],
            config: {
              entityCode: code,
              entityName: (result.entity as any).statement ??
                (result.entity as any).name ?? code,
              cascadeItems,
            },
          },
        ]

        // Add impact analysis if there are downstream impacts
        if (impacts.length > 0) {
          deleteComponents.push({
            type: 'impact-analysis',
            entityType: result.entityType as any,
            entityId: result.entity.id,
            config: {
              entityCode: code,
              changeType: 'delete',
              impacts,
              totalAffected: impacts.reduce((sum, i) => sum + i.count, 0),
            },
          })
        }

        return {
          markdown: `Are you sure you want to delete **${code}**? This action cannot be undone.`,
          components: deleteComponents,
        }
      }
      return {
        markdown: `Could not find an entity with code "${deleteMatch[1]!.toUpperCase()}".`,
        components: [],
      }
    }

    // ── "edit {code} {field} to {value}" ─────────────────────────────────
    const editFieldMatch = msg.match(
      /^edit\s+(\S+)\s+(\w+)\s+to\s+(.+)$/i,
    )
    if (editFieldMatch) {
      const code = editFieldMatch[1]!.toUpperCase()
      const field = editFieldMatch[2]!
      const newValue = editFieldMatch[3]!.trim()
      const result = await this.lookupByCode(code)
      if (result) {
        const entity = result.entity as Record<string, unknown>
        const oldValue = entity[field] ?? entity[this.camelCase(field)]

        const editComponents: AgentResponse['components'] = [
          {
            type: 'diff-view',
            entityType: result.entityType as any,
            entityId: result.entity.id,
            actions: ['approve', 'reject'],
            config: {
              entityCode: code,
              field,
              newValue,
              fields: [
                {
                  label: field,
                  oldValue: oldValue != null ? String(oldValue) : '(empty)',
                  newValue,
                },
              ],
            },
          },
        ]

        // Check for downstream impact if editing important fields
        const impactFields = ['status', 'priority', 'type']
        if (impactFields.includes(field.toLowerCase())) {
          const impacts = await getImpactAnalysis({
            data: {
              entityType: result.entityType,
              entityId: result.entity.id,
              changeType: 'update',
            },
          })

          if (impacts.length > 0) {
            editComponents.push({
              type: 'impact-analysis',
              entityType: result.entityType as any,
              entityId: result.entity.id,
              config: {
                entityCode: code,
                changeType: 'update',
                impacts,
                totalAffected: impacts.reduce((sum, i) => sum + i.count, 0),
              },
            })
          }
        }

        return {
          markdown: `Here are the proposed changes to **${code}**:`,
          components: editComponents,
        }
      }
      return {
        markdown: `Could not find an entity with code "${code}".`,
        components: [],
      }
    }

    // ── "run pipeline" or "decompose all {code}" ──────────────────────────
    const pipelineMatch = msg.match(
      /^(?:run\s+pipeline|decompose\s+all)\s*(\S*)/i,
    )
    if (pipelineMatch) {
      const code = pipelineMatch[1]?.toUpperCase() || 'RG-001'
      return {
        markdown: `Running full decomposition pipeline for **${code}**:`,
        components: [
          {
            type: 'pipeline-progress' as any,
            config: {
              title: `Pipeline: Goal Decomposition — ${code}`,
              currentStageIndex: 2,
              totalDuration: '6.8s',
              stages: [
                {
                  id: 'analyze',
                  label: 'Analyze goal structure',
                  status: 'completed',
                  duration: '1.2s',
                  output: 'Identified 3 sub-goal opportunities',
                },
                {
                  id: 'refine',
                  label: 'Refine sub-goals',
                  status: 'completed',
                  duration: '2.1s',
                  output: 'Generated and validated sub-goals',
                },
                {
                  id: 'plans',
                  label: 'Generate plans',
                  status: 'running',
                  duration: '2.3s',
                  output: 'Creating PLN-001-001...',
                },
                {
                  id: 'tasks',
                  label: 'Create tasks',
                  status: 'pending',
                  description: 'Waiting...',
                },
                {
                  id: 'actions',
                  label: 'Map actions',
                  status: 'pending',
                  description: 'Waiting...',
                },
              ],
            },
          },
        ],
      }
    }

    // ── "decompose {code}" or "tree {code}" ──────────────────────────────
    const decomposeMatch = msg.match(
      /^(?:decompose|tree)\s+(\S+)/i,
    )
    if (decomposeMatch) {
      const code = decomposeMatch[1]!.toUpperCase()
      const goal = await db.query.goals.findFirst({
        where: eq(goals.code, code),
      })
      if (goal) {
        return {
          markdown: `Here is the goal decomposition tree for **${code}**:`,
          components: [
            {
              type: 'goal-tree',
              entityType: 'goal',
              entityId: goal.id,
              actions: ['expand', 'collapse', 'edit'],
            },
          ],
        }
      }
      return {
        markdown: `Could not find a goal with code "${code}". Decompose only works with goal codes.`,
        components: [],
      }
    }

    // ── "plans for {code}" — list plans for a goal code ──────────────────
    const plansForMatch = msg.match(/^plans?\s+for\s+(\S+)/i)
    if (plansForMatch) {
      const code = plansForMatch[1]!.toUpperCase()
      const goal = await db.query.goals.findFirst({
        where: eq(goals.code, code),
      })
      if (goal) {
        return {
          markdown: `Here are the plans for goal **${code}**:`,
          components: [
            {
              type: 'plan-list',
              entityType: 'plan',
              actions: ['expand', 'edit'],
              config: { goalId: goal.id },
            },
          ],
        }
      }
      return {
        markdown: `Could not find a goal with code "${code}".`,
        components: [],
      }
    }

    // ── "tasks for {code}" — list tasks for a plan code ──────────────────
    const tasksForMatch = msg.match(/^tasks?\s+for\s+(\S+)/i)
    if (tasksForMatch) {
      const code = tasksForMatch[1]!.toUpperCase()
      const plan = await db.query.plans.findFirst({
        where: eq(plans.code, code),
      })
      if (plan) {
        return {
          markdown: `Here are the tasks for plan **${code}**:`,
          components: [
            {
              type: 'task-list',
              entityType: 'task',
              actions: ['expand', 'edit'],
              config: { planId: plan.id },
            },
          ],
        }
      }
      return {
        markdown: `Could not find a plan with code "${code}".`,
        components: [],
      }
    }

    // ── "create goal {description}" ──────────────────────────────────────
    const createGoalMatch = msg.match(
      /^(?:create|add)\s+goal\s+(.+)/i,
    )
    if (createGoalMatch) {
      const description = createGoalMatch[1]!.trim()
      // Get first category to assign
      const firstCat = await db.query.categories.findFirst()
      if (firstCat) {
        const now = Date.now()
        const id = nanoid()
        const code = `DRAFT-${id.slice(0, 4).toUpperCase()}`
        await db.insert(goals).values({
          id,
          categoryId: firstCat.id,
          parentGoalId: null,
          code,
          statement: description,
          type: 'achieve',
          priority: 'medium',
          status: 'draft',
          createdAt: now,
          updatedAt: now,
        })
        return {
          markdown: `I've drafted a new goal **${code}** for your review. Want me to generate sub-goals and plans?`,
          components: [
            {
              type: 'goal-card',
              entityType: 'goal',
              entityId: id,
              actions: ['approve', 'edit', 'cancel'],
            },
            {
              type: 'option-selector',
              config: {
                options: [
                  { label: 'Yes, generate all', value: 'yes' },
                  { label: 'No, just the goal', value: 'no' },
                ],
              },
            },
          ],
        }
      }
    }

    // ── "show" or "list" + entity type (generic list commands) ──────────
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

    // ── "edit" or "update" + entity type (generic) ───────────────────────
    if (this.matches(msg, ['edit', 'change', 'update'], ['goal'])) {
      return {
        markdown:
          'To edit a specific goal, use: `edit {CODE} {field} to {value}`\nFor example: `edit RG-001 priority to high`',
        components: [],
      }
    }

    // ── Default ──────────────────────────────────────────────────────────
    return {
      markdown: `I understand your request: "${userMessage}". Here are some things I can do:\n\n- **show {code}** — view a specific entity\n- **trace {code}** — trace lineage to mission\n- **search {query}** — search across all entities\n- **decompose {code}** — show goal tree\n- **plans for {code}** — list plans for a goal\n- **tasks for {code}** — list tasks for a plan\n- **generate tasks for {code}** — review tasks for a plan\n- **create goal {description}** — draft a new goal\n- **edit {code} {field} to {value}** — propose a change\n- **delete {code}** — delete an entity\n- **list goals/plans/tasks/actions** — show all entities`,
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

  /**
   * Look up any entity by its code across goals, plans, tasks, actions, categories
   */
  private async lookupByCode(code: string) {
    const goal = await db.query.goals.findFirst({
      where: eq(goals.code, code),
    })
    if (goal) return { entityType: 'goal' as const, entity: goal }

    const plan = await db.query.plans.findFirst({
      where: eq(plans.code, code),
    })
    if (plan) return { entityType: 'plan' as const, entity: plan }

    const task = await db.query.tasks.findFirst({
      where: eq(tasks.code, code),
    })
    if (task) return { entityType: 'task' as const, entity: task }

    const action = await db.query.actions.findFirst({
      where: eq(actions.code, code),
    })
    if (action) return { entityType: 'action' as const, entity: action }

    const category = await db.query.categories.findFirst({
      where: eq(categories.code, code),
    })
    if (category)
      return { entityType: 'category' as const, entity: category }

    return null
  }

  /**
   * Get cascade info for delete confirmation
   */
  private async getCascadeInfo(
    entityType: string,
    entityId: string,
  ): Promise<Array<{ count: number; label: string }>> {
    const items: Array<{ count: number; label: string }> = []

    if (entityType === 'goal') {
      // Count child goals
      const childGoals = await db
        .select({ count: sql<number>`count(*)` })
        .from(goals)
        .where(eq(goals.parentGoalId, entityId))
      if (childGoals[0] && childGoals[0].count > 0)
        items.push({ count: childGoals[0].count, label: 'sub-goals' })

      // Count plans
      const goalPlans = await db
        .select({ count: sql<number>`count(*)` })
        .from(plans)
        .where(eq(plans.goalId, entityId))
      if (goalPlans[0] && goalPlans[0].count > 0)
        items.push({ count: goalPlans[0].count, label: 'plans' })

      // Count obstacles
      const goalObstacles = await db
        .select({ count: sql<number>`count(*)` })
        .from(obstacles)
        .where(eq(obstacles.goalId, entityId))
      if (goalObstacles[0] && goalObstacles[0].count > 0)
        items.push({ count: goalObstacles[0].count, label: 'obstacles' })
    } else if (entityType === 'plan') {
      const planTasks = await db
        .select({ count: sql<number>`count(*)` })
        .from(tasks)
        .where(eq(tasks.planId, entityId))
      if (planTasks[0] && planTasks[0].count > 0)
        items.push({ count: planTasks[0].count, label: 'tasks' })
    } else if (entityType === 'task') {
      const taskActions = await db
        .select({ count: sql<number>`count(*)` })
        .from(actions)
        .where(eq(actions.taskId, entityId))
      if (taskActions[0] && taskActions[0].count > 0)
        items.push({ count: taskActions[0].count, label: 'actions' })
    }

    return items
  }

  private camelCase(str: string): string {
    return str.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
  }
}

export const mockAgent = new MockAgentService()
