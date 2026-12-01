import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { useDojoApi } from '../../api/DojoApiContext'
import type { CriterionInput } from '../../api/client'

export function useCriteria(enabled = true) {
  const api = useDojoApi()
  return useQuery({ queryKey: ['criteria'], queryFn: () => api.listCriteria(), enabled })
}

/** Every change refreshes the list, so the backtest log's dropdowns stay current. */
export function useCriterionMutations() {
  const api = useDojoApi()
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['criteria'] })

  return {
    create: useMutation({
      mutationFn: (input: CriterionInput) => api.createCriterion(input),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: ({ id, input }: { id: number; input: CriterionInput }) => api.updateCriterion(id, input),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: number) => api.deleteCriterion(id),
      onSuccess: refresh,
    }),
  }
}
