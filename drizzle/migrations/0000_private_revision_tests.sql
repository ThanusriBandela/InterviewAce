CREATE TABLE public.revision_tests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL,
 job_role text NOT NULL,
 experience_level text NOT NULL,
 focus_area text NOT NULL,
 questions jsonb NOT NULL,
 attempts jsonb NOT NULL DEFAULT '{}'::jsonb,
 summary jsonb,
 created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.revision_tests TO authenticated;
GRANT ALL ON public.revision_tests TO service_role;
ALTER TABLE public.revision_tests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read revision tests" ON public.revision_tests FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Owners create revision tests" ON public.revision_tests FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners update revision tests" ON public.revision_tests FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Owners delete revision tests" ON public.revision_tests FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);
CREATE INDEX revision_tests_owner_created_idx ON public.revision_tests(user_id, created_at DESC);