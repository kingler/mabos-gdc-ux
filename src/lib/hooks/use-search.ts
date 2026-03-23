import { useQuery } from '@tanstack/react-query'
import { searchEntities } from '#/server/functions/search'

export function useEntitySearch(query: string) {
  return useQuery({
    queryKey: ['search', query],
    queryFn: () => searchEntities({ data: query }),
    enabled: query.length >= 2,
    staleTime: 30_000,
  })
}
