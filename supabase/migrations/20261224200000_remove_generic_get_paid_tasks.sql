-- Remove generic get_paid tools + learning tasks seeded from ambitionStarters.js
-- These are replaced by career-specific playbook tasks via challengeGenerator.
-- Only affects get_paid milestones. Other milestones keep their tools/learning.

-- Step 1: Delete the 3 generic tools tasks
DELETE FROM milestone_tasks
WHERE trunk_type = 'tools'
  AND label IN ('Set up CRM', 'Build landing page', 'Create first ad')
  AND milestone_id IN (
    SELECT id FROM ambition_milestones WHERE milestone_type = 'get_paid'
  );

-- Step 2: Delete the 7 generic learning tasks (offer architecture starters)
DELETE FROM milestone_tasks
WHERE trunk_type = 'learning'
  AND source IS NULL  -- playbook tasks have source = 'playbook', generic starters have NULL
  AND label IN (
    'Attraction offer',
    'Core offer with a price on it',
    'Upsell offer',
    'Downsell offer',
    'Continuity offer',
    'Best customer acquisition channel identified',
    'Follow-on sell at an event'
  )
  AND milestone_id IN (
    SELECT id FROM ambition_milestones WHERE milestone_type = 'get_paid'
  );
