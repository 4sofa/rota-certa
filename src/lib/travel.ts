import { flightOffers, stayOffers, stayTypeOptions } from '../data/mockTravelData'
import type {
  BudgetTier,
  CombinationRecommendation,
  FavoriteItem,
  FlightOffer,
  FlightSort,
  SearchCriteria,
  StayOffer,
  StaySort,
  StayType,
  TripSummary,
} from '../types'

const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

const compactCurrencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
})

export function formatCurrency(value: number) {
  return currencyFormatter.format(value)
}

export function formatCompactCurrency(value: number) {
  return compactCurrencyFormatter.format(value)
}

export function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60

  if (remainingMinutes === 0) {
    return `${hours}h`
  }

  return `${hours}h ${remainingMinutes}min`
}

export function formatTravelDate(dateInput: string, time: string) {
  const date = new Date(`${dateInput}T${time}:00`)

  return new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function nightsBetween(departureDate: string, returnDate: string) {
  const departure = new Date(`${departureDate}T00:00:00`)
  const arrival = new Date(`${returnDate}T00:00:00`)
  const diff = arrival.getTime() - departure.getTime()
  const nights = Math.ceil(diff / 86_400_000)

  return Number.isFinite(nights) && nights > 0 ? nights : 1
}

export function getStayTypeLabel(type: StayType) {
  return stayTypeOptions.find((option) => option.value === type)?.label ?? type
}

function budgetMatchesFlight(flight: FlightOffer, tier: BudgetTier) {
  switch (tier) {
    case 'economico':
      return flight.pricePerPerson <= 1_100
    case 'medio':
      return flight.pricePerPerson <= 1_450
    case 'custo-beneficio':
      return flight.pricePerPerson <= 1_600 && flightValueScore(flight) >= 52
    case 'premium':
      return (
        flight.pricePerPerson >= 1_350 ||
        flight.cabin !== 'Econômica' ||
        flight.stops === 0
      )
  }
}

function budgetMatchesStay(stay: StayOffer, tier: BudgetTier) {
  switch (tier) {
    case 'economico':
      return stay.nightlyPrice <= 280
    case 'medio':
      return stay.nightlyPrice <= 430
    case 'custo-beneficio':
      return stay.nightlyPrice <= 540 && stay.rating >= 8.5
    case 'premium':
      return stay.nightlyPrice >= 430 || stay.rating >= 9.2
  }
}

export function filterFlights(criteria: SearchCriteria) {
  return flightOffers.filter(
    (flight) =>
      flight.origin === criteria.origin &&
      flight.destination === criteria.destination &&
      budgetMatchesFlight(flight, criteria.budgetTier),
  )
}

export function filterStays(criteria: SearchCriteria) {
  return stayOffers.filter(
    (stay) =>
      stay.destination === criteria.destination &&
      criteria.stayTypes.includes(stay.type) &&
      budgetMatchesStay(stay, criteria.budgetTier),
  )
}

export function flightValueScore(flight: FlightOffer) {
  const priceScore = Math.max(0, 100 - flight.pricePerPerson / 18)
  const durationScore = Math.max(0, 100 - flight.durationMinutes / 7)
  const stopsScore = Math.max(0, 100 - flight.stops * 24)

  return Math.round(priceScore * 0.5 + durationScore * 0.32 + stopsScore * 0.18)
}

export function stayValueScore(stay: StayOffer) {
  const priceScore = Math.max(0, 100 - stay.nightlyPrice / 8)
  const ratingScore = stay.rating * 10
  const locationScore =
    stay.distanceToBeachMeters > 0
      ? Math.max(35, 100 - stay.distanceToBeachMeters / 10)
      : Math.max(35, 100 - stay.distanceToCenterKm * 10)

  return Math.round(priceScore * 0.38 + ratingScore * 0.38 + locationScore * 0.24)
}

export function sortFlights(flights: FlightOffer[], sort: FlightSort) {
  return [...flights].sort((a, b) => {
    switch (sort) {
      case 'price':
        return a.pricePerPerson - b.pricePerPerson
      case 'duration':
        return a.durationMinutes - b.durationMinutes
      case 'value':
        return flightValueScore(b) - flightValueScore(a)
      case 'departure':
        return a.departureTime.localeCompare(b.departureTime)
      case 'airline':
        return a.airline.localeCompare(b.airline)
      case 'stops':
        return a.stops - b.stops
    }
  })
}

export function sortStays(stays: StayOffer[], sort: StaySort) {
  return [...stays].sort((a, b) => {
    switch (sort) {
      case 'price':
        return a.nightlyPrice - b.nightlyPrice
      case 'rating':
        return b.rating - a.rating
      case 'value':
        return stayValueScore(b) - stayValueScore(a)
      case 'location':
        return (
          a.distanceToBeachMeters -
          b.distanceToBeachMeters +
          (a.distanceToCenterKm - b.distanceToCenterKm) * 10
        )
    }
  })
}

export function calculateSummary(
  flights: FlightOffer[],
  stays: StayOffer[],
  travellers: number,
  nights: number,
): TripSummary {
  const minFlightPrice = minValue(flights.map((flight) => flight.pricePerPerson))
  const averageFlightPrice = averageValue(
    flights.map((flight) => flight.pricePerPerson),
  )
  const minStayNightly = minValue(stays.map((stay) => stay.nightlyPrice))
  const averageStayNightly = averageValue(stays.map((stay) => stay.nightlyPrice))
  const cheapestStay = [...stays].sort(
    (a, b) => a.nightlyPrice + a.taxesAndFees - (b.nightlyPrice + b.taxesAndFees),
  )[0]

  return {
    flightCount: flights.length,
    stayCount: stays.length,
    minFlightPrice,
    averageFlightPrice,
    minStayNightly,
    averageStayNightly,
    estimatedTotal:
      minFlightPrice !== null && cheapestStay
        ? minFlightPrice * travellers +
          cheapestStay.nightlyPrice * nights +
          cheapestStay.taxesAndFees
        : null,
  }
}

function minValue(values: number[]) {
  if (values.length === 0) {
    return null
  }

  return Math.min(...values)
}

function averageValue(values: number[]) {
  if (values.length === 0) {
    return null
  }

  return values.reduce((total, value) => total + value, 0) / values.length
}

function combinationTotal(
  flight: FlightOffer,
  stay: StayOffer,
  travellers: number,
  nights: number,
) {
  return flight.pricePerPerson * travellers + stay.nightlyPrice * nights + stay.taxesAndFees
}

function buildCombination(
  flight: FlightOffer,
  stay: StayOffer,
  criteria: SearchCriteria,
): CombinationRecommendation {
  const nights = nightsBetween(criteria.departureDate, criteria.returnDate)
  const total = combinationTotal(flight, stay, criteria.travellers, nights)
  const score = Math.round(flightValueScore(flight) * 0.45 + stayValueScore(stay) * 0.55)

  return {
    id: makeComboFavoriteId(flight.id, stay.id),
    flight,
    stay,
    total,
    perPerson: total / criteria.travellers,
    score,
    tags: [],
    reason: `${flight.airline} com ${stay.name}`,
  }
}

export function buildCombinationRecommendations(
  flights: FlightOffer[],
  stays: StayOffer[],
  criteria: SearchCriteria,
) {
  const combinations = flights.flatMap((flight) =>
    stays.map((stay) => buildCombination(flight, stay, criteria)),
  )

  if (combinations.length === 0) {
    return []
  }

  const recommendations: CombinationRecommendation[] = []

  function addRecommendation(tag: string, combo: CombinationRecommendation, reason: string) {
    const existing = recommendations.find((item) => item.id === combo.id)

    if (existing) {
      existing.tags = Array.from(new Set([...existing.tags, tag]))
      existing.reason = `${existing.reason} · ${reason}`
      return
    }

    recommendations.push({
      ...combo,
      tags: [tag],
      reason,
    })
  }

  const cheapest = [...combinations].sort((a, b) => a.total - b.total)[0]
  const bestValue = [...combinations].sort((a, b) => b.score - a.score)[0]
  const comfortable = [...combinations].sort(
    (a, b) =>
      b.stay.rating * 12 +
      (b.flight.stops === 0 ? 12 : 0) -
      b.stay.distanceToCenterKm -
      (a.stay.rating * 12 + (a.flight.stops === 0 ? 12 : 0) - a.stay.distanceToCenterKm),
  )[0]
  const recommended = pickRecommendedCombination(combinations, criteria)

  addRecommendation('Mais barata', cheapest, 'menor custo total estimado')
  addRecommendation('Custo-benefício', bestValue, 'melhor equilíbrio entre preço, tempo e nota')
  addRecommendation('Mais confortável', comfortable, 'menos atrito na viagem e melhor estadia')
  addRecommendation('Recomendada', recommended, 'mais alinhada à preferência selecionada')

  return recommendations
}

function pickRecommendedCombination(
  combinations: CombinationRecommendation[],
  criteria: SearchCriteria,
) {
  if (criteria.preference === 'menor-preco' || criteria.tripStyle === 'economica') {
    return [...combinations].sort((a, b) => a.total - b.total)[0]
  }

  if (criteria.preference === 'melhor-avaliacao') {
    return [...combinations].sort((a, b) => b.stay.rating - a.stay.rating)[0]
  }

  if (criteria.preference === 'melhor-localizacao') {
    return [...combinations].sort(
      (a, b) =>
        a.stay.distanceToBeachMeters -
        b.stay.distanceToBeachMeters +
        (a.stay.distanceToCenterKm - b.stay.distanceToCenterKm) * 10,
    )[0]
  }

  if (criteria.tripStyle === 'familia') {
    return [...combinations].sort((a, b) => {
      const aFamilyBoost = a.stay.type === 'apartamento' || a.stay.type === 'hotel' ? 1 : 0
      const bFamilyBoost = b.stay.type === 'apartamento' || b.stay.type === 'hotel' ? 1 : 0

      return b.score + bFamilyBoost * 8 - (a.score + aFamilyBoost * 8)
    })[0]
  }

  if (criteria.tripStyle === 'luxo' || criteria.budgetTier === 'premium') {
    return [...combinations].sort(
      (a, b) =>
        b.stay.rating * 12 +
        (b.flight.cabin === 'Premium Economy' ? 8 : 0) -
        (a.stay.rating * 12 + (a.flight.cabin === 'Premium Economy' ? 8 : 0)),
    )[0]
  }

  return [...combinations].sort((a, b) => b.score - a.score)[0]
}

export function makeFlightFavoriteId(flightId: string) {
  return `flight:${encodeURIComponent(flightId)}`
}

export function makeStayFavoriteId(stayId: string) {
  return `stay:${encodeURIComponent(stayId)}`
}

export function makeComboFavoriteId(flightId: string, stayId: string) {
  return `combo:${encodeURIComponent(flightId)}:${encodeURIComponent(stayId)}`
}

function readFavoriteParts(favoriteId: string) {
  const [kind, firstId = '', secondId = ''] = favoriteId.split(':')

  return {
    kind,
    firstId: decodeURIComponent(firstId),
    secondId: decodeURIComponent(secondId),
  }
}

export function createFavoriteItems(
  favoriteIds: string[],
  criteria: SearchCriteria,
  flights: FlightOffer[] = flightOffers,
  stays: StayOffer[] = stayOffers,
): FavoriteItem[] {
  const nights = nightsBetween(criteria.departureDate, criteria.returnDate)

  return favoriteIds.flatMap((favoriteId) => {
    const { kind, firstId, secondId } = readFavoriteParts(favoriteId)

    if (kind === 'flight') {
      const flight = flights.find((offer) => offer.id === firstId)

      if (!flight) {
        return []
      }

      return {
        id: favoriteId,
        kind: 'flight' as const,
        title: `${flight.airline} ${flight.flightCode}`,
        subtitle: `${flight.origin} para ${flight.destination}`,
        priceLabel: `${formatCurrency(flight.pricePerPerson)} por pessoa`,
        meta: `${formatDuration(flight.durationMinutes)} · ${flight.stops} escala(s)`,
        redirectUrl: flight.redirectUrl,
      }
    }

    if (kind === 'stay') {
      const stay = stays.find((offer) => offer.id === firstId)

      if (!stay) {
        return []
      }

      return {
        id: favoriteId,
        kind: 'stay' as const,
        title: stay.name,
        subtitle: `${getStayTypeLabel(stay.type)} em ${stay.neighborhood}`,
        priceLabel: `${formatCurrency(stay.nightlyPrice)} por noite`,
        meta: `Nota ${stay.rating.toFixed(1)} · ${stay.reviews} avaliações`,
        redirectUrl: stay.redirectUrl,
      }
    }

    if (kind === 'combo' && secondId) {
      const flight = flights.find((offer) => offer.id === firstId)
      const stay = stays.find((offer) => offer.id === secondId)

      if (!flight || !stay) {
        return []
      }

      const total = combinationTotal(flight, stay, criteria.travellers, nights)

      return {
        id: favoriteId,
        kind: 'combo' as const,
        title: `${flight.airline} + ${stay.name}`,
        subtitle: `${flight.origin} para ${flight.destination}`,
        priceLabel: `${formatCurrency(total)} estimado`,
        meta: `${nights} noite(s) · ${formatCurrency(total / criteria.travellers)} por pessoa`,
        redirectUrl: flight.redirectUrl,
      }
    }

    return []
  })
}
