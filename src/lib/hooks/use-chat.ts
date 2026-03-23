import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getThreads,
  getThread,
  createThread,
  sendMessage,
  deleteThread,
} from '#/server/functions/chat'

export function useChatThreads() {
  return useQuery({
    queryKey: ['chat-threads'],
    queryFn: () => getThreads(),
  })
}

export function useChatThread(threadId: string | null) {
  return useQuery({
    queryKey: ['chat-thread', threadId],
    queryFn: () => getThread({ data: threadId! }),
    enabled: !!threadId,
  })
}

export function useCreateThread() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (title: string) => createThread({ data: { title } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['chat-threads'] })
    },
  })
}

export function useSendMessage() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { threadId: string; content: string }) =>
      sendMessage({ data: input }),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: ['chat-thread', variables.threadId],
      })
      // Invalidate entity queries since the agent may have created/updated/deleted entities
      void queryClient.invalidateQueries({ queryKey: ['goals'] })
      void queryClient.invalidateQueries({ queryKey: ['plans'] })
      void queryClient.invalidateQueries({ queryKey: ['tasks'] })
      void queryClient.invalidateQueries({ queryKey: ['actions'] })
      void queryClient.invalidateQueries({ queryKey: ['categories'] })
      void queryClient.invalidateQueries({ queryKey: ['projects'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard-stats'] })
    },
  })
}

export function useDeleteThread() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteThread({ data: id }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['chat-threads'] })
    },
  })
}
