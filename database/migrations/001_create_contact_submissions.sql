-- ==========================================================================
-- ASTRATHON Contact & Inquiry Submissions Schema (PostgreSQL / Supabase)
-- ==========================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.contact_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 120),
  email TEXT NOT NULL CHECK (char_length(email) BETWEEN 5 AND 254),
  subject TEXT NOT NULL CHECK (char_length(subject) BETWEEN 3 AND 160),
  message TEXT NOT NULL CHECK (char_length(message) BETWEEN 10 AND 3000),
  phone TEXT CHECK (phone IS NULL OR char_length(phone) <= 30),
  inquiry_type TEXT NOT NULL DEFAULT 'contact' CHECK (inquiry_type IN ('contact', 'registration')),
  submission_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'replied', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contact_submissions_created_at
  ON public.contact_submissions (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_contact_submissions_status
  ON public.contact_submissions (status);

CREATE INDEX IF NOT EXISTS idx_contact_submissions_hash_recent
  ON public.contact_submissions (submission_hash, created_at DESC);

CREATE OR REPLACE FUNCTION public.set_contact_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_contact_submissions_updated_at ON public.contact_submissions;

CREATE TRIGGER trg_contact_submissions_updated_at
  BEFORE UPDATE ON public.contact_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_contact_updated_at();

-- Enable Row Level Security and grant NO anonymous public access.
-- Server-side PostgreSQL (DATABASE_URL) or Supabase service_role key bypasses RLS securely.
ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.contact_submissions FROM anon, authenticated;
