ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'ready',
  ADD COLUMN IF NOT EXISTS processed_chunks integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total_chunks integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS process_error text;