// src/pages/GamePage.jsx
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import useAmbitionMilestones from '../hooks/useAmbitionMilestones'
import './GamePage.css'

// Tab components
import GameHome from '../components/game/GameHome'
import GameQuests from '../components/game/GameQuests'
import GameMap from '../components/game/GameMap'

const TABS = [
  { id: 'home', path: '/game', label: 'Home', icon: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  )},
  { id: 'map', path: '/game/map', label: 'Map', icon: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8" opacity="0.3"/><circle cx="12" cy="5" r="1.5" fill="currentColor"/><circle cx="17" cy="9" r="1" fill="currentColor" opacity="0.6"/>
    </svg>
  )},
  { id: 'quests', path: '/game/quests', label: 'Quests', icon: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>
    </svg>
  )},
  { id: 'community', path: '/game/community', label: 'Community', icon: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/>
    </svg>
  )},
]

export default function GamePage() {
  const { tab } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const activeTab = tab || 'home'
  const ambition = useAmbitionMilestones(user?.id)

  if (!user) return null

  return (
    <div className="game-container theme-bioluminescent">
      <div className="game-content">
        {activeTab === 'home' && <GameHome ambition={ambition} userId={user.id} />}
        {activeTab === 'map' && (
          <GameMap
            questId={ambition.selectedQuestId}
            setQuestId={ambition.setSelectedQuestId}
            bigAmbition={ambition.quests.find(q => q.id === ambition.selectedQuestId)?.big_ambition}
            userId={user.id}
            quests={ambition.quests}
          />
        )}
        {activeTab === 'quests' && <GameQuests ambition={ambition} />}
        {activeTab === 'community' && (
          <div className="game-community-placeholder">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.3 }}>
              <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/>
            </svg>
            <span>Community coming soon</span>
          </div>
        )}
      </div>

      <div className="game-tab-bar">
        {TABS.map(t => (
          <button
            key={t.id}
            className={`game-tab ${activeTab === t.id ? 'active' : ''}`}
            onClick={() => navigate(t.path, { replace: true })}
          >
            {t.icon}
            <span className="game-tab-label">{t.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
