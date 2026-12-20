-- =============================================================================
-- Branch Check-ins: daily readings for the 5 Live Well branches
-- One row per user per branch per day. Value range depends on branch.
-- =============================================================================

CREATE TABLE IF NOT EXISTS branch_checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  branch TEXT NOT NULL CHECK (branch IN ('movement', 'nourishment', 'sleep', 'bonds', 'leisure')),
  checkin_date DATE NOT NULL DEFAULT CURRENT_DATE,
  value NUMERIC,
  raw_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, branch, checkin_date)
);

CREATE INDEX IF NOT EXISTS idx_branch_checkins_user_date
  ON branch_checkins(user_id, checkin_date);

ALTER TABLE branch_checkins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own checkins"
  ON branch_checkins FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own checkins"
  ON branch_checkins FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own checkins"
  ON branch_checkins FOR UPDATE USING (auth.uid() = user_id);
