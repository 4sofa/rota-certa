import { Bell, ExternalLink, Heart } from 'lucide-react'
import { formatCurrency } from '../lib/travel'
import type { FavoriteItem, PriceAlert } from '../types'

interface FavoritesPanelProps {
  favorites: FavoriteItem[]
  alerts: PriceAlert[]
  onRemoveFavorite: (favoriteId: string) => void
}

export function FavoritesPanel({
  favorites,
  alerts,
  onRemoveFavorite,
}: FavoritesPanelProps) {
  return (
    <div className="favorites-layout">
      <section className="favorites-section" aria-label="Favoritos salvos">
        <div className="section-title">
          <Heart size={18} />
          <h3>Favoritos</h3>
        </div>

        {favorites.length === 0 ? (
          <div className="empty-state compact">
            <Heart size={24} />
            <strong>Nenhum favorito salvo</strong>
          </div>
        ) : (
          <div className="favorite-list">
            {favorites.map((favorite) => (
              <article className="favorite-row" key={favorite.id}>
                <div>
                  <span className="provider-label">{favorite.kind}</span>
                  <h4>{favorite.title}</h4>
                  <p>{favorite.subtitle}</p>
                  <small>{favorite.meta}</small>
                </div>
                <div className="favorite-actions">
                  <strong>{favorite.priceLabel}</strong>
                  <a
                    className="secondary-link"
                    href={favorite.redirectUrl}
                    rel="noreferrer"
                    target="_blank"
                  >
                    Abrir
                    <ExternalLink size={14} />
                  </a>
                  <button
                    className="text-button"
                    onClick={() => onRemoveFavorite(favorite.id)}
                    type="button"
                  >
                    Remover
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="favorites-section" aria-label="Alertas de preço">
        <div className="section-title">
          <Bell size={18} />
          <h3>Alertas</h3>
        </div>

        {alerts.length === 0 ? (
          <div className="empty-state compact">
            <Bell size={24} />
            <strong>Nenhum alerta salvo</strong>
          </div>
        ) : (
          <div className="alert-list">
            {alerts.map((alert) => (
              <article className="alert-row" key={alert.id}>
                <div>
                  <strong>{formatCurrency(alert.targetPrice)}</strong>
                  <p>
                    {alert.criteria.origin} para {alert.criteria.destination}
                  </p>
                  <small>
                    {alert.criteria.travellers} pessoa(s) · {alert.criteria.departureDate}
                  </small>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
