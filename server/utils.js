import crypto from 'node:crypto'

export function jsonError(status, code, message, details) {
  return {
    status,
    body: {
      error: {
        code,
        message,
        details,
      },
    },
  }
}

export function hashId(value) {
  return crypto.createHash('sha1').update(value).digest('hex').slice(0, 12)
}

export function parseDuration(duration) {
  const match = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?$/i.exec(duration ?? '')

  if (!match) {
    return 0
  }

  const [, days = '0', hours = '0', minutes = '0'] = match

  return Number(days) * 1_440 + Number(hours) * 60 + Number(minutes)
}

export function timePart(dateTime) {
  return typeof dateTime === 'string' && dateTime.includes('T')
    ? dateTime.split('T')[1].slice(0, 5)
    : '00:00'
}

export function toNumber(value, fallback = 0) {
  const parsed = Number(value)

  return Number.isFinite(parsed) ? parsed : fallback
}

export function normalizeText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

export function readJsonEnv(name, fallback = {}) {
  const raw = process.env[name]

  if (!raw) {
    return fallback
  }

  try {
    return JSON.parse(raw)
  } catch {
    return fallback
  }
}

export async function fetchJson(url, options = {}) {
  const response = await fetch(url, options)
  const contentType = response.headers.get('content-type') ?? ''
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text()

  if (!response.ok) {
    const error = new Error(`HTTP ${response.status} from ${url}`)
    error.status = response.status
    error.payload = payload
    throw error
  }

  return payload
}
