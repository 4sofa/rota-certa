import type { LucideIcon } from 'lucide-react'
import { BedDouble, Heart, Layers3, Plane } from 'lucide-react'
import type { TabId } from '../types'

interface ResultsTabsProps {
  activeTab: TabId
  counts: Record<TabId, number>
  onTabChange: (tab: TabId) => void
}

const tabs: Array<{ id: TabId; label: string; icon: LucideIcon }> = [
  { id: 'flights', label: 'Voos', icon: Plane },
  { id: 'stays', label: 'Estadias', icon: BedDouble },
  { id: 'combos', label: 'Melhor combinação', icon: Layers3 },
  { id: 'favorites', label: 'Favoritos', icon: Heart },
]

export function ResultsTabs({ activeTab, counts, onTabChange }: ResultsTabsProps) {
  return (
    <nav className="results-tabs" aria-label="Resultados">
      {tabs.map((tab) => {
        const Icon = tab.icon

        return (
          <button
            aria-current={activeTab === tab.id ? 'page' : undefined}
            className="tab-button"
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            type="button"
          >
            <Icon size={17} />
            <span>{tab.label}</span>
            <strong>{counts[tab.id]}</strong>
          </button>
        )
      })}
    </nav>
  )
}
