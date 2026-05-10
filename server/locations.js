export const destinationProfiles = {
  'Porto de Galinhas': {
    airportCode: 'REC',
    country: 'br',
    officialSearchUrl:
      'https://www.booking.com/searchresults.html?ss=Porto+de+Galinhas',
    airlineSearchUrl: 'https://www.google.com/travel/flights',
  },
  Gramado: {
    airportCode: 'POA',
    country: 'br',
    officialSearchUrl: 'https://www.booking.com/searchresults.html?ss=Gramado',
    airlineSearchUrl: 'https://www.google.com/travel/flights',
  },
  'Buenos Aires': {
    airportCode: 'EZE',
    country: 'ar',
    officialSearchUrl:
      'https://www.booking.com/searchresults.html?ss=Buenos+Aires',
    airlineSearchUrl: 'https://www.google.com/travel/flights',
  },
}

export const originProfiles = {
  'Porto Alegre': { airportCode: 'POA', country: 'br' },
  'Sao Paulo': { airportCode: 'GRU', country: 'br' },
  'Florianopolis': { airportCode: 'FLN', country: 'br' },
  Curitiba: { airportCode: 'CWB', country: 'br' },
}

export const airlineRedirects = {
  AD: 'https://www.voeazul.com.br/',
  AR: 'https://www.aerolineas.com.ar/',
  G3: 'https://www.voegol.com.br/',
  LA: 'https://www.latamairlines.com/br/pt',
}

export function getOriginProfile(origin) {
  return originProfiles[origin] ?? null
}

export function getDestinationProfile(destination) {
  return destinationProfiles[destination] ?? null
}
