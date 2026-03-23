import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getActions,
  getAction,
  createAction,
  updateAction,
  deleteAction,
} from '#/server/functions/actions'

export function useActions(filters?: {
  taskId?: string
  type?: string
  tool?: string
  status?: string
}) {
  return useQuery({
    queryKey: ['actions', filters],
    queryFn: () => getActions({ data: filters }),
  })
}

export function useAction(id: string | null) {
  return useQuery({
    queryKey: ['action', id],
    queryFn: () => getAction({ data: id! }),
    enabled: !!id,
  })
}

export function useCreateAction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: Parameters<typeof createAction>[0]['data']) =>
      createAction({ data }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['actions'] })
    },
  })
}

export function useUpdateAction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: Parameters<typeof updateAction>[0]['data']) =>
      updateAction({ data }),
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['actions'] })
      void queryClient.invalidateQueries({ queryKey: ['action', variables.id] })
    },
  })
}

export function useDeleteAction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteAction({ data: id }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['actions'] })
    },
  })
}
