import { useQuery } from '@tanstack/react-query'
import { getDashboardStats } from '#/server/functions/dashboard'

export function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => getDashboardStats(),
  })
}
