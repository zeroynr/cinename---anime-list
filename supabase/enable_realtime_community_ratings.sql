-- ==========================================================
-- Sorai App: Enable Real-time Community Ratings for All Users
-- Run this in your Supabase SQL Editor
-- ==========================================================

-- 1. Drop the restrictive select policy (if exists)
DROP POLICY IF EXISTS "Users can view their own list" ON user_anime_list;
DROP POLICY IF EXISTS "Allow anyone to read anime lists for community scores" ON user_anime_list;
DROP POLICY IF EXISTS "Public can view anime ratings" ON user_anime_list;

-- 2. Allow anyone (both guests and authenticated users) to read anime list and scores
-- This allows real-time community rating calculation across all users!
CREATE POLICY "Public can view anime ratings"
  ON user_anime_list FOR SELECT
  TO anon, authenticated
  USING (true);

-- 3. Ensure INSERT, UPDATE, DELETE policies remain strictly secured to each owner
DROP POLICY IF EXISTS "Users can insert into their own list" ON user_anime_list;
CREATE POLICY "Users can insert into their own list"
  ON user_anime_list FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own list" ON user_anime_list;
CREATE POLICY "Users can update their own list"
  ON user_anime_list FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete from their own list" ON user_anime_list;
CREATE POLICY "Users can delete from their own list"
  ON user_anime_list FOR DELETE
  USING (auth.uid() = user_id);

-- 4. Enable Supabase Realtime WebSocket for the user_anime_list table
-- This allows live rating updates to push instantly to other users' screens!
ALTER PUBLICATION supabase_realtime ADD TABLE user_anime_list;
