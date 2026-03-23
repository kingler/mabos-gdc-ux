import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getPlans,
  getPlan,
  createPlan,
  updatePlan,
  deletePlan,
} from '#/server/functions/plans'

export function usePlans(filters?: {
  goalId?: string
  projectId?: string
  status?: string
}) {
  return useQuery({
    queryKey: ['plans', filters],
    queryFn: () => getPlans({ data: filters }),
  })
}

export function usePlan(id: string | null) {
  return useQuery({
    queryKey: ['plan', id],
    queryFn: () => getPlan({ data: id! }),
    enabled: !!id,
  })
}

export function useCreatePlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: Parameters<typeof createPlan>[0]['data']) =>
      createPlan({ data }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['plans'] })
    },
  })
}

export function useUpdatePlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: Parameters<typeof updatePlan>[0]['data']) =>
      updatePlan({ data }),
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['plans'] })
      void queryClient.invalidateQueries({ queryKey: ['plan', variables.id] })
    },
  })
}

export function useDeletePlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deletePlan({ data: id }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['plans'] })
    },
  })
}
