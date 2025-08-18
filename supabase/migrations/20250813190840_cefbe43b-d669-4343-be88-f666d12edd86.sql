-- Add transfer tracking to photo_metadata table
ALTER TABLE photo_metadata 
ADD COLUMN IF NOT EXISTS source_report_transferred_at TIMESTAMP WITH TIME ZONE;

-- Add index for efficient lookups
CREATE INDEX IF NOT EXISTS idx_photo_metadata_source_report_id 
ON photo_metadata(source_report_id) 
WHERE source_report_id IS NOT NULL;