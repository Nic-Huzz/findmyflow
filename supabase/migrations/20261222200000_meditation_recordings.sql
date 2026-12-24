-- =============================================================================
-- Meditation Recording Infrastructure
-- Game tables (ambition_milestones, milestone_locks, milestone_tasks) already
-- exist from 20261220000001_ambition_game_tables.sql. This migration adds
-- only the meditation recording layer + new quests columns for the merged call.
-- =============================================================================

-- 1. Meditation recordings: one row per meditation session
CREATE TABLE IF NOT EXISTS meditation_recordings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quest_id UUID REFERENCES quests(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'recording' CHECK (status IN ('recording', 'processing', 'completed', 'failed')),
  chunk_count INT NOT NULL DEFAULT 0,
  storage_path TEXT,                    -- base path in Storage: {user_id}/{recording_id}/
  transcript_raw TEXT,                  -- full assembled transcript from Deepgram
  transcript_split JSONB,              -- stage boundaries after Claude split
  extraction_results JSONB,            -- merged results from parallel extraction calls
  duration_seconds INT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_meditation_recordings_user
  ON meditation_recordings(user_id);

ALTER TABLE meditation_recordings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own recordings"
  ON meditation_recordings FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own recordings"
  ON meditation_recordings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own recordings"
  ON meditation_recordings FOR UPDATE USING (auth.uid() = user_id);

-- 2. New columns on quests for merged onboarding (additive, safe)
-- big_ambition + big_ambition_unlocked already added by 20261220000001
ALTER TABLE quests ADD COLUMN IF NOT EXISTS persona_name TEXT;
ALTER TABLE quests ADD COLUMN IF NOT EXISTS amount_willing_to_lose INTEGER;  -- cents
ALTER TABLE quests ADD COLUMN IF NOT EXISTS runway_months NUMERIC;
ALTER TABLE quests ADD COLUMN IF NOT EXISTS current_branch_scores JSONB;     -- {movement: 1-3, ...}
ALTER TABLE quests ADD COLUMN IF NOT EXISTS dream_branch_scores JSONB;       -- same shape

-- 3. Create Storage bucket for meditation audio chunks
INSERT INTO storage.buckets (id, name, public)
VALUES ('meditation-audio', 'meditation-audio', false)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: users can upload/read their own audio
CREATE POLICY "Users upload own meditation audio"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'meditation-audio' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users read own meditation audio"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'meditation-audio' AND (storage.foldername(name))[1] = auth.uid()::text);
