import { useEffect, useMemo, useState } from 'react'
import { DatabaseZap, ShieldCheck } from 'lucide-react'
import './App.css'
import { ComboCard, EmptyState, FlightCard, StayCard } from './components/OfferCards'
import { FavoritesPanel } from './components/FavoritesPanel'
import { ResultsTabs } from './components/ResultsTabs'
import { SearchPanel } from './components/SearchPanel'
import { SummaryStrip } from './components/SummaryStrip'
import { searchTravel } from './lib/api'
import {
  buildCombinationRecommendations,
  calculateSummary,
  createFavoriteItems,
  filterFlights,
  filterStays,
  makeComboFavoriteId,
  makeFlightFavoriteId,
  makeStayFavoriteId,
  nightsBetween,
  sortFlights,
  sortStays,
} from './lib/travel'
import type {
  FlightSort,
  PriceAlert,
  ProviderStatus,
  SearchCriteria,
  StaySort,
  TabId,
  TravelSearchResponse,
} from './types'

const FAVORITES_STORAGE_KEY = 'rota-certa:favorites'
const ALERTS_STORAGE_KEY = 'rota-certa:alerts'

function toDateInput(date: Date) {
  return date.toISOString().slice(0, 10)
}

function dateOffset(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return toDateInput(date)
}

const initialCriteria: SearchCriteria = {
  origin: 'Porto Alegre',
  destination: 'Porto de Galinhas',
  departureDate: dateOffset(45),
  returnDate: dateOffset(52),
  travellers: 2,
  budgetTier: 'custo-beneficio',
  tripStyle: 'conforto',
  preference: 'custo-beneficio',
  stayTypes: ['pousada', 'hotel', 'apartamento'],
}

function readStoredArray<T>(key: string): T[] {
  const raw = window.localStorage.getItem(key)

  if (!raw) {
    return []
  }

  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function createAlertId() {
  if ('randomUUID' in crypto) {
    return crypto.randomUUID()
  }

  return `alert-${Date.now()}`
}

const fallbackSources: TravelSearchResponse['sources'] = {
  flights: {
    provider: 'Dados locais',
    mode: 'mock',
    message: 'Usando dados simulados até a API real responder.',
  },
  stays: {
    provider: 'Dados locais',
    mode: 'mock',
    message: 'Usando dados simulados até a API real responder.',
  },
}

function sourceWithFallback(source: ProviderStatus | undefined): ProviderStatus {
  if (!source || source.mode === 'unconfigured' || source.mode === 'error') {
    return {
      provider: source?.provider ?? 'Dados locais',
      mode: 'mock',
      message: source?.message
        ? `${source.message} Exibindo fallback local.`
        : 'Exibindo fallback local.',
    }
  }

  return source
}

function App() {
  const [criteria, setCriteria] = useState<SearchCriteria>(initialCriteria)
  const [activeTab, setActiveTab] = useState<TabId>('flights')
  const [flightSort, setFlightSort] = useState<FlightSort>('value')
  const [staySort, setStaySort] = useState<StaySort>('value')
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    readStoredArray<string>(FAVORITES_STORAGE_KEY),
  )
  const [alerts, setAlerts] = useState<PriceAlert[]>(() =>
    readStoredArray<PriceAlert>(ALERTS_STORAGE_KEY),
  )
  const [remoteResults, setRemoteResults] = useState<TravelSearchResponse | null>(null)
  const [isSearching, setIsSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)

  const nights = useMemo(
    () => nightsBetween(criteria.departureDate, criteria.returnDate),
    [criteria.departureDate, criteria.returnDate],
  )
  useEffect(() => {
    const controller = new AbortController()
    const loadingTimer = window.setTimeout(() => {
      if (!controller.signal.aborted) {
        setIsSearching(true)
        setSearchError(null)
      }
    }, 0)

    searchTravel(criteria, controller.signal)
      .then((results) => {
        setRemoteResults(results)
      })
      .catch((error) => {
        if (error.name !== 'AbortError') {
          setRemoteResults(null)
          setSearchError(error.message)
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsSearching(false)
        }
      })

    return () => {
      window.clearTimeout(loadingTimer)
      controller.abort()
    }
  }, [criteria])

  const rawFlights =
    remoteResults?.sources.flights.mode === 'live'
      ? remoteResults.flights
      : filterFlights(criteria)
  const rawStays =
    remoteResults?.sources.stays.mode === 'live'
      ? remoteResults.stays
      : filterStays(criteria)
  const flights = useMemo(
    () => sortFlights(rawFlights, flightSort),
    [rawFlights, flightSort],
  )
  const stays = useMemo(() => sortStays(rawStays, staySort), [rawStays, staySort])
  const summary = useMemo(
    () => calculateSummary(flights, stays, criteria.travellers, nights),
    [flights, stays, criteria.travellers, nights],
  )
  const combinations = useMemo(
    () => buildCombinationRecommendations(flights, stays, criteria),
    [flights, stays, criteria],
  )
  const favoriteItems = useMemo(
    () => createFavoriteItems(favoriteIds, criteria, flights, stays),
    [favoriteIds, criteria, flights, stays],
  )
  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds])
  const sources = remoteResults?.sources ?? fallbackSources
  const displaySources = {
    flights: sourceWithFallback(sources.flights),
    stays: sourceWithFallback(sources.stays),
  }

  useEffect(() => {
    window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteIds))
  }, [favoriteIds])

  useEffect(() => {
    window.localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(alerts))
  }, [alerts])

  const toggleFavorite = (favoriteId: string) => {
    setFavoriteIds((current) =>
      current.includes(favoriteId)
        ? current.filter((item) => item !== favoriteId)
        : [favoriteId, ...current],
    )
  }

  const saveAlert = (targetPrice: number) => {
    const nextAlert: PriceAlert = {
      id: createAlertId(),
      criteria,
      targetPrice,
      createdAt: new Date().toISOString(),
    }

    setAlerts((current) => [nextAlert, ...current].slice(0, 6))
    setActiveTab('favorites')
  }

  const counts: Record<TabId, number> = {
    flights: flights.length,
    stays: stays.length,
    combos: combinations.length,
    favorites: favoriteItems.length,
  }

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <span className="brand-mark">RC</span>
          <div>
            <h1>Rota Certa</h1>
            <p>Voos, estadias, médias e redirecionamento oficial.</p>
          </div>
        </div>

        <div className="header-status">
          <span>
            <ShieldCheck size={16} />
            Sem checkout interno
          </span>
          <span>
            <DatabaseZap size={16} />
            Dados autorizáveis
          </span>
        </div>
      </header>

      <div className="workspace-layout">
        <SearchPanel
          criteria={criteria}
          onCriteriaChange={setCriteria}
          onSaveAlert={saveAlert}
        />

        <section className="results-panel" aria-label="Comparação de viagem">
          <SummaryStrip
            alertsCount={alerts.length}
            nights={nights}
            summary={summary}
            travellers={criteria.travellers}
          />

          <ResultsTabs activeTab={activeTab} counts={counts} onTabChange={setActiveTab} />

          <div className="source-strip" aria-live="polite">
            <SourceStatus label="Voos" source={displaySources.flights} />
            <SourceStatus label="Estadias" source={displaySources.stays} />
            {isSearching ? <span className="source-loading">Atualizando dados...</span> : null}
            {searchError ? <span className="source-error">{searchError}</span> : null}
          </div>

          {activeTab === 'flights' ? (
            <section className="tab-panel" aria-label="Voos encontrados">
              <div className="toolbar">
                <div>
                  <h2>Voos</h2>
                  <p>
                    {criteria.origin} para {criteria.destination}
                  </p>
                </div>
                <label>
                  Ordenar
                  <select
                    value={flightSort}
                    onChange={(event) => setFlightSort(event.target.value as FlightSort)}
                  >
                    <option value="value">Melhor custo-benefício</option>
                    <option value="price">Menor preço</option>
                    <option value="duration">Menor duração</option>
                    <option value="departure">Horário de saída</option>
                    <option value="airline">Companhia aérea</option>
                    <option value="stops">Número de escalas</option>
                  </select>
                </label>
              </div>

              {flights.length === 0 ? (
                <EmptyState title="Nenhum voo encontrado para estes filtros" />
              ) : (
                <div className="cards-grid">
                  {flights.map((flight) => (
                    <FlightCard
                      criteria={criteria}
                      flight={flight}
                      isFavorite={favoriteSet.has(makeFlightFavoriteId(flight.id))}
                      key={flight.id}
                      onToggleFavorite={toggleFavorite}
                    />
                  ))}
                </div>
              )}
            </section>
          ) : null}

          {activeTab === 'stays' ? (
            <section className="tab-panel" aria-label="Estadias encontradas">
              <div className="toolbar">
                <div>
                  <h2>Estadias</h2>
                  <p>
                    {criteria.destination} · {nights} noite(s)
                  </p>
                </div>
                <label>
                  Ordenar
                  <select
                    value={staySort}
                    onChange={(event) => setStaySort(event.target.value as StaySort)}
                  >
                    <option value="value">Melhor custo-benefício</option>
                    <option value="price">Menor diária</option>
                    <option value="rating">Melhor avaliação</option>
                    <option value="location">Melhor localização</option>
                  </select>
                </label>
              </div>

              {stays.length === 0 ? (
                <EmptyState title="Nenhuma estadia encontrada para estes filtros" />
              ) : (
                <div className="cards-grid stays-grid">
                  {stays.map((stay) => (
                    <StayCard
                      isFavorite={favoriteSet.has(makeStayFavoriteId(stay.id))}
                      key={stay.id}
                      nights={nights}
                      onToggleFavorite={toggleFavorite}
                      stay={stay}
                    />
                  ))}
                </div>
              )}
            </section>
          ) : null}

          {activeTab === 'combos' ? (
            <section className="tab-panel" aria-label="Melhores combinações">
              <div className="toolbar">
                <div>
                  <h2>Melhor combinação</h2>
                  <p>Voo + estadia com custo total estimado</p>
                </div>
              </div>

              {combinations.length === 0 ? (
                <EmptyState title="Combine filtros com voos e estadias disponíveis" />
              ) : (
                <div className="cards-grid">
                  {combinations.map((combo) => (
                    <ComboCard
                      combo={combo}
                      isFavorite={favoriteSet.has(
                        makeComboFavoriteId(combo.flight.id, combo.stay.id),
                      )}
                      key={combo.id}
                      onToggleFavorite={toggleFavorite}
                    />
                  ))}
                </div>
              )}
            </section>
          ) : null}

          {activeTab === 'favorites' ? (
            <section className="tab-panel" aria-label="Favoritos e alertas">
              <FavoritesPanel
                alerts={alerts}
                favorites={favoriteItems}
                onRemoveFavorite={toggleFavorite}
              />
            </section>
          ) : null}
        </section>
      </div>
    </main>
  )
}

function SourceStatus({
  label,
  source,
}: {
  label: string
  source: ProviderStatus
}) {
  return (
    <span className={`source-pill ${source.mode}`}>
      <strong>{label}</strong>
      {source.provider}: {source.mode === 'live' ? 'real' : 'fallback'}
    </span>
  )
}

export default App
