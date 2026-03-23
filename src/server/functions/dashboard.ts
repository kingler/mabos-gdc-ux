import { createServerFn } from '@tanstack/react-start'
import { db } from '../db'
import { goals, plans, tasks, actions } from '../db/schema'
import { count, eq } from 'drizzle-orm'

export const getDashboardStats = createServerFn({ method: 'GET' }).handler(
  async () => {
    const [goalCount] = await db.select({ count: count() }).from(goals)
    const [planCount] = await db.select({ count: count() }).from(plans)
    const [taskCount] = await db.select({ count: count() }).from(tasks)
    const [actionCount] = await db.select({ count: count() }).from(actions)

    const categoriesList = await db.query.categories.findMany({
      orderBy: (c, { asc }) => [asc(c.sortOrder)],
    })

    // Goals by category
    const goalsByCategory = await Promise.all(
      categoriesList.map(async (cat) => {
        const [{ count: goalCt }] = await db
          .select({ count: count() })
          .from(goals)
          .where(eq(goals.categoryId, cat.id))
        return { category: cat.name, code: cat.code, count: goalCt }
      }),
    )

    // Goals by priority
    const goalsByPriority = await Promise.all(
      (['critical', 'high', 'medium', 'low'] as const).map(async (p) => {
        const [{ count: ct }] = await db
          .select({ count: count() })
          .from(goals)
          .where(eq(goals.priority, p))
        return { priority: p, count: ct }
      }),
    )

    return {
      totals: {
        goals: goalCount.count,
        plans: planCount.count,
        tasks: taskCount.count,
        actions: actionCount.count,
      },
      goalsByCategory,
      goalsByPriority,
    }
  },
)
