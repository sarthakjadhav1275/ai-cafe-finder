-- Row-Level Security (RLS) policies for Roastline (PostgreSQL 16 & Supabase compatible)
-- Ensures only the author or ACCEPTED friends can read FRIENDS-scoped recommendations,
-- and only the owner can read or mutate their saved cafes, friendships, and search logs.
--
-- Usage:
--   For direct PostgreSQL / Docker: set `app.current_user_id` inside each scoped transaction:
--     SELECT set_config('app.current_user_id', '<user-id>', true);
--   For Supabase: replace `current_setting('app.current_user_id', true)` with `auth.uid()::text`.

CREATE OR REPLACE FUNCTION app_current_user_id()
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.current_user_id', true), '');
$$;

-- Helper: checks whether two users share an ACCEPTED friendship in either direction
CREATE OR REPLACE FUNCTION app_are_friends(user_a text, user_b text)
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM "Friendship" f
    WHERE f.status = 'ACCEPTED'
      AND (
        (f."requesterId" = user_a AND f."addresseeId" = user_b)
        OR (f."requesterId" = user_b AND f."addresseeId" = user_a)
      )
  );
$$;

-- Enable RLS on user-private tables
ALTER TABLE "Recommendation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SavedCafe" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Friendship" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SearchAnalysis" ENABLE ROW LEVEL SECURITY;

-- Drop existing policies for idempotent re-application
DROP POLICY IF EXISTS recommendation_select_policy ON "Recommendation";
DROP POLICY IF EXISTS recommendation_insert_policy ON "Recommendation";
DROP POLICY IF EXISTS recommendation_update_policy ON "Recommendation";
DROP POLICY IF EXISTS recommendation_delete_policy ON "Recommendation";

CREATE POLICY recommendation_select_policy ON "Recommendation"
  FOR SELECT
  USING (
    "userId" = app_current_user_id()
    OR (
      visibility = 'FRIENDS'
      AND app_current_user_id() IS NOT NULL
      AND app_are_friends("userId", app_current_user_id())
    )
  );

CREATE POLICY recommendation_insert_policy ON "Recommendation"
  FOR INSERT
  WITH CHECK ("userId" = app_current_user_id());

CREATE POLICY recommendation_update_policy ON "Recommendation"
  FOR UPDATE
  USING ("userId" = app_current_user_id())
  WITH CHECK ("userId" = app_current_user_id());

CREATE POLICY recommendation_delete_policy ON "Recommendation"
  FOR DELETE
  USING ("userId" = app_current_user_id());

DROP POLICY IF EXISTS saved_cafe_owner_policy ON "SavedCafe";
CREATE POLICY saved_cafe_owner_policy ON "SavedCafe"
  FOR ALL
  USING ("userId" = app_current_user_id())
  WITH CHECK ("userId" = app_current_user_id());

DROP POLICY IF EXISTS friendship_member_select_policy ON "Friendship";
DROP POLICY IF EXISTS friendship_requester_insert_policy ON "Friendship";
DROP POLICY IF EXISTS friendship_member_update_policy ON "Friendship";
DROP POLICY IF EXISTS friendship_member_delete_policy ON "Friendship";

CREATE POLICY friendship_member_select_policy ON "Friendship"
  FOR SELECT
  USING (
    "requesterId" = app_current_user_id()
    OR "addresseeId" = app_current_user_id()
  );

CREATE POLICY friendship_requester_insert_policy ON "Friendship"
  FOR INSERT
  WITH CHECK ("requesterId" = app_current_user_id());

CREATE POLICY friendship_member_update_policy ON "Friendship"
  FOR UPDATE
  USING (
    "requesterId" = app_current_user_id()
    OR "addresseeId" = app_current_user_id()
  );

CREATE POLICY friendship_member_delete_policy ON "Friendship"
  FOR DELETE
  USING (
    "requesterId" = app_current_user_id()
    OR "addresseeId" = app_current_user_id()
  );

DROP POLICY IF EXISTS search_analysis_owner_policy ON "SearchAnalysis";
CREATE POLICY search_analysis_owner_policy ON "SearchAnalysis"
  FOR ALL
  USING ("userId" = app_current_user_id())
  WITH CHECK ("userId" = app_current_user_id());

