import { api } from '../../../api/api'
import { homeEndpoints } from '../config/homeEndpoints'
import type { PetPage } from '../types/homeTypes'
export const getPets = async (signal: AbortSignal, page: number) => {
  const { data } = await api.get<PetPage>(homeEndpoints.pets, {
    params: { page, pageSize: 12 },
    signal,
  })
  return data
}
