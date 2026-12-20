-- =============================================================================
-- Remarkable Scoring Redesign — replace U×S×S with 4-criteria pre/post split
-- Spec: docs/superpowers/specs/2026-12-20-remarkable-scoring-redesign.md
-- =============================================================================

-- Pre-scores (collected during move creation)
ALTER TABLE monopoly_moves ADD COLUMN IF NOT EXISTS experience_pre_score smallint CHECK (experience_pre_score BETWEEN 1 AND 4);
ALTER TABLE monopoly_moves ADD COLUMN IF NOT EXISTS kpi_pre_score smallint CHECK (kpi_pre_score BETWEEN 1 AND 3);
ALTER TABLE monopoly_moves ADD COLUMN IF NOT EXISTS distribution_pre_score smallint CHECK (distribution_pre_score BETWEEN 1 AND 3);
ALTER TABLE monopoly_moves ADD COLUMN IF NOT EXISTS results_pre_score smallint CHECK (results_pre_score BETWEEN 1 AND 3);

-- Post-scores (collected after completion)
ALTER TABLE monopoly_moves ADD COLUMN IF NOT EXISTS experience_post_score smallint CHECK (experience_post_score BETWEEN 1 AND 3);
ALTER TABLE monopoly_moves ADD COLUMN IF NOT EXISTS kpi_post_score smallint CHECK (kpi_post_score BETWEEN 1 AND 3);
ALTER TABLE monopoly_moves ADD COLUMN IF NOT EXISTS distribution_post_score smallint CHECK (distribution_post_score BETWEEN 1 AND 3);
ALTER TABLE monopoly_moves ADD COLUMN IF NOT EXISTS results_post_score smallint CHECK (results_post_score BETWEEN 1 AND 3);

-- Text inputs from the creation flow
ALTER TABLE monopoly_moves ADD COLUMN IF NOT EXISTS kpi_reason text;
ALTER TABLE monopoly_moves ADD COLUMN IF NOT EXISTS shareable_moment text;
ALTER TABLE monopoly_moves ADD COLUMN IF NOT EXISTS reach_estimate integer;
ALTER TABLE monopoly_moves ADD COLUMN IF NOT EXISTS audience_size integer;

-- Drop old U×S×S columns (data already migrated to new columns in backdate session)
-- NOTE: Only drop if no other code references them. If backdate hasn't run yet, skip drops.
-- ALTER TABLE monopoly_moves DROP COLUMN IF EXISTS uniqueness_score;
-- ALTER TABLE monopoly_moves DROP COLUMN IF EXISTS shareability_score;
-- ALTER TABLE monopoly_moves DROP COLUMN IF EXISTS simplicity_score;
