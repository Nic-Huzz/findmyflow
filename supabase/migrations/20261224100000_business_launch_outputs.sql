-- business_launch_outputs: persists structured phase outputs from /business-launch skill
-- so the Unified MCP dashboard can display the business pipeline without re-running the conversation.
-- Written by Claude via /business-launch skill, read by MCP get_guru_context + get_next_step.

CREATE TABLE IF NOT EXISTS business_launch_outputs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quest_id UUID NOT NULL REFERENCES quests(id),
  phase TEXT NOT NULL CHECK (phase IN ('position', 'offer', 'revenue', 'lead_gen', 'copy')),
  output JSONB NOT NULL,
  status TEXT DEFAULT 'designed' CHECK (status IN ('designed', 'tested', 'confirmed', 'live')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, quest_id, phase)
);

ALTER TABLE business_launch_outputs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own launch outputs"
  ON business_launch_outputs FOR ALL
  USING (auth.uid() = user_id);

CREATE INDEX idx_blo_user_quest ON business_launch_outputs(user_id, quest_id);
