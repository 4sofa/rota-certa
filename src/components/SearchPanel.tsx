import {
  Bell,
  Building2,
  CalendarDays,
  MapPinned,
  Search,
  SlidersHorizontal,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  budgetOptions,
  destinations,
  origins,
  preferenceOptions,
  stayTypeOptions,
  tripStyleOptions,
} from '../data/mockTravelData'
import type { SearchCriteria, StayType } from '../types'

interface SearchPanelProps {
  criteria: SearchCriteria
  onCriteriaChange: (criteria: SearchCriteria) => void
  onSaveAlert: (targetPrice: number) => void
}

export function SearchPanel({
  criteria,
  onCriteriaChange,
  onSaveAlert,
}: SearchPanelProps) {
  const [alertTarget, setAlertTarget] = useState('3000')

  const update = <K extends keyof SearchCriteria,>(
    key: K,
    value: SearchCriteria[K],
  ) => {
    onCriteriaChange({ ...criteria, [key]: value })
  }

  const toggleStayType = (type: StayType) => {
    const hasType = criteria.stayTypes.includes(type)
    const nextTypes = hasType
      ? criteria.stayTypes.filter((stayType) => stayType !== type)
      : [...criteria.stayTypes, type]

    update('stayTypes', nextTypes.length > 0 ? nextTypes : [type])
  }

  const handleAlertSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const parsedTarget = Number(alertTarget)

    if (Number.isFinite(parsedTarget) && parsedTarget > 0) {
      onSaveAlert(parsedTarget)
    }
  }

  return (
    <aside className="search-panel" aria-label="Busca de viagem">
      <div className="panel-heading">
        <span className="panel-icon" aria-hidden="true">
          <Search size={18} />
        </span>
        <div>
          <h2>Busca</h2>
          <p>Comparador com redirecionamento</p>
        </div>
      </div>

      <form className="search-form">
        <label className="field">
          <span>
            <MapPinned size={15} />
            Origem
          </span>
          <select
            value={criteria.origin}
            onChange={(event) => update('origin', event.target.value)}
          >
            {origins.map((origin) => (
              <option key={origin.value} value={origin.value}>
                {origin.label} ({origin.airportCode})
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>
            <MapPinned size={15} />
            Destino
          </span>
          <select
            value={criteria.destination}
            onChange={(event) => update('destination', event.target.value)}
          >
            {destinations.map((destination) => (
              <option key={destination.value} value={destination.value}>
                {destination.label} ({destination.airportCode})
              </option>
            ))}
          </select>
        </label>

        <div className="split-fields">
          <label className="field">
            <span>
              <CalendarDays size={15} />
              Ida
            </span>
            <input
              type="date"
              value={criteria.departureDate}
              onChange={(event) => update('departureDate', event.target.value)}
            />
          </label>

          <label className="field">
            <span>
              <CalendarDays size={15} />
              Volta
            </span>
            <input
              type="date"
              value={criteria.returnDate}
              onChange={(event) => update('returnDate', event.target.value)}
            />
          </label>
        </div>

        <div className="split-fields">
          <label className="field">
            <span>
              <Users size={15} />
              Pessoas
            </span>
            <input
              min="1"
              max="8"
              type="number"
              value={criteria.travellers}
              onChange={(event) =>
                update('travellers', Math.max(1, Number(event.target.value)))
              }
            />
          </label>

          <label className="field">
            <span>
              <SlidersHorizontal size={15} />
              Viagem
            </span>
            <select
              value={criteria.tripStyle}
              onChange={(event) =>
                update('tripStyle', event.target.value as SearchCriteria['tripStyle'])
              }
            >
              {tripStyleOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="field">
          <span>
            <SlidersHorizontal size={15} />
            Preferência
          </span>
          <select
            value={criteria.preference}
            onChange={(event) =>
              update('preference', event.target.value as SearchCriteria['preference'])
            }
          >
            {preferenceOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="segmented-field">
          <legend>Faixa de valor</legend>
          <div className="budget-grid">
            {budgetOptions.map((option) => (
              <button
                aria-pressed={criteria.budgetTier === option.value}
                className="budget-button"
                key={option.value}
                onClick={() => update('budgetTier', option.value)}
                type="button"
              >
                <strong>{option.label}</strong>
                <span>{option.description}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="segmented-field">
          <legend>
            <Building2 size={15} />
            Tipo de estadia
          </legend>
          <div className="stay-type-row">
            {stayTypeOptions.map((option) => (
              <button
                aria-pressed={criteria.stayTypes.includes(option.value)}
                className="toggle-chip"
                key={option.value}
                onClick={() => toggleStayType(option.value)}
                type="button"
              >
                {option.label}
              </button>
            ))}
          </div>
        </fieldset>
      </form>

      <form className="alert-form" onSubmit={handleAlertSubmit}>
        <label className="field">
          <span>
            <Bell size={15} />
            Alerta de preço
          </span>
          <div className="inline-action">
            <input
              min="1"
              type="number"
              value={alertTarget}
              onChange={(event) => setAlertTarget(event.target.value)}
            />
            <button className="primary-button" type="submit">
              Salvar
            </button>
          </div>
        </label>
      </form>
    </aside>
  )
}
