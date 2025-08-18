-- Add file_path column to store the storage bucket path
ALTER TABLE public.file_metadata 
ADD COLUMN file_path TEXT NOT NULL DEFAULT '';