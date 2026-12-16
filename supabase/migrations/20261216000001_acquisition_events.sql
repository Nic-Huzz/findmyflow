-- acquisition_events: tracks how each client/attendee found the user
-- Feeds referral compounding, channel mix analytics, and Claude Doc dashboard

CREATE TABLE IF NOT EXISTS acquisition_events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- What happened
  event_type TEXT NOT NULL CHECK (event_type IN ('client_acquired', 'event_attended', 'lead_captured')),

  -- How they found you
  channel TEXT NOT NULL CHECK (channel IN (
    'referral', 'instagram', 'google', 'facebook', 'tiktok', 'email',
    'event', 'marketplace', 'meta_ads', 'google_ads', 'cold_outreach',
    'partnership', 'podcast', 'youtube', 'linkedin', 'other'
  )),

  -- Referral-specific fields (null for non-referral channels)
  referrer_name TEXT,
  referrer_acquisition_event_id UUID,
  was_reminded_they_were_referred BOOLEAN DEFAULT false,

  -- Event-specific fields
  quest_id UUID REFERENCES quests(id),
  revenue_cents INTEGER,
  currency TEXT DEFAULT 'USD',

  -- Context
  notes TEXT,
  source_detail TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS: users can only see/create their own events
ALTER TABLE acquisition_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own acquisition events"
  ON acquisition_events FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own acquisition events"
  ON acquisition_events FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own acquisition events"
  ON acquisition_events FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own acquisition events"
  ON acquisition_events FOR DELETE
  USING (auth.uid() = user_id);

-- Index for dashboard queries
CREATE INDEX idx_acquisition_events_user_created
  ON acquisition_events (user_id, created_at DESC);

CREATE INDEX idx_acquisition_events_channel
  ON acquisition_events (user_id, channel);

-- Referral chain index
CREATE INDEX idx_acquisition_events_referrer
  ON acquisition_events (referrer_acquisition_event_id)
  WHERE referrer_acquisition_event_id IS NOT NULL;

-- Add referred_by column to user_stage_progress (for "you were referred" nudge)
ALTER TABLE user_stage_progress ADD COLUMN IF NOT EXISTS referred_by TEXT;
