-- Onboarding persistence: proper DB columns for data currently lost in localStorage/JSONB

-- Quest-level category data (written after category stems, stage 7)
ALTER TABLE quests
  ADD COLUMN IF NOT EXISTS category_name TEXT,
  ADD COLUMN IF NOT EXISTS super_profile TEXT;

-- User-level onboarding snapshot (written at signup promotion)
ALTER TABLE lead_flow_profiles
  ADD COLUMN IF NOT EXISTS detected_protective_voice TEXT,
  ADD COLUMN IF NOT EXISTS wound_data JSONB,
  ADD COLUMN IF NOT EXISTS onboarding_dimensions JSONB,
  ADD COLUMN IF NOT EXISTS onboarding_snapshot JSONB,
  ADD COLUMN IF NOT EXISTS promoted_at TIMESTAMPTZ;
