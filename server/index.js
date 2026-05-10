import 'dotenv/config'
import express from 'express'
import { searchAmadeusFlights } from './providers/amadeus.js'
import { searchBookingStays } from './providers/booking.js'
import { jsonError } from './utils.js'

const app = express()
const port = Number(process.env.PORT ?? 8787)

app.use(express.json({ limit: '128kb' }))

function validateCriteria(criteria) {
  const requiredFields = [
    'origin',
    'destination',
    'departureDate',
    'returnDate',
    'travellers',
    'stayTypes',
  ]
  const missingFields = requiredFields.filter((field) => criteria[field] == null)

  if (missingFields.length > 0) {
    return `Campos obrigatórios ausentes: ${missingFields.join(', ')}.`
  }

  if (!Array.isArray(criteria.stayTypes) || criteria.stayTypes.length === 0) {
    return 'Selecione ao menos um tipo de estadia.'
  }

  if (!Number.isInteger(criteria.travellers) || criteria.travellers < 1) {
    return 'Número de viajantes inválido.'
  }

  if (Number.isNaN(Date.parse(criteria.departureDate))) {
    return 'Data de ida inválida.'
  }

  if (Number.isNaN(Date.parse(criteria.returnDate))) {
    return 'Data de volta inválida.'
  }

  if (new Date(criteria.returnDate) <= new Date(criteria.departureDate)) {
    return 'A data de volta precisa ser posterior à data de ida.'
  }

  return null
}

async function settleProvider(label, promise) {
  try {
    return await promise
  } catch (error) {
    console.error(`[provider:${label}]`, error.payload ?? error)

    return {
      data: [],
      source: {
        provider: label,
        mode: 'error',
        message:
          error.payload?.errors?.[0]?.detail ??
          error.payload?.error_description ??
          error.message ??
          'Erro ao consultar provedor.',
      },
    }
  }
}

app.get('/api/health', (_request, response) => {
  response.json({ ok: true })
})

app.post('/api/travel/search', async (request, response) => {
  const criteria = request.body
  const validationError = validateCriteria(criteria)

  if (validationError) {
    const error = jsonError(400, 'INVALID_SEARCH', validationError)
    response.status(error.status).json(error.body)
    return
  }

  const [flights, stays] = await Promise.all([
    settleProvider('Amadeus Flight Offers', searchAmadeusFlights(criteria)),
    settleProvider('Booking.com Demand API', searchBookingStays(criteria)),
  ])

  response.json({
    flights: flights.data,
    stays: stays.data,
    sources: {
      flights: flights.source,
      stays: stays.source,
    },
  })
})

app.use((_request, response) => {
  const error = jsonError(404, 'NOT_FOUND', 'Endpoint não encontrado.')
  response.status(error.status).json(error.body)
})

app.listen(port, '127.0.0.1', () => {
  console.log(`API pronta em http://127.0.0.1:${port}`)
})
