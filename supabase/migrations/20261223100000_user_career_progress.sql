-- User career progress: tracks which career, rung, and ladder a user is on per quest.
-- Enables peer matching ("show me other retreat facilitators at Rung 1").

CREATE TABLE user_career_progress (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  quest_id UUID REFERENCES quests(id) ON DELETE CASCADE NOT NULL,
  career_id TEXT NOT NULL,
  current_rung TEXT NOT NULL DEFAULT 'employed',
  ladder_type TEXT NOT NULL,
  started_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, quest_id)
);

-- Fast peer matching lookups
CREATE INDEX idx_career_progress_peer ON user_career_progress(career_id, current_rung);
CREATE INDEX idx_career_progress_user ON user_career_progress(user_id);

-- RLS
ALTER TABLE user_career_progress ENABLE ROW LEVEL SECURITY;

-- Authenticated users can see all career progress (needed for peer matching)
CREATE POLICY "Authenticated users can read all career progress"
  ON user_career_progress FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- Users can only write their own rows
CREATE POLICY "Users can insert own progress"
  ON user_career_progress FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own progress"
  ON user_career_progress FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own progress"
  ON user_career_progress FOR DELETE
  USING (auth.uid() = user_id);
