export type {
  Goal,
  Plan,
  Task,
  Action,
  Category,
  Project,
  Obstacle,
  Mission,
} from '#/server/db/schema'

export type Priority = 'critical' | 'high' | 'medium' | 'low'
export type GoalType = 'achieve' | 'maintain'
export type TaskExecutionMode = 'sequential' | 'concurrent'
export type ActionType = 'api_call' | 'compute' | 'transform' | 'store'
export type EntityStatus = 'draft' | 'pending' | 'active' | 'completed' | 'failed'

export interface EntityCardActions {
  onEdit?: (id: string) => void
  onDelete?: (id: string) => void
  onExpand?: (id: string) => void
}
