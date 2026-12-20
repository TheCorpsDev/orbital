import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { api, unwrap } from './client'
import type { SearchResults } from '@/types/api'

/** Ricerca ⌘K (dal secondo carattere). */
export function useSearch(term: string) {
  const q = term.trim()
  return useQuery({
    queryKey: ['search', q],
    enabled: q.length >= 2,
    placeholderData: keepPreviousData,
    queryFn: () => unwrap<SearchResults>(api.get('/search', { params: { q } })),
  })
}
