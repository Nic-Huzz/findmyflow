-- Link monopoly_moves to experiences so the co-pilot can show
-- upcoming events with capacity, venue, and attendee count alongside
-- the courage/business scoring from the move.

ALTER TABLE monopoly_moves
  ADD COLUMN IF NOT EXISTS experience_id UUID REFERENCES experiences(id);

CREATE INDEX IF NOT EXISTS idx_moves_experience
  ON monopoly_moves(experience_id)
  WHERE experience_id IS NOT NULL;
