CREATE TABLE public.feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating integer NOT NULL DEFAULT 5,
  message text NOT NULL DEFAULT '',
  page text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.feedback TO authenticated;
GRANT ALL ON public.feedback TO service_role;

ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY feedback_select_own ON public.feedback FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY feedback_insert_own ON public.feedback FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE INDEX feedback_user_created_idx ON public.feedback (user_id, created_at DESC);

CREATE TRIGGER feedback_updated_at BEFORE UPDATE ON public.feedback
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();