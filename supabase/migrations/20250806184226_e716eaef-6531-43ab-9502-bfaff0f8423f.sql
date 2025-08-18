-- Add status tracking columns to photo_metadata table
CREATE TYPE photo_status AS ENUM ('pending', 'approved', 'issue');

ALTER TABLE public.photo_metadata 
ADD COLUMN status photo_status DEFAULT 'pending',
ADD COLUMN status_updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
ADD COLUMN status_notes TEXT;