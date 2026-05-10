export type BudgetTier = 'economico' | 'medio' | 'custo-beneficio' | 'premium'

export type TripStyle =
  | 'economica'
  | 'conforto'
  | 'romantica'
  | 'familia'
  | 'luxo'

export type Preference =
  | 'menor-preco'
  | 'melhor-localizacao'
  | 'melhor-avaliacao'
  | 'custo-beneficio'

export type StayType = 'pousada' | 'hotel' | 'apartamento' | 'cabana'

export type TabId = 'flights' | 'stays' | 'combos' | 'favorites'

export type FlightSort =
  | 'price'
  | 'duration'
  | 'value'
  | 'departure'
  | 'airline'
  | 'stops'

export type StaySort = 'price' | 'rating' | 'value' | 'location'

export interface SearchCriteria {
  origin: string
  destination: string
  departureDate: string
  returnDate: string
  travellers: number
  budgetTier: BudgetTier
  tripStyle: TripStyle
  preference: Preference
  stayTypes: StayType[]
}

export interface FlightOffer {
  id: string
  origin: string
  destination: string
  airline: string
  flightCode: string
  departureTime: string
  arrivalTime: string
  durationMinutes: number
  stops: number
  stopover: string
  cabin: string
  pricePerPerson: number
  provider: string
  redirectUrl: string
}

export interface StayOffer {
  id: string
  destination: string
  name: string
  type: StayType
  neighborhood: string
  rating: number
  reviews: number
  nightlyPrice: number
  taxesAndFees: number
  distanceToBeachMeters: number
  distanceToCenterKm: number
  cancellation: string
  provider: string
  imageUrl: string
  redirectUrl: string
}

export interface TripSummary {
  flightCount: number
  stayCount: number
  minFlightPrice: number | null
  averageFlightPrice: number | null
  minStayNightly: number | null
  averageStayNightly: number | null
  estimatedTotal: number | null
}

export interface CombinationRecommendation {
  id: string
  flight: FlightOffer
  stay: StayOffer
  total: number
  perPerson: number
  score: number
  tags: string[]
  reason: string
}

export interface FavoriteItem {
  id: string
  kind: 'flight' | 'stay' | 'combo'
  title: string
  subtitle: string
  priceLabel: string
  meta: string
  redirectUrl: string
}

export interface PriceAlert {
  id: string
  criteria: SearchCriteria
  targetPrice: number
  createdAt: string
}

export interface ProviderStatus {
  provider: string
  mode: 'live' | 'mock' | 'unconfigured' | 'error'
  message: string
}

export interface TravelSearchResponse {
  flights: FlightOffer[]
  stays: StayOffer[]
  sources: {
    flights: ProviderStatus
    stays: ProviderStatus
  }
}
