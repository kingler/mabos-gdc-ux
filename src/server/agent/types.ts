export type ComponentType =
  | 'goal-card' | 'plan-card' | 'task-card' | 'action-card'
  | 'goal-list' | 'plan-list' | 'task-list' | 'action-list'
  | 'goal-tree' | 'plan-task-action-tree'
  | 'trace-chain' | 'diff-view' | 'delete-confirmation'
  | 'batch-approval' | 'dag-fragment' | 'inline-edit-form'
  | 'impact-analysis' | 'option-selector'
  | 'pipeline-progress'

export type EntityType = 'goal' | 'plan' | 'task' | 'action' | 'category' | 'project' | 'obstacle'

export interface ChatComponentRef {
  type: ComponentType
  entityType?: EntityType
  entityId?: string
  actions?: string[] // e.g., ["edit", "delete", "expand"]
  config?: Record<string, unknown>
}

export interface AgentResponse {
  markdown: string
  components: ChatComponentRef[]
}
