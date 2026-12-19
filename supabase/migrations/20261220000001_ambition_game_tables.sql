-- =============================================================================
-- Ambition Game — milestones, locks, tasks + extend quests/moves
-- =============================================================================

-- 1. Milestones: 4 per path + 2 global per user
CREATE TABLE IF NOT EXISTS ambition_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quest_id UUID REFERENCES quests(id) ON DELETE CASCADE,
  milestone_type TEXT NOT NULL CHECK (milestone_type IN ('be_it', 'live_there', 'master_it', 'get_paid', 'live_well', 'regulate')),
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, milestone_type, quest_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_global_milestones_unique
  ON ambition_milestones (user_id, milestone_type)
  WHERE quest_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_milestones_user ON ambition_milestones(user_id);
CREATE INDEX IF NOT EXISTS idx_milestones_quest ON ambition_milestones(quest_id);

ALTER TABLE ambition_milestones ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own milestones" ON ambition_milestones FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own milestones" ON ambition_milestones FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own milestones" ON ambition_milestones FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own milestones" ON ambition_milestones FOR DELETE USING (auth.uid() = user_id);

-- 2. Locks: beliefs blocking each milestone (multiple per milestone)
CREATE TABLE IF NOT EXISTS milestone_locks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  milestone_id UUID NOT NULL REFERENCES ambition_milestones(id) ON DELETE CASCADE,
  lock_type TEXT NOT NULL CHECK (lock_type IN ('inside', 'outside')),
  belief_text TEXT,
  protective_voice TEXT,
  matrix_code TEXT,
  cleared BOOLEAN NOT NULL DEFAULT false,
  cleared_at TIMESTAMPTZ,
  session_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_locks_milestone ON milestone_locks(milestone_id);

ALTER TABLE milestone_locks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own locks" ON milestone_locks FOR SELECT
  USING (EXISTS (SELECT 1 FROM ambition_milestones am WHERE am.id = milestone_id AND am.user_id = auth.uid()));
CREATE POLICY "Users insert own locks" ON milestone_locks FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM ambition_milestones am WHERE am.id = milestone_id AND am.user_id = auth.uid()));
CREATE POLICY "Users update own locks" ON milestone_locks FOR UPDATE
  USING (EXISTS (SELECT 1 FROM ambition_milestones am WHERE am.id = milestone_id AND am.user_id = auth.uid()));
CREATE POLICY "Users delete own locks" ON milestone_locks FOR DELETE
  USING (EXISTS (SELECT 1 FROM ambition_milestones am WHERE am.id = milestone_id AND am.user_id = auth.uid()));

-- 3. Tasks: mixed setup (0/1) and tier (levelled) under each milestone
CREATE TABLE IF NOT EXISTS milestone_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  milestone_id UUID NOT NULL REFERENCES ambition_milestones(id) ON DELETE CASCADE,
  trunk_type TEXT NOT NULL CHECK (trunk_type IN ('core', 'tools', 'learning', 'inside_lock', 'outside_lock')),
  label TEXT NOT NULL,
  task_type TEXT NOT NULL CHECK (task_type IN ('setup', 'tier')),
  completed_at TIMESTAMPTZ,
  tier_thresholds INT[],
  current_count INT NOT NULL DEFAULT 0,
  current_tier INT NOT NULL DEFAULT 0,
  gem_value INT,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(milestone_id, trunk_type, label)
);

CREATE INDEX IF NOT EXISTS idx_tasks_milestone ON milestone_tasks(milestone_id);

ALTER TABLE milestone_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own tasks" ON milestone_tasks FOR SELECT
  USING (EXISTS (SELECT 1 FROM ambition_milestones am WHERE am.id = milestone_id AND am.user_id = auth.uid()));
CREATE POLICY "Users insert own tasks" ON milestone_tasks FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM ambition_milestones am WHERE am.id = milestone_id AND am.user_id = auth.uid()));
CREATE POLICY "Users update own tasks" ON milestone_tasks FOR UPDATE
  USING (EXISTS (SELECT 1 FROM ambition_milestones am WHERE am.id = milestone_id AND am.user_id = auth.uid()));
CREATE POLICY "Users delete own tasks" ON milestone_tasks FOR DELETE
  USING (EXISTS (SELECT 1 FROM ambition_milestones am WHERE am.id = milestone_id AND am.user_id = auth.uid()));

-- 4. Extend existing tables
ALTER TABLE quests ADD COLUMN IF NOT EXISTS big_ambition TEXT;
ALTER TABLE quests ADD COLUMN IF NOT EXISTS big_ambition_unlocked BOOLEAN DEFAULT false;
ALTER TABLE monopoly_moves ADD COLUMN IF NOT EXISTS trunk_tags TEXT[];
ALTER TABLE monopoly_moves ADD COLUMN IF NOT EXISTS reinforced_task_ids UUID[];

-- 5. Seed milestones for existing active quests
INSERT INTO ambition_milestones (user_id, quest_id, milestone_type)
SELECT q.user_id, q.id, t.type
FROM quests q
CROSS JOIN (VALUES ('be_it'), ('live_there'), ('master_it'), ('get_paid')) AS t(type)
WHERE q.status = 'active'
ON CONFLICT DO NOTHING;

-- 6. Seed global milestones for existing users
INSERT INTO ambition_milestones (user_id, quest_id, milestone_type)
SELECT DISTINCT q.user_id, NULL::UUID, t.type
FROM quests q
CROSS JOIN (VALUES ('live_well'), ('regulate')) AS t(type)
WHERE q.status = 'active'
ON CONFLICT DO NOTHING;

-- 7. Backfill trunk_tags on existing monopoly_moves
UPDATE monopoly_moves SET trunk_tags = ARRAY(
  SELECT DISTINCT tag FROM (
    SELECT CASE WHEN revenue_actual > 0 THEN 'get_paid' END AS tag
    UNION ALL
    SELECT CASE WHEN people_actual > 0 THEN 'master_it' END
  ) sub WHERE tag IS NOT NULL
)
WHERE trunk_tags IS NULL;
