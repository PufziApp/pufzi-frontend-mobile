import { useInfiniteQuery } from '@tanstack/react-query'
import { getPets } from '../api/homeApi'
export const useHomePets = () =>
  useInfiniteQuery({
    queryKey: ['home', 'pets'],
    initialPageParam: 1,
    queryFn: ({ signal, pageParam }) => getPets(signal, pageParam),
    getNextPageParam: (last, pages) =>
      last.items.length && pages.flatMap(p => p.items).length < last.totalCount
        ? pages.length + 1
        : undefined,
    gcTime: 0,
    retry: 1,
  })
