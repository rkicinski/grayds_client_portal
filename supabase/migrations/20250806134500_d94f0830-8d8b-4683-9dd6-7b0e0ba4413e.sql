-- Remove folder_path column from photo_metadata table
-- This separates photo storage from file storage - photos don't need folders
ALTER TABLE public.photo_metadata 
DROP COLUMN IF EXISTS folder_path;