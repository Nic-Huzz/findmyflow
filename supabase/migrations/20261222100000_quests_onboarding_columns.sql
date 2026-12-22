-- Add onboarding columns for merged 2-hour call
-- Spec: docs/superpowers/specs/2026-12-22-merged-onboarding-spec.md section 6.3

ALTER TABLE quests ADD COLUMN IF NOT EXISTS big_ambition text;
ALTER TABLE quests ADD COLUMN IF NOT EXISTS amount_willing_to_lose integer;       -- cents
ALTER TABLE quests ADD COLUMN IF NOT EXISTS runway_months numeric;                -- computed: amount / monthly_cost
ALTER TABLE quests ADD COLUMN IF NOT EXISTS current_branch_scores jsonb;           -- {movement: 1-3, nourishment: 1-3, ...}
ALTER TABLE quests ADD COLUMN IF NOT EXISTS dream_branch_scores jsonb;             -- same shape
ALTER TABLE quests ADD COLUMN IF NOT EXISTS persona_name text;                     -- kept essence name or custom rename
