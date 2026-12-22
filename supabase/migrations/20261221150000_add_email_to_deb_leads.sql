-- Add email column to deb_leads for Discovery Map email capture
ALTER TABLE deb_leads ADD COLUMN IF NOT EXISTS email text;

-- Allow anon to update email on existing leads (for PATCH by ID)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'deb_leads' AND policyname = 'anon_update_email'
  ) THEN
    CREATE POLICY anon_update_email ON deb_leads FOR UPDATE TO anon USING (true) WITH CHECK (true);
  END IF;
END $$;
