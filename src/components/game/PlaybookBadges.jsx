// src/components/game/PlaybookBadges.jsx
// Skill badge and courage tag components extracted from GameQuests.jsx

// ——— Skill Badge (shows matched guru skill) ———
export function SkillBadge({ skills }) {
  if (!skills || skills.length === 0) return null
  // Show first skill only, with a +N indicator if more
  const primary = skills[0].replace(/-/g, ' ')
  return (
    <span className="game-quests-skill-badge" title={skills.join(', ')}>
      /{skills[0]}
      {skills.length > 1 && <span className="game-quests-skill-more">+{skills.length - 1}</span>}
    </span>
  )
}

// ——— Courage Tags display ———
export function CourageTags({ courage }) {
  if (!courage) return null
  const dims = []
  if (courage.people > 0) dims.push({ label: 'People', value: courage.people })
  if (courage.money > 0) dims.push({ label: 'Money', value: courage.money })
  if (courage.business_commitment > 0) dims.push({ label: 'Commitment', value: courage.business_commitment })
  if (dims.length === 0) return null

  return (
    <div className="game-quests-courage-tags">
      {dims.map(d => (
        <span key={d.label} className="game-quests-courage-tag" data-level={d.value}>
          {d.label}
        </span>
      ))}
    </div>
  )
}
