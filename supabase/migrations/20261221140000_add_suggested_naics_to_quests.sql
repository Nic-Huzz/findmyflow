-- Add suggested_naics column to quests table
-- Stores AI-inferred NAICS industry codes from category stem analysis
-- Used to pull industry-specific SOI sole prop data in Economics Screen
ALTER TABLE quests ADD COLUMN IF NOT EXISTS suggested_naics text[];
