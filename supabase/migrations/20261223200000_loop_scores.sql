-- loop_scores: tracks business launch progress per quest across 3 loops
-- (position, offer, flywheel). History enables quarterly diffing.

create table if not exists loop_scores (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  quest_id uuid references quests not null,
  loop_type text not null check (loop_type in ('position', 'offer', 'flywheel')),
  score integer not null default 0,
  axis_scores jsonb,       -- per-axis breakdown (e.g. WHO/WHAT/HOW for position)
  data jsonb,              -- raw data snapshot (SparkToro JSON, offer pieces, etc.)
  awareness_bridge text,   -- Schwartz awareness level of audience
  scored_at timestamptz default now(),
  source text default 'manual'
);

-- Indexes for common queries
create index if not exists idx_loop_scores_user_quest on loop_scores(user_id, quest_id);
create index if not exists idx_loop_scores_latest on loop_scores(user_id, quest_id, loop_type, scored_at desc);

-- Computed columns on quests for quick app display
alter table quests add column if not exists position_score integer;
alter table quests add column if not exists offer_score integer;
alter table quests add column if not exists flywheel_score integer;
alter table quests add column if not exists last_scored_at timestamptz;

-- Dimension ratings on milestone_tasks for micro-rating UX
-- Stores user-rated dome dimensions after completing a get_paid challenge
alter table milestone_tasks add column if not exists dimension_ratings jsonb;
-- e.g. { "vulnerability": 3, "stakes": 4, "rarity": 2, "identity": 5, "context": 1 }

-- Auto-tagged courage dimensions from playbook data
alter table milestone_tasks add column if not exists courage_tags jsonb;
-- e.g. { "people": 2, "money": 3, "business_commitment": 1 }

-- Source tracking: which system seeded this task
alter table milestone_tasks add column if not exists source text;
-- 'playbook', 'business_launch', 'manual', or null (generic starter)

-- Challenge category for merged challenges
alter table milestone_tasks add column if not exists challenge_category text;
-- 'setup', 'build', 'test', 'system', 'measure'

-- Skill suggestions from guruStackTriggerMap
alter table milestone_tasks add column if not exists suggested_skills text[];
-- e.g. ['landing-page-copy', 'hormozi-offers']

-- User career progress for peer matching
create table if not exists user_career_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  quest_id uuid references quests not null,
  career_id text not null,
  current_rung text not null default 'employed',
  ladder_type text not null default 'service',
  updated_at timestamptz default now(),
  UNIQUE(user_id, quest_id)
);

create index if not exists idx_ucp_career_rung on user_career_progress(career_id, current_rung);
create index if not exists idx_ucp_user on user_career_progress(user_id);

alter table user_career_progress enable row level security;

create policy "Users can view all career progress (for peer matching)"
  on user_career_progress for select
  using (true);

create policy "Users can insert their own career progress"
  on user_career_progress for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own career progress"
  on user_career_progress for update
  using (auth.uid() = user_id);

-- RLS policies for loop_scores
alter table loop_scores enable row level security;

create policy "Users can view their own loop scores"
  on loop_scores for select
  using (auth.uid() = user_id);

create policy "Users can insert their own loop scores"
  on loop_scores for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own loop scores"
  on loop_scores for update
  using (auth.uid() = user_id);

-- Function to sync latest loop score to quest computed columns
create or replace function sync_quest_loop_scores()
returns trigger as $$
begin
  update quests set
    position_score = (
      select score from loop_scores
      where quest_id = NEW.quest_id and user_id = NEW.user_id and loop_type = 'position'
      order by scored_at desc limit 1
    ),
    offer_score = (
      select score from loop_scores
      where quest_id = NEW.quest_id and user_id = NEW.user_id and loop_type = 'offer'
      order by scored_at desc limit 1
    ),
    flywheel_score = (
      select score from loop_scores
      where quest_id = NEW.quest_id and user_id = NEW.user_id and loop_type = 'flywheel'
      order by scored_at desc limit 1
    ),
    last_scored_at = NEW.scored_at
  where id = NEW.quest_id;
  return NEW;
end;
$$ language plpgsql security definer;

create trigger trg_sync_quest_loop_scores
  after insert or update on loop_scores
  for each row execute function sync_quest_loop_scores();
