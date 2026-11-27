-- Add configurable video and mobile video URLs to hero banner
ALTER TABLE hero_banner ADD COLUMN IF NOT EXISTS video_url VARCHAR(500);
ALTER TABLE hero_banner ADD COLUMN IF NOT EXISTS mobile_video_url VARCHAR(500);
