-- Receipt Score storage for the Nourishment branch
CREATE TABLE IF NOT EXISTS receipt_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  score INTEGER,
  classified_spend NUMERIC,
  line_items JSONB NOT NULL,
  receipt_date DATE,
  scanned_date DATE NOT NULL DEFAULT CURRENT_DATE,
  retailer TEXT,
  currency TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_receipt_scores_user_date
  ON receipt_scores(user_id, scanned_date);

ALTER TABLE receipt_scores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own receipts"
  ON receipt_scores FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert own receipts"
  ON receipt_scores FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own receipts"
  ON receipt_scores FOR UPDATE
  USING (auth.uid() = user_id);
