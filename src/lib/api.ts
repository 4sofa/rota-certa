import type { SearchCriteria, TravelSearchResponse } from '../types'

export async function searchTravel(
  criteria: SearchCriteria,
  signal?: AbortSignal,
): Promise<TravelSearchResponse> {
  const response = await fetch('/api/travel/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(criteria),
    signal,
  })
  const payload = await response.json()

  if (!response.ok) {
    throw new Error(payload.error?.message ?? 'Erro ao consultar dados reais.')
  }

  return payload
}
