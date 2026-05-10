import {
  ArrowRight,
  Clock3,
  ExternalLink,
  Heart,
  MapPin,
  Plane,
  Star,
} from 'lucide-react'
import {
  flightValueScore,
  formatCurrency,
  formatDuration,
  formatTravelDate,
  getStayTypeLabel,
  makeComboFavoriteId,
  makeFlightFavoriteId,
  makeStayFavoriteId,
  stayValueScore,
} from '../lib/travel'
import type {
  CombinationRecommendation,
  FlightOffer,
  SearchCriteria,
  StayOffer,
} from '../types'

interface FavoriteControlProps {
  active: boolean
  label: string
  onToggle: () => void
}

function FavoriteControl({ active, label, onToggle }: FavoriteControlProps) {
  return (
    <button
      aria-label={label}
      aria-pressed={active}
      className="icon-button"
      onClick={onToggle}
      title={label}
      type="button"
    >
      <Heart fill={active ? 'currentColor' : 'none'} size={18} />
    </button>
  )
}

interface FlightCardProps {
  flight: FlightOffer
  criteria: SearchCriteria
  isFavorite: boolean
  onToggleFavorite: (favoriteId: string) => void
}

export function FlightCard({
  flight,
  criteria,
  isFavorite,
  onToggleFavorite,
}: FlightCardProps) {
  const favoriteId = makeFlightFavoriteId(flight.id)

  return (
    <article className="offer-card flight-card">
      <div className="card-topline">
        <span className="provider-label">{flight.provider}</span>
        <FavoriteControl
          active={isFavorite}
          label={isFavorite ? 'Remover voo dos favoritos' : 'Favoritar voo'}
          onToggle={() => onToggleFavorite(favoriteId)}
        />
      </div>

      <div className="flight-route">
        <div>
          <strong>{formatTravelDate(criteria.departureDate, flight.departureTime)}</strong>
          <span>{criteria.origin}</span>
        </div>
        <ArrowRight size={18} />
        <div>
          <strong>{flight.arrivalTime}</strong>
          <span>{criteria.destination}</span>
        </div>
      </div>

      <div className="offer-title">
        <Plane size={18} />
        <div>
          <h3>{flight.airline}</h3>
          <p>{flight.flightCode}</p>
        </div>
      </div>

      <dl className="metrics-row">
        <div>
          <dt>Duração</dt>
          <dd>{formatDuration(flight.durationMinutes)}</dd>
        </div>
        <div>
          <dt>Escalas</dt>
          <dd>{flight.stops === 0 ? 'Direto' : `${flight.stops}`}</dd>
        </div>
        <div>
          <dt>Cabine</dt>
          <dd>{flight.cabin}</dd>
        </div>
      </dl>

      <div className="card-footer">
        <div>
          <span className="muted-label">Score {flightValueScore(flight)}</span>
          <strong>{formatCurrency(flight.pricePerPerson)}</strong>
          <small>por pessoa</small>
        </div>
        <a
          className="external-button"
          href={flight.redirectUrl}
          rel="noreferrer"
          target="_blank"
        >
          Ver oferta
          <ExternalLink size={15} />
        </a>
      </div>
    </article>
  )
}

interface StayCardProps {
  stay: StayOffer
  nights: number
  isFavorite: boolean
  onToggleFavorite: (favoriteId: string) => void
}

export function StayCard({
  stay,
  nights,
  isFavorite,
  onToggleFavorite,
}: StayCardProps) {
  const favoriteId = makeStayFavoriteId(stay.id)
  const totalStay = stay.nightlyPrice * nights + stay.taxesAndFees

  return (
    <article className="offer-card stay-card">
      <div className="stay-media">
        <img alt={stay.name} loading="lazy" src={stay.imageUrl} />
        <FavoriteControl
          active={isFavorite}
          label={isFavorite ? 'Remover estadia dos favoritos' : 'Favoritar estadia'}
          onToggle={() => onToggleFavorite(favoriteId)}
        />
      </div>

      <div className="stay-body">
        <div className="card-topline">
          <span className="provider-label">{stay.provider}</span>
          <span className="rating-pill">
            <Star fill="currentColor" size={14} />
            {stay.rating.toFixed(1)}
          </span>
        </div>

        <h3>{stay.name}</h3>
        <p className="stay-location">
          <MapPin size={15} />
          {stay.neighborhood} · {getStayTypeLabel(stay.type)}
        </p>

        <dl className="metrics-row">
          <div>
            <dt>Praia</dt>
            <dd>
              {stay.distanceToBeachMeters > 0
                ? `${stay.distanceToBeachMeters} m`
                : `${stay.distanceToCenterKm.toFixed(1)} km centro`}
            </dd>
          </div>
          <div>
            <dt>Avaliações</dt>
            <dd>{stay.reviews}</dd>
          </div>
          <div>
            <dt>Taxas</dt>
            <dd>{formatCurrency(stay.taxesAndFees)}</dd>
          </div>
        </dl>

        <div className="card-footer">
          <div>
            <span className="muted-label">Score {stayValueScore(stay)}</span>
            <strong>{formatCurrency(stay.nightlyPrice)}</strong>
            <small>{formatCurrency(totalStay)} no período</small>
          </div>
          <a
            className="external-button"
            href={stay.redirectUrl}
            rel="noreferrer"
            target="_blank"
          >
            Ver hospedagem
            <ExternalLink size={15} />
          </a>
        </div>
      </div>
    </article>
  )
}

interface ComboCardProps {
  combo: CombinationRecommendation
  isFavorite: boolean
  onToggleFavorite: (favoriteId: string) => void
}

export function ComboCard({
  combo,
  isFavorite,
  onToggleFavorite,
}: ComboCardProps) {
  const favoriteId = makeComboFavoriteId(combo.flight.id, combo.stay.id)

  return (
    <article className="offer-card combo-card">
      <div className="card-topline">
        <div className="tag-row">
          {combo.tags.map((tag) => (
            <span className="status-tag" key={tag}>
              {tag}
            </span>
          ))}
        </div>
        <FavoriteControl
          active={isFavorite}
          label={isFavorite ? 'Remover combinação dos favoritos' : 'Favoritar combinação'}
          onToggle={() => onToggleFavorite(favoriteId)}
        />
      </div>

      <div className="combo-grid">
        <div className="combo-column">
          <span>
            <Plane size={15} />
            Voo
          </span>
          <strong>{combo.flight.airline}</strong>
          <p>
            {formatDuration(combo.flight.durationMinutes)} ·{' '}
            {combo.flight.stops === 0 ? 'direto' : `${combo.flight.stops} escala(s)`}
          </p>
        </div>

        <div className="combo-column">
          <span>
            <MapPin size={15} />
            Estadia
          </span>
          <strong>{combo.stay.name}</strong>
          <p>
            Nota {combo.stay.rating.toFixed(1)} ·{' '}
            {formatCurrency(combo.stay.nightlyPrice)} por noite
          </p>
        </div>
      </div>

      <p className="combo-reason">{combo.reason}</p>

      <div className="card-footer">
        <div>
          <span className="muted-label">Score {combo.score}</span>
          <strong>{formatCurrency(combo.total)}</strong>
          <small>{formatCurrency(combo.perPerson)} por pessoa</small>
        </div>
        <div className="combo-actions">
          <a
            className="secondary-link"
            href={combo.flight.redirectUrl}
            rel="noreferrer"
            target="_blank"
          >
            Voo
            <ExternalLink size={14} />
          </a>
          <a
            className="secondary-link"
            href={combo.stay.redirectUrl}
            rel="noreferrer"
            target="_blank"
          >
            Estadia
            <ExternalLink size={14} />
          </a>
        </div>
      </div>
    </article>
  )
}

export function EmptyState({ title }: { title: string }) {
  return (
    <div className="empty-state">
      <Clock3 size={28} />
      <strong>{title}</strong>
    </div>
  )
}
