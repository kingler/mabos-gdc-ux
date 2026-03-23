import { createServerFn } from '@tanstack/react-start'
import { db } from '../db'
import { goals, plans, tasks, actions, obstacles } from '../db/schema'
import { eq, sql } from 'drizzle-orm'

export interface ImpactItem {
  entityType: string
  count: number
  description: string
  severity: 'high' | 'medium' | 'low'
}

export const getImpactAnalysis = createServerFn({ method: 'GET' })
  .inputValidator(
    (input: { entityType: string; entityId: string; changeType: 'update' | 'delete' }) => input,
  )
  .handler(async ({ data }) => {
    const impacts: ImpactItem[] = []

    if (data.entityType === 'goal') {
      // Count child goals
      const childGoals = await db
        .select({ count: sql<number>`count(*)` })
        .from(goals)
        .where(eq(goals.parentGoalId, data.entityId))
      const childCount = childGoals[0]?.count ?? 0
      if (childCount > 0) {
        impacts.push({
          entityType: 'goal',
          count: childCount,
          description: `${childCount} sub-goal${childCount > 1 ? 's' : ''} will ${data.changeType === 'delete' ? 'be orphaned' : 'be affected'}`,
          severity: childCount > 3 ? 'high' : childCount > 1 ? 'medium' : 'low',
        })
      }

      // Count plans under this goal
      const goalPlans = await db
        .select({ count: sql<number>`count(*)` })
        .from(plans)
        .where(eq(plans.goalId, data.entityId))
      const planCount = goalPlans[0]?.count ?? 0
      if (planCount > 0) {
        impacts.push({
          entityType: 'plan',
          count: planCount,
          description: `${planCount} plan${planCount > 1 ? 's' : ''} will ${data.changeType === 'delete' ? 'be deleted' : 'be affected'}`,
          severity: planCount > 2 ? 'high' : 'medium',
        })
      }

      // Count tasks under those plans
      const goalPlansList = await db
        .select({ id: plans.id })
        .from(plans)
        .where(eq(plans.goalId, data.entityId))
      let taskCount = 0
      for (const p of goalPlansList) {
        const planTasks = await db
          .select({ count: sql<number>`count(*)` })
          .from(tasks)
          .where(eq(tasks.planId, p.id))
        taskCount += planTasks[0]?.count ?? 0
      }
      if (taskCount > 0) {
        impacts.push({
          entityType: 'task',
          count: taskCount,
          description: `${taskCount} task${taskCount > 1 ? 's' : ''} will ${data.changeType === 'delete' ? 'be deleted' : 'be affected'}`,
          severity: taskCount > 5 ? 'high' : taskCount > 2 ? 'medium' : 'low',
        })
      }

      // Count actions under those tasks
      let actionCount = 0
      for (const p of goalPlansList) {
        const planTasksList = await db
          .select({ id: tasks.id })
          .from(tasks)
          .where(eq(tasks.planId, p.id))
        for (const t of planTasksList) {
          const taskActions = await db
            .select({ count: sql<number>`count(*)` })
            .from(actions)
            .where(eq(actions.taskId, t.id))
          actionCount += taskActions[0]?.count ?? 0
        }
      }
      if (actionCount > 0) {
        impacts.push({
          entityType: 'action',
          count: actionCount,
          description: `${actionCount} action${actionCount > 1 ? 's' : ''} will ${data.changeType === 'delete' ? 'be deleted' : 'be affected'}`,
          severity: actionCount > 5 ? 'high' : actionCount > 2 ? 'medium' : 'low',
        })
      }

      // Count obstacles
      const goalObstacles = await db
        .select({ count: sql<number>`count(*)` })
        .from(obstacles)
        .where(eq(obstacles.goalId, data.entityId))
      const obstacleCount = goalObstacles[0]?.count ?? 0
      if (obstacleCount > 0) {
        impacts.push({
          entityType: 'obstacle',
          count: obstacleCount,
          description: `${obstacleCount} obstacle${obstacleCount > 1 ? 's' : ''} will ${data.changeType === 'delete' ? 'be deleted' : 'be affected'}`,
          severity: 'low',
        })
      }
    } else if (data.entityType === 'plan') {
      // Count tasks under this plan
      const planTasks = await db
        .select({ count: sql<number>`count(*)` })
        .from(tasks)
        .where(eq(tasks.planId, data.entityId))
      const taskCount = planTasks[0]?.count ?? 0
      if (taskCount > 0) {
        impacts.push({
          entityType: 'task',
          count: taskCount,
          description: `${taskCount} task${taskCount > 1 ? 's' : ''} will ${data.changeType === 'delete' ? 'be deleted' : 'be affected'}`,
          severity: taskCount > 5 ? 'high' : taskCount > 2 ? 'medium' : 'low',
        })
      }

      // Count actions under those tasks
      const planTasksList = await db
        .select({ id: tasks.id })
        .from(tasks)
        .where(eq(tasks.planId, data.entityId))
      let actionCount = 0
      for (const t of planTasksList) {
        const taskActions = await db
          .select({ count: sql<number>`count(*)` })
          .from(actions)
          .where(eq(actions.taskId, t.id))
        actionCount += taskActions[0]?.count ?? 0
      }
      if (actionCount > 0) {
        impacts.push({
          entityType: 'action',
          count: actionCount,
          description: `${actionCount} action${actionCount > 1 ? 's' : ''} will ${data.changeType === 'delete' ? 'be deleted' : 'be affected'}`,
          severity: actionCount > 5 ? 'high' : actionCount > 2 ? 'medium' : 'low',
        })
      }
    } else if (data.entityType === 'task') {
      // Count actions under this task
      const taskActions = await db
        .select({ count: sql<number>`count(*)` })
        .from(actions)
        .where(eq(actions.taskId, data.entityId))
      const actionCount = taskActions[0]?.count ?? 0
      if (actionCount > 0) {
        impacts.push({
          entityType: 'action',
          count: actionCount,
          description: `${actionCount} action${actionCount > 1 ? 's' : ''} will ${data.changeType === 'delete' ? 'be deleted' : 'be affected'}`,
          severity: actionCount > 3 ? 'high' : actionCount > 1 ? 'medium' : 'low',
        })
      }
    }

    return impacts
  })
