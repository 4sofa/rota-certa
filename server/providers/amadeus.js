import { airlineRedirects, getDestinationProfile, getOriginProfile } from '../locations.js'
import { fetchJson, hashId, parseDuration, timePart, toNumber } from '../utils.js'

let cachedToken = null

function getBaseUrl() {
  return process.env.AMADEUS_API_BASE || 'https://test.api.amadeus.com'
}

function isConfigured() {
  return Boolean(process.env.AMADEUS_CLIENT_ID && process.env.AMADEUS_CLIENT_SECRET)
}

async function getAccessToken() {
  const now = Date.now()

  if (cachedToken && cachedToken.expiresAt > now + 60_000) {
    return cachedToken.accessToken
  }

  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: process.env.AMADEUS_CLIENT_ID,
    client_secret: process.env.AMADEUS_CLIENT_SECRET,
  })
  const tokenResponse = await fetchJson(
    `${getBaseUrl()}/v1/security/oauth2/token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    },
  )

  cachedToken = {
    accessToken: tokenResponse.access_token,
    expiresAt: now + toNumber(tokenResponse.expires_in, 1_799) * 1_000,
  }

  return cachedToken.accessToken
}

function cabinLabel(cabin) {
  const labels = {
    ECONOMY: 'Econômica',
    PREMIUM_ECONOMY: 'Premium Economy',
    BUSINESS: 'Executiva',
    FIRST: 'Primeira classe',
  }

  return labels[cabin] ?? cabin ?? 'Econômica'
}

function buildFlightCode(segments) {
  return segments
    .map((segment) => `${segment.carrierCode} ${segment.number}`)
    .join(' + ')
}

function normalizeOffer(offer, dictionaries, criteria, origin, destination) {
  const outbound = offer.itineraries?.[0]
  const segments = outbound?.segments ?? []
  const firstSegment = segments[0]
  const lastSegment = segments[segments.length - 1]

  if (!firstSegment || !lastSegment) {
    return null
  }

  const carrierCode =
    offer.validatingAirlineCodes?.[0] ?? firstSegment.carrierCode ?? 'AIR'
  const airline = dictionaries?.carriers?.[carrierCode] ?? carrierCode
  const priceTotal = toNumber(offer.price?.grandTotal ?? offer.price?.total)
  const pricePerPerson = priceTotal / Math.max(criteria.travellers, 1)
  const cabin =
    offer.travelerPricings?.[0]?.fareDetailsBySegment?.[0]?.cabin ?? 'ECONOMY'

  return {
    id: `amadeus:${offer.id}:${hashId(JSON.stringify(offer.price ?? {}))}`,
    origin: criteria.origin,
    destination: criteria.destination,
    airline,
    flightCode: buildFlightCode(segments),
    departureTime: timePart(firstSegment.departure?.at),
    arrivalTime: timePart(lastSegment.arrival?.at),
    durationMinutes: parseDuration(outbound.duration),
    stops: Math.max(segments.length - 1, 0),
    stopover:
      segments.length > 1
        ? segments
            .slice(0, -1)
            .map((segment) => segment.arrival?.iataCode)
            .filter(Boolean)
            .join(', ')
        : `Direto até ${destination.airportCode}`,
    cabin: cabinLabel(cabin),
    pricePerPerson: Math.round(pricePerPerson),
    provider: 'Amadeus Flight Offers',
    redirectUrl: airlineRedirects[carrierCode] ?? destination.airlineSearchUrl,
  }
}

export async function searchAmadeusFlights(criteria) {
  if (!isConfigured()) {
    return {
      data: [],
      source: {
        provider: 'Amadeus Flight Offers',
        mode: 'unconfigured',
        message: 'Configure AMADEUS_CLIENT_ID e AMADEUS_CLIENT_SECRET.',
      },
    }
  }

  const origin = getOriginProfile(criteria.origin)
  const destination = getDestinationProfile(criteria.destination)

  if (!origin || !destination) {
    return {
      data: [],
      source: {
        provider: 'Amadeus Flight Offers',
        mode: 'error',
        message: 'Origem ou destino sem código IATA mapeado.',
      },
    }
  }

  const token = await getAccessToken()
  const params = new URLSearchParams({
    originLocationCode: origin.airportCode,
    destinationLocationCode: destination.airportCode,
    departureDate: criteria.departureDate,
    returnDate: criteria.returnDate,
    adults: String(criteria.travellers),
    currencyCode: 'BRL',
    max: '20',
  })
  const response = await fetchJson(
    `${getBaseUrl()}/v2/shopping/flight-offers?${params.toString()}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  )
  const data = (response.data ?? [])
    .map((offer) => normalizeOffer(offer, response.dictionaries, criteria, origin, destination))
    .filter(Boolean)

  return {
    data,
    source: {
      provider: 'Amadeus Flight Offers',
      mode: 'live',
      message: `${data.length} oferta(s) retornada(s) pela Amadeus.`,
    },
  }
}
