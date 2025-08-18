-- Update storage policies to work with Airtable authentication (anonymous users with project context)

-- Drop existing restrictive storage policies
DROP POLICY IF EXISTS "Avatar images are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can view their own documents" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own documents" ON storage.objects;

-- Create new permissive storage policies that work with project context
-- Project Photos bucket policies
CREATE POLICY "Anyone can view project photos" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'project-photos');

CREATE POLICY "Anyone can upload project photos" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'project-photos');

CREATE POLICY "Anyone can update project photos" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'project-photos');

CREATE POLICY "Anyone can delete project photos" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'project-photos');

-- Project Files bucket policies
CREATE POLICY "Anyone can view project files" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'project-files');

CREATE POLICY "Anyone can upload project files" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'project-files');

CREATE POLICY "Anyone can update project files" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'project-files');

CREATE POLICY "Anyone can delete project files" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'project-files');

-- Ensure the buckets are public
UPDATE storage.buckets 
SET public = true 
WHERE id IN ('project-photos', 'project-files');