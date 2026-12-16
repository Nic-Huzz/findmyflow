-- =============================================================================
-- Monopoly Moves — Game Board gem data layer
-- Extends groan_challenges with business metrics + remarkability scores.
-- One monopoly_move per courage challenge (1:1 FK).
-- Ghost gems (is_ghost = true) have no groan_challenge yet.
-- =============================================================================

CREATE TABLE monopoly_moves (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  groan_challenge_id UUID REFERENCES groan_challenges(id) ON DELETE SET NULL UNIQUE,
  quest_id UUID REFERENCES quests(id) ON DELETE SET NULL,

  -- Step 1: What are you going to do?
  description text NOT NULL,

  -- Steps 2-4: Remarkability (the upgrade loop)
  gem_name text,
  uniqueness_score smallint CHECK (uniqueness_score BETWEEN 1 AND 5),
  shareability_score smallint CHECK (shareability_score BETWEEN 1 AND 5),
  simplicity_score smallint CHECK (simplicity_score BETWEEN 1 AND 5),

  -- Steps 5-7: Business metrics (whole dollars, not cents)
  kpi_label text,
  kpi_target integer,
  kpi_actual integer,
  distribution_platforms text[],
  distribution_reach_target integer,
  distribution_reach_actual integer,
  revenue_target integer,
  revenue_actual integer,
  people_target integer,
  people_actual integer,

  -- Ghost gems
  is_ghost boolean DEFAULT false,
  source text CHECK (source IN ('ai_generated', 'user_created', 'ai_inspired')),
  rationale text,              -- AI explanation for ghost gem suggestions

  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Indexes
CREATE INDEX idx_monopoly_moves_user ON monopoly_moves(user_id);
CREATE INDEX idx_monopoly_moves_quest ON monopoly_moves(quest_id);
CREATE INDEX idx_monopoly_moves_ghost ON monopoly_moves(user_id, is_ghost) WHERE is_ghost = true;

-- RLS: users can only see/modify their own rows
ALTER TABLE monopoly_moves ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own monopoly_moves"
  ON monopoly_moves FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert own monopoly_moves"
  ON monopoly_moves FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own monopoly_moves"
  ON monopoly_moves FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users delete own monopoly_moves"
  ON monopoly_moves FOR DELETE
  USING (auth.uid() = user_id);
