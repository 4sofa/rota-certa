import { getDestinationProfile } from '../locations.js'
import { fetchJson, normalizeText, readJsonEnv, toNumber } from '../utils.js'

const destinationIds = readJsonEnv('BOOKING_DESTINATION_IDS_JSON', {})
const cityCache = new Map()

function getBaseUrl() {
  return process.env.BOOKING_API_BASE || 'https://demandapi-sandbox.booking.com/3.2'
}

function isConfigured() {
  return Boolean(process.env.BOOKING_API_TOKEN && process.env.BOOKING_AFFILIATE_ID)
}

function authHeaders() {
  return {
    Authorization: `Bearer ${process.env.BOOKING_API_TOKEN}`,
    'Content-Type': 'application/json',
    'X-Affiliate-Id': process.env.BOOKING_AFFILIATE_ID,
  }
}

async function bookingPost(path, body) {
  return fetchJson(`${getBaseUrl()}${path}`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
  })
}

function extractLocalizedName(value) {
  if (typeof value === 'string') {
    return value
  }

  if (Array.isArray(value)) {
    return extractLocalizedName(value[0])
  }

  if (value && typeof value === 'object') {
    return (
      value.name ??
      value.text ??
      value['pt-br'] ??
      value['en-gb'] ??
      value.en ??
      Object.values(value).find((item) => typeof item === 'string') ??
      ''
    )
  }

  return ''
}

function cityMatchesDestination(city, destination) {
  const destinationName = normalizeText(destination)
  const candidates = [
    city.name,
    city.names,
    city.city_name,
    city.translations,
    city.country,
  ].map(extractLocalizedName)

  return candidates.some((candidate) =>
    normalizeText(candidate).includes(destinationName),
  )
}

async function resolveCityId(criteria) {
  if (destinationIds[criteria.destination]) {
    return destinationIds[criteria.destination]
  }

  const destination = getDestinationProfile(criteria.destination)

  if (!destination) {
    return null
  }

  const cacheKey = `${destination.airportCode}:${criteria.destination}`

  if (cityCache.has(cacheKey)) {
    return cityCache.get(cacheKey)
  }

  const response = await bookingPost('/common/locations/cities', {
    airport: destination.airportCode,
    languages: ['pt-br', 'en-gb'],
    rows: 100,
  })
  const cities = response.data ?? []
  const matchedCity = cities.find((city) =>
    cityMatchesDestination(city, criteria.destination),
  )
  const cityId =
    matchedCity?.id ??
    matchedCity?.city ??
    matchedCity?.city_id ??
    cities[0]?.id ??
    cities[0]?.city ??
    cities[0]?.city_id ??
    null

  cityCache.set(cacheKey, cityId)

  return cityId
}

function getNestedPrice(item) {
  const product = item.products?.[0] ?? item.product ?? item.cheapest_product ?? {}
  const price =
    product.price ??
    item.price ??
    item.pricing ??
    product.total_price ??
    product.bookable_rate ??
    {}

  return {
    total: toNumber(
      price.total ??
        price.gross_amount ??
        price.gross ??
        price.book ??
        price.amount ??
        product.price?.total,
    ),
    taxes: toNumber(
      price.extra_charges?.total ??
        price.taxes_and_charges ??
        price.taxes ??
        product.extra_charges?.total,
    ),
  }
}

function mapStayType(value) {
  const normalized = normalizeText(value)

  if (normalized.includes('apartment') || normalized.includes('apart')) {
    return 'apartamento'
  }

  if (normalized.includes('cabin') || normalized.includes('chale')) {
    return 'cabana'
  }

  if (normalized.includes('pousada') || normalized.includes('guest')) {
    return 'pousada'
  }

  return 'hotel'
}

function getImageUrl(item) {
  const image =
    item.photo ??
    item.main_photo ??
    item.accommodation?.photo ??
    item.accommodation?.main_photo ??
    item.photos?.[0] ??
    item.images?.[0]

  if (typeof image === 'string') {
    return image
  }

  return (
    image?.url ??
    image?.large ??
    image?.standard ??
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80'
  )
}

function normalizeStay(item, criteria, cityId, nights) {
  const accommodation = item.accommodation ?? item
  const name =
    extractLocalizedName(accommodation.name) ||
    extractLocalizedName(item.name) ||
    `Hospedagem ${accommodation.id ?? item.id ?? ''}`.trim()
  const location = accommodation.location ?? item.location ?? {}
  const score =
    toNumber(accommodation.review_score?.score) ||
    toNumber(accommodation.review_score) ||
    toNumber(item.review_score?.score) ||
    toNumber(item.review_score) ||
    0
  const price = getNestedPrice(item)
  const nightlyPrice = price.total ? Math.round(price.total / Math.max(nights, 1)) : 0

  return {
    id: `booking:${accommodation.id ?? item.id ?? cityId}:${name}`,
    destination: criteria.destination,
    name,
    type: mapStayType(
      extractLocalizedName(accommodation.type) ||
        extractLocalizedName(accommodation.accommodation_type_name),
    ),
    neighborhood:
      extractLocalizedName(location.district) ||
      extractLocalizedName(location.city) ||
      criteria.destination,
    rating: score > 10 ? score / 10 : score || 8,
    reviews:
      toNumber(accommodation.review_count) ||
      toNumber(item.review_count) ||
      toNumber(item.reviews_count),
    nightlyPrice: nightlyPrice || 1,
    taxesAndFees: Math.round(price.taxes || 0),
    distanceToBeachMeters: 0,
    distanceToCenterKm: toNumber(location.distance_to_center, 1),
    cancellation: 'Ver política no fornecedor',
    provider: 'Booking.com Demand API',
    imageUrl: getImageUrl(item),
    redirectUrl:
      item.url ??
      item.deep_link_url ??
      getDestinationProfile(criteria.destination)?.officialSearchUrl ??
      'https://www.booking.com/',
  }
}

export async function searchBookingStays(criteria) {
  if (!isConfigured()) {
    return {
      data: [],
      source: {
        provider: 'Booking.com Demand API',
        mode: 'unconfigured',
        message: 'Configure BOOKING_API_TOKEN e BOOKING_AFFILIATE_ID.',
      },
    }
  }

  const cityId = await resolveCityId(criteria)

  if (!cityId) {
    return {
      data: [],
      source: {
        provider: 'Booking.com Demand API',
        mode: 'error',
        message:
          'Não foi possível resolver o city ID. Configure BOOKING_DESTINATION_IDS_JSON.',
      },
    }
  }

  const response = await bookingPost('/accommodations/search', {
    booker: {
      country: getDestinationProfile(criteria.destination)?.country ?? 'br',
      platform: 'desktop',
      travel_purpose: 'leisure',
    },
    checkin: criteria.departureDate,
    checkout: criteria.returnDate,
    city: cityId,
    currency: 'BRL',
    extras: ['extra_charges', 'products'],
    guests: {
      number_of_adults: criteria.travellers,
      number_of_rooms: 1,
    },
    rows: 20,
  })
  const nights = Math.max(
    1,
    Math.ceil(
      (new Date(`${criteria.returnDate}T00:00:00`).getTime() -
        new Date(`${criteria.departureDate}T00:00:00`).getTime()) /
        86_400_000,
    ),
  )
  const data = (response.data ?? [])
    .map((item) => normalizeStay(item, criteria, cityId, nights))
    .filter((stay) => criteria.stayTypes.includes(stay.type))

  return {
    data,
    source: {
      provider: 'Booking.com Demand API',
      mode: 'live',
      message: `${data.length} estadia(s) retornada(s) pela Booking.com.`,
    },
  }
}
