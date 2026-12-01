CREATE POLICY "Users can update own feed items"
  ON community_feed
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
