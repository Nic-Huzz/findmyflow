-- =============================================================================
-- Ambition Game — backfill existing user data into milestone_tasks
-- Idempotent: all updates guarded by AND mt.current_count = 0
-- =============================================================================

-- 1. groan_challenges → Master It "Sessions delivered"
--    Count completed courage challenges per user+quest and seed the tier track.
UPDATE milestone_tasks mt
SET current_count = sub.cnt,
    current_tier = CASE
      WHEN sub.cnt >= 100 THEN 6
      WHEN sub.cnt >= 50  THEN 5
      WHEN sub.cnt >= 25  THEN 4
      WHEN sub.cnt >= 10  THEN 3
      WHEN sub.cnt >= 5   THEN 2
      WHEN sub.cnt >= 3   THEN 1
      ELSE 0
    END,
    updated_at = now()
FROM (
  SELECT am.id AS milestone_id, COUNT(gc.id) AS cnt
  FROM ambition_milestones am
  JOIN groan_challenges gc
    ON gc.user_id = am.user_id
   AND gc.quest_id = am.quest_id
  WHERE am.milestone_type = 'master_it'
    AND gc.completed_at IS NOT NULL
  GROUP BY am.id
) sub
WHERE mt.milestone_id = sub.milestone_id
  AND mt.label = 'Sessions delivered'
  AND mt.current_count = 0;

-- 2. income_self_reports → Get Paid "Monthly income"
--    Use the latest month's income (whole dollars, reports stored as cents).
UPDATE milestone_tasks mt
SET current_count = sub.amount_cents / 100,
    current_tier = CASE
      WHEN sub.amount_cents / 100 >= 6000 THEN 4
      WHEN sub.amount_cents / 100 >= 3000 THEN 3
      WHEN sub.amount_cents / 100 >= 1000 THEN 2
      WHEN sub.amount_cents / 100 >= 500  THEN 1
      ELSE 0
    END,
    updated_at = now()
FROM (
  SELECT DISTINCT ON (isr.user_id)
    am.id AS milestone_id, isr.amount_cents
  FROM income_self_reports isr
  JOIN ambition_milestones am
    ON am.user_id = isr.user_id
   AND am.milestone_type = 'get_paid'
  WHERE am.quest_id IS NOT NULL
  ORDER BY isr.user_id, isr.month_year DESC
) sub
WHERE mt.milestone_id = sub.milestone_id
  AND mt.label = 'Monthly income'
  AND mt.current_count = 0;

-- 3. monopoly_moves → Get Paid "Single sale"
--    Use the highest single revenue_actual ever recorded per user+quest.
UPDATE milestone_tasks mt
SET current_count = sub.max_rev,
    current_tier = CASE
      WHEN sub.max_rev >= 10000 THEN 4
      WHEN sub.max_rev >= 1000  THEN 3
      WHEN sub.max_rev >= 100   THEN 2
      WHEN sub.max_rev >= 1     THEN 1
      ELSE 0
    END,
    updated_at = now()
FROM (
  SELECT am.id AS milestone_id, MAX(mm.revenue_actual) AS max_rev
  FROM ambition_milestones am
  JOIN monopoly_moves mm
    ON mm.user_id = am.user_id
   AND mm.quest_id = am.quest_id
  WHERE am.milestone_type = 'get_paid'
    AND mm.revenue_actual > 0
  GROUP BY am.id
) sub
WHERE mt.milestone_id = sub.milestone_id
  AND mt.label = 'Single sale'
  AND mt.current_count = 0;
