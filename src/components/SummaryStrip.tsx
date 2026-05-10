import { BedDouble, Bell, Calculator, Plane, WalletCards } from 'lucide-react'
import { formatCompactCurrency } from '../lib/travel'
import type { TripSummary } from '../types'

interface SummaryStripProps {
  summary: TripSummary
  nights: number
  travellers: number
  alertsCount: number
}

export function SummaryStrip({
  summary,
  nights,
  travellers,
  alertsCount,
}: SummaryStripProps) {
  const stats = [
    {
      label: 'Menor voo',
      value:
        summary.minFlightPrice === null
          ? 'Sem oferta'
          : formatCompactCurrency(summary.minFlightPrice),
      detail: `${summary.flightCount} opções`,
      icon: Plane,
    },
    {
      label: 'Média dos voos',
      value:
        summary.averageFlightPrice === null
          ? 'Sem média'
          : formatCompactCurrency(summary.averageFlightPrice),
      detail: 'por pessoa',
      icon: Calculator,
    },
    {
      label: 'Menor diária',
      value:
        summary.minStayNightly === null
          ? 'Sem estadia'
          : formatCompactCurrency(summary.minStayNightly),
      detail: `${summary.stayCount} hospedagens`,
      icon: BedDouble,
    },
    {
      label: 'Média das diárias',
      value:
        summary.averageStayNightly === null
          ? 'Sem média'
          : formatCompactCurrency(summary.averageStayNightly),
      detail: `${nights} noite(s)`,
      icon: WalletCards,
    },
    {
      label: 'Total estimado',
      value:
        summary.estimatedTotal === null
          ? 'Indisponível'
          : formatCompactCurrency(summary.estimatedTotal),
      detail: `${travellers} pessoa(s)`,
      icon: Bell,
    },
  ]

  return (
    <section className="summary-strip" aria-label="Resumo da viagem">
      {stats.map((stat) => {
        const Icon = stat.icon

        return (
          <article className="summary-card" key={stat.label}>
            <span className="summary-icon" aria-hidden="true">
              <Icon size={18} />
            </span>
            <div>
              <p>{stat.label}</p>
              <strong>{stat.value}</strong>
              <span>{stat.detail}</span>
            </div>
          </article>
        )
      })}

      {alertsCount > 0 ? (
        <div className="summary-alert">{alertsCount} alerta(s) salvo(s)</div>
      ) : null}
    </section>
  )
}
