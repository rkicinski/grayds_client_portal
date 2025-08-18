-- Add new fields to photo_metadata table for report photo transfers
ALTER TABLE public.photo_metadata 
ADD COLUMN source_report_id TEXT,
ADD COLUMN report_date DATE,
ADD COLUMN photo_type TEXT DEFAULT 'manual' CHECK (photo_type IN ('manual', 'report_transfer'));

-- Create index for better performance when filtering by report
CREATE INDEX idx_photo_metadata_source_report ON public.photo_metadata(source_report_id);
CREATE INDEX idx_photo_metadata_report_date ON public.photo_metadata(report_date);
CREATE INDEX idx_photo_metadata_photo_type ON public.photo_metadata(photo_type);