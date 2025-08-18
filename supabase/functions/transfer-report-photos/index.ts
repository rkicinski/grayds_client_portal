import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { reportData, projectId } = await req.json();
    
    if (!reportData || !projectId) {
      return new Response(
        JSON.stringify({ error: 'Missing reportData or projectId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Starting photo transfer for report ${reportData.id} in project ${projectId}`);

    const transferredPhotos = [];
    const fields = reportData.fields;
    const reportDate = fields["Date"] ? new Date(fields["Date"]).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];

    // Set project context for RLS
    await supabase.rpc('set_project_context', { project_id: projectId });

    // Process photos from slots 1-5
    for (let i = 1; i <= 5; i++) {
      const photoField = fields[`Daily Progress Photos [${i}]`] || [];
      const description = fields[`Daily Progress Photo Description [${i}]`] || "";

      if (photoField && photoField.length > 0) {
        for (let photoIndex = 0; photoIndex < photoField.length; photoIndex++) {
          const photo = photoField[photoIndex];
          const photoUrl = photo.thumbnails?.large?.url || photo.url;
          
          if (!photoUrl) continue;

          try {
            console.log(`Downloading photo from: ${photoUrl}`);
            
            // Download the photo from Airtable
            const response = await fetch(photoUrl);
            if (!response.ok) {
              console.error(`Failed to download photo: ${response.status}`);
              continue;
            }

            const photoBlob = await response.blob();
            const fileExtension = photo.filename?.split('.').pop() || 'jpg';
            const fileName = `report-${reportData.id}-photo-${i}-${photoIndex + 1}-${Date.now()}.${fileExtension}`;
            const filePath = `${projectId}/${reportDate}/${fileName}`;

            console.log(`Uploading photo to: ${filePath}`);

            // Upload to Supabase storage
            const { data: uploadData, error: uploadError } = await supabase.storage
              .from('project-photos')
              .upload(filePath, photoBlob, {
                contentType: photo.type || 'image/jpeg',
                upsert: false
              });

            if (uploadError) {
              console.error('Upload error:', uploadError);
              continue;
            }

            // Get public URL
            const { data: { publicUrl } } = supabase.storage
              .from('project-photos')
              .getPublicUrl(filePath);

            console.log(`Photo uploaded successfully, creating metadata record`);

            // Create metadata record with transfer timestamp
            const { data: metadataData, error: metadataError } = await supabase
              .from('photo_metadata')
              .insert({
                project_id: projectId,
                file_path: filePath,
                file_name: fileName,
                description: description || `Photo ${i} from report ${reportData.fields["Report Name"] || reportData.id}`,
                upload_date: reportDate,
                status: 'approved',
                source_report_id: reportData.id,
                report_date: reportDate,
                photo_type: 'report_transfer',
                source_report_transferred_at: new Date().toISOString()
              })
              .select()
              .single();

            if (metadataError) {
              console.error('Metadata error:', metadataError);
              // Try to clean up uploaded file
              await supabase.storage.from('project-photos').remove([filePath]);
              continue;
            }

            transferredPhotos.push({
              fileName,
              filePath,
              publicUrl,
              description,
              metadataId: metadataData.id
            });

            console.log(`Successfully transferred photo ${i}-${photoIndex + 1}`);

          } catch (error) {
            console.error(`Error processing photo ${i}-${photoIndex + 1}:`, error);
          }
        }
      }
    }

    console.log(`Transfer complete. Transferred ${transferredPhotos.length} photos`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        transferredCount: transferredPhotos.length,
        transferredPhotos 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in transfer-report-photos function:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});