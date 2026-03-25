import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getWorkspaceWithMission,
  updateWorkspace,
  saveMissionVision,
} from '#/server/functions/workspace'
import { getBmcBlocks, updateBmcBlock } from '#/server/functions/bmc'
import {
  getDocuments,
  generateBusinessPlan,
  generateBmcCanvas,
} from '#/server/functions/documents'

// ─── Workspace ──────────────────────────────────────────────────────────────

export function useWorkspace() {
  return useQuery({
    queryKey: ['workspace'],
    queryFn: () => getWorkspaceWithMission(),
  })
}

export function useUpdateWorkspace() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      id: string
      updates: Partial<{
        companyName: string
        industry: string
        stage: string
        logoUrl: string
        website: string
        foundedYear: number
      }>
    }) => updateWorkspace({ data: input }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['workspace'] })
    },
  })
}

export function useSaveMissionVision() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      workspaceId: string
      statement: string
      vision?: string
      valuesJson?: string
    }) => saveMissionVision({ data: input }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['workspace'] })
    },
  })
}

// ─── BMC Blocks ─────────────────────────────────────────────────────────────

export function useBmcBlocks(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ['bmc-blocks', workspaceId],
    queryFn: () => getBmcBlocks({ data: { workspaceId: workspaceId! } }),
    enabled: !!workspaceId,
  })
}

export function useUpdateBmcBlock() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: {
      id: string
      itemsJson?: string
      agentNotes?: string
      researchSummary?: string
    }) => updateBmcBlock({ data: input }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['bmc-blocks'] })
    },
  })
}

// ─── Documents ──────────────────────────────────────────────────────────────

export function useDocuments(workspaceId: string | undefined) {
  return useQuery({
    queryKey: ['documents', workspaceId],
    queryFn: () => getDocuments({ data: { workspaceId: workspaceId! } }),
    enabled: !!workspaceId,
  })
}

export function useGenerateBusinessPlan() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (workspaceId: string) =>
      generateBusinessPlan({ data: { workspaceId } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['documents'] })
    },
  })
}

export function useGenerateBmcCanvas() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (workspaceId: string) =>
      generateBmcCanvas({ data: { workspaceId } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['documents'] })
    },
  })
}
