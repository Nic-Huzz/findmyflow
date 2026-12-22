-- Phase 7: Remap saved data for Eva, Andrew, Huzz to new taxonomy
-- Covers: experience_dome_ratings, quests.branch, curiosity_clusters.branch
-- Run after Phase 4-6 code changes are deployed

BEGIN;

-- ═══════════════════════════════════════════════════════════════════
-- 1. EXPERIENCE_DOME_RATINGS — remap removed node_ids to targets
-- ═══════════════════════════════════════════════════════════════════

-- State priority: vibe_rise > fun > growth_edge > pressure > bored
-- When both old and new exist, keep the more positive state

-- Helper: for conflicting rows where target already rated,
-- update target to the better state if old is more positive
-- State order: vibe_rise=5, fun=4, growth_edge=3, pressure=2, bored=1

-- Step 1a: Update target rating to the better state where old > existing
UPDATE experience_dome_ratings target
SET ns_state = source.ns_state, updated_at = now()
FROM experience_dome_ratings source
WHERE source.user_id = target.user_id
  AND source.node_id IN (
    'car-1952','exp-dance-expression','sub-dance-1975',
    'exp-style-becoming','exp-style-scary','exp-style-turning-heads','exp-style-comfort',
    'sub-light-2020','sub-ritual-fire-2015b','sub-combustion-2019',
    'sub-mindbody-1979','sub-meditation-1950',
    'sub-somatic-1400','sub-traditional-2023',
    'sub-regen-1971','sub-regen-1994',
    'sub-safety-1400b','sub-safety-1993',
    'sub-nap-2019','sub-rest-1999',
    'exp-farmers-market'
  )
  AND target.node_id = CASE source.node_id
    WHEN 'car-1952' THEN 'exp-travel'
    WHEN 'exp-dance-expression' THEN 'exp-club-dancing'
    WHEN 'sub-dance-1975' THEN 'exp-club-dancing'
    WHEN 'exp-style-becoming' THEN 'exp-choosing-style'
    WHEN 'exp-style-scary' THEN 'exp-choosing-style'
    WHEN 'exp-style-turning-heads' THEN 'exp-choosing-style'
    WHEN 'exp-style-comfort' THEN 'exp-choosing-style'
    WHEN 'sub-light-2020' THEN 'sub-combustion-1400'
    WHEN 'sub-ritual-fire-2015b' THEN 'sub-combustion-1400'
    WHEN 'sub-combustion-2019' THEN 'sub-combustion-1400'
    WHEN 'sub-mindbody-1979' THEN 'sub-breathwork-2015'
    WHEN 'sub-meditation-1950' THEN 'sub-breathwork-2015'
    WHEN 'sub-somatic-1400' THEN 'new-breathwork'
    WHEN 'sub-traditional-2023' THEN 'sub-psychedelic-2018'
    WHEN 'sub-regen-1971' THEN 'exp-new-cuisine'
    WHEN 'sub-regen-1994' THEN 'exp-baking'
    WHEN 'sub-safety-1400b' THEN 'sub-martial-1900'
    WHEN 'sub-safety-1993' THEN 'sub-martial-1900'
    WHEN 'sub-nap-2019' THEN 'sub-sleep-2017'
    WHEN 'sub-rest-1999' THEN 'sub-sleep-2017'
    WHEN 'exp-farmers-market' THEN 'exp-new-cuisine'
  END
  AND (
    CASE source.ns_state
      WHEN 'vibe_rise' THEN 5 WHEN 'fun' THEN 4 WHEN 'growth_edge' THEN 3 WHEN 'pressure' THEN 2 WHEN 'bored' THEN 1 ELSE 0
    END
    >
    CASE target.ns_state
      WHEN 'vibe_rise' THEN 5 WHEN 'fun' THEN 4 WHEN 'growth_edge' THEN 3 WHEN 'pressure' THEN 2 WHEN 'bored' THEN 1 ELSE 0
    END
  )
  AND source.user_id IN (
    'ebe69854-2ebd-4236-a437-3a362f5e1af4',
    '35f6cf66-4b71-4570-b45e-0c833bf3fe5a',
    'a3871be4-8cc0-4463-a8d9-583c6cd252e8'
  );

-- Step 1b: For non-conflicting rows (target doesn't exist), update node_id in place
UPDATE experience_dome_ratings old
SET node_id = CASE old.node_id
    WHEN 'car-1952' THEN 'exp-travel'
    WHEN 'exp-dance-expression' THEN 'exp-club-dancing'
    WHEN 'sub-dance-1975' THEN 'exp-club-dancing'
    WHEN 'exp-style-becoming' THEN 'exp-choosing-style'
    WHEN 'exp-style-scary' THEN 'exp-choosing-style'
    WHEN 'exp-style-turning-heads' THEN 'exp-choosing-style'
    WHEN 'exp-style-comfort' THEN 'exp-choosing-style'
    WHEN 'sub-light-2020' THEN 'sub-combustion-1400'
    WHEN 'sub-ritual-fire-2015b' THEN 'sub-combustion-1400'
    WHEN 'sub-combustion-2019' THEN 'sub-combustion-1400'
    WHEN 'sub-mindbody-1979' THEN 'sub-breathwork-2015'
    WHEN 'sub-meditation-1950' THEN 'sub-breathwork-2015'
    WHEN 'sub-somatic-1400' THEN 'new-breathwork'
    WHEN 'sub-traditional-2023' THEN 'sub-psychedelic-2018'
    WHEN 'sub-regen-1971' THEN 'exp-new-cuisine'
    WHEN 'sub-regen-1994' THEN 'exp-baking'
    WHEN 'sub-safety-1400b' THEN 'sub-martial-1900'
    WHEN 'sub-safety-1993' THEN 'sub-martial-1900'
    WHEN 'sub-nap-2019' THEN 'sub-sleep-2017'
    WHEN 'sub-rest-1999' THEN 'sub-sleep-2017'
    WHEN 'exp-farmers-market' THEN 'exp-new-cuisine'
  END,
  updated_at = now()
WHERE old.node_id IN (
    'car-1952','exp-dance-expression','sub-dance-1975',
    'exp-style-becoming','exp-style-scary','exp-style-turning-heads','exp-style-comfort',
    'sub-light-2020','sub-ritual-fire-2015b','sub-combustion-2019',
    'sub-mindbody-1979','sub-meditation-1950',
    'sub-somatic-1400','sub-traditional-2023',
    'sub-regen-1971','sub-regen-1994',
    'sub-safety-1400b','sub-safety-1993',
    'sub-nap-2019','sub-rest-1999',
    'exp-farmers-market'
  )
  AND old.user_id IN (
    'ebe69854-2ebd-4236-a437-3a362f5e1af4',
    '35f6cf66-4b71-4570-b45e-0c833bf3fe5a',
    'a3871be4-8cc0-4463-a8d9-583c6cd252e8'
  )
  AND NOT EXISTS (
    SELECT 1 FROM experience_dome_ratings existing
    WHERE existing.user_id = old.user_id
    AND existing.node_id = CASE old.node_id
      WHEN 'car-1952' THEN 'exp-travel'
      WHEN 'exp-dance-expression' THEN 'exp-club-dancing'
      WHEN 'sub-dance-1975' THEN 'exp-club-dancing'
      WHEN 'exp-style-becoming' THEN 'exp-choosing-style'
      WHEN 'exp-style-scary' THEN 'exp-choosing-style'
      WHEN 'exp-style-turning-heads' THEN 'exp-choosing-style'
      WHEN 'exp-style-comfort' THEN 'exp-choosing-style'
      WHEN 'sub-light-2020' THEN 'sub-combustion-1400'
      WHEN 'sub-ritual-fire-2015b' THEN 'sub-combustion-1400'
      WHEN 'sub-combustion-2019' THEN 'sub-combustion-1400'
      WHEN 'sub-mindbody-1979' THEN 'sub-breathwork-2015'
      WHEN 'sub-meditation-1950' THEN 'sub-breathwork-2015'
      WHEN 'sub-somatic-1400' THEN 'new-breathwork'
      WHEN 'sub-traditional-2023' THEN 'sub-psychedelic-2018'
      WHEN 'sub-regen-1971' THEN 'exp-new-cuisine'
      WHEN 'sub-regen-1994' THEN 'exp-baking'
      WHEN 'sub-safety-1400b' THEN 'sub-martial-1900'
      WHEN 'sub-safety-1993' THEN 'sub-martial-1900'
      WHEN 'sub-nap-2019' THEN 'sub-sleep-2017'
      WHEN 'sub-rest-1999' THEN 'sub-sleep-2017'
      WHEN 'exp-farmers-market' THEN 'exp-new-cuisine'
    END
  );

-- Step 1c: Delete remaining old rows (conflicts that were already handled, + broken-up nodes)
DELETE FROM experience_dome_ratings
WHERE node_id IN (
    'car-1952','exp-farmers-market','exp-spiritual','sub-ordeal-2015',
    'exp-dance-expression','sub-dance-1975',
    'exp-style-becoming','exp-style-scary','exp-style-turning-heads','exp-style-comfort',
    'sub-light-2020','sub-ritual-fire-2015b','sub-combustion-2019',
    'sub-mindbody-1979','sub-meditation-1950',
    'sub-somatic-1400','sub-traditional-2023',
    'sub-regen-1971','sub-regen-1994',
    'sub-safety-1400b','sub-safety-1993',
    'sub-nap-2019','sub-rest-1999'
  )
  AND user_id IN (
    'ebe69854-2ebd-4236-a437-3a362f5e1af4',
    '35f6cf66-4b71-4570-b45e-0c833bf3fe5a',
    'a3871be4-8cc0-4463-a8d9-583c6cd252e8'
  );

-- Also remap sub-psychedelic-2016 → sub-psychedelic-2018 (Huzz's ruling)
UPDATE experience_dome_ratings
SET node_id = 'sub-psychedelic-2018', updated_at = now()
WHERE node_id = 'sub-psychedelic-2016'
  AND user_id IN (
    'ebe69854-2ebd-4236-a437-3a362f5e1af4',
    '35f6cf66-4b71-4570-b45e-0c833bf3fe5a',
    'a3871be4-8cc0-4463-a8d9-583c6cd252e8'
  )
  AND NOT EXISTS (
    SELECT 1 FROM experience_dome_ratings
    WHERE node_id = 'sub-psychedelic-2018'
    AND user_id = experience_dome_ratings.user_id
  );

DELETE FROM experience_dome_ratings
WHERE node_id = 'sub-psychedelic-2016'
  AND user_id IN (
    'ebe69854-2ebd-4236-a437-3a362f5e1af4',
    '35f6cf66-4b71-4570-b45e-0c833bf3fe5a',
    'a3871be4-8cc0-4463-a8d9-583c6cd252e8'
  );

-- ═══════════════════════════════════════════════════════════════════
-- 2. QUESTS.BRANCH — remap old branch names to new taxonomy groups
-- ═══════════════════════════════════════════════════════════════════

-- story → leisure, tools → making, play → leisure
-- bonds, healing, movement stay the same
UPDATE quests
SET branch = CASE
  WHEN 'story' = ANY(branch) THEN array_replace(branch, 'story', 'leisure')
  ELSE branch
END
WHERE 'story' = ANY(branch)
  AND user_id IN (
    'ebe69854-2ebd-4236-a437-3a362f5e1af4',
    '35f6cf66-4b71-4570-b45e-0c833bf3fe5a',
    'a3871be4-8cc0-4463-a8d9-583c6cd252e8'
  );

UPDATE quests
SET branch = array_replace(branch, 'tools', 'making')
WHERE 'tools' = ANY(branch)
  AND user_id IN (
    'ebe69854-2ebd-4236-a437-3a362f5e1af4',
    '35f6cf66-4b71-4570-b45e-0c833bf3fe5a',
    'a3871be4-8cc0-4463-a8d9-583c6cd252e8'
  );

UPDATE quests
SET branch = array_replace(branch, 'play', 'leisure')
WHERE 'play' = ANY(branch)
  AND user_id IN (
    'ebe69854-2ebd-4236-a437-3a362f5e1af4',
    '35f6cf66-4b71-4570-b45e-0c833bf3fe5a',
    'a3871be4-8cc0-4463-a8d9-583c6cd252e8'
  );

-- ═══════════════════════════════════════════════════════════════════
-- 3. CURIOSITY_CLUSTERS.BRANCH — remap old branch names
-- ═══════════════════════════════════════════════════════════════════

UPDATE curiosity_clusters
SET branch = CASE branch
  WHEN 'story' THEN 'leisure'
  WHEN 'tools' THEN 'making'
  WHEN 'status' THEN 'identity'
  WHEN 'shelter' THEN 'place'
  WHEN 'fire' THEN 'bonds'
  WHEN 'threat' THEN 'threat_fixing'
  WHEN 'play' THEN 'leisure'
  WHEN 'rest' THEN 'sleep'
  ELSE branch
END
WHERE branch IN ('story', 'tools', 'status', 'shelter', 'fire', 'threat', 'play', 'rest')
  AND user_id IN (
    'ebe69854-2ebd-4236-a437-3a362f5e1af4',
    '35f6cf66-4b71-4570-b45e-0c833bf3fe5a',
    'a3871be4-8cc0-4463-a8d9-583c6cd252e8'
  );

-- ═══════════════════════════════════════════════════════════════════
-- 4. QUESTS.FORMAT_PICKS — fix the one dropped sub-node label
-- ═══════════════════════════════════════════════════════════════════

-- "Urban adventure challenge" → "Scavenger hunt" (fmt-retreat-urban relabelled)
UPDATE quests
SET format_picks = array_replace(format_picks, 'Urban adventure challenge', 'Scavenger hunt')
WHERE 'Urban adventure challenge' = ANY(format_picks)
  AND user_id IN (
    'ebe69854-2ebd-4236-a437-3a362f5e1af4',
    '35f6cf66-4b71-4570-b45e-0c833bf3fe5a',
    'a3871be4-8cc0-4463-a8d9-583c6cd252e8'
  );

COMMIT;
