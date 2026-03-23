import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getGoals,
  getGoal,
  getGoalTree,
  createGoal,
  updateGoal,
  deleteGoal,
} from '#/server/functions/goals'
import { getCategories } from '#/server/functions/categories'

export function useGoals(filters?: {
  categoryId?: string
  type?: string
  priority?: string
  parentGoalId?: string | null
  status?: string
}) {
  return useQuery({
    queryKey: ['goals', filters],
    queryFn: () => getGoals({ data: filters }),
  })
}

export function useGoal(id: string | null) {
  return useQuery({
    queryKey: ['goal', id],
    queryFn: () => getGoal({ data: id! }),
    enabled: !!id,
  })
}

export function useGoalTree(rootGoalId: string | null) {
  return useQuery({
    queryKey: ['goal-tree', rootGoalId],
    queryFn: () => getGoalTree({ data: rootGoalId! }),
    enabled: !!rootGoalId,
  })
}

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: () => getCategories(),
  })
}

export function useCreateGoal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: Parameters<typeof createGoal>[0]['data']) =>
      createGoal({ data }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['goals'] })
    },
  })
}

export function useUpdateGoal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: Parameters<typeof updateGoal>[0]['data']) =>
      updateGoal({ data }),
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['goals'] })
      void queryClient.invalidateQueries({ queryKey: ['goal', variables.id] })
      void queryClient.invalidateQueries({ queryKey: ['goal-tree'] })
    },
  })
}

export function useDeleteGoal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteGoal({ data: id }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['goals'] })
      void queryClient.invalidateQueries({ queryKey: ['goal-tree'] })
    },
  })
}
