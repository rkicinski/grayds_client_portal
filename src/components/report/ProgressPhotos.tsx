
import { useState } from "react";
import { ReportData } from "@/types/report";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Maximize2 } from "lucide-react";

interface ProgressPhotosProps {
  report: ReportData;
}

export function ProgressPhotos({ report }: ProgressPhotosProps) {
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const fields = report.fields;
  
  // Function to create photo objects with URL and description
  const createPhotoObjects = () => {
    const photoSets = [];
    
    // For each of the 5 possible photo slots
    for (let i = 1; i <= 5; i++) {
      const photoField = fields[`Daily Progress Photos [${i}]`] || [];
      const description = fields[`Daily Progress Photo Description [${i}]`] || "";
      
      // If this photo field has attachments, add them all
      if (photoField && photoField.length > 0) {
        photoField.forEach((photo, photoIndex) => {
          photoSets.push({
            url: photo.thumbnails?.large?.url || photo.url,
            description: description,
            index: `${i}-${photoIndex}`
          });
        });
      }
    }
    
    return photoSets;
  };

  const photos = createPhotoObjects();

  if (photos.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-primary">Daily Site Progress Photos</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-12">
            No photos available for this report
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-primary">Daily Site Progress Photos</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {photos.map(photo => (
              <div key={photo.index} className="flex flex-col">
                <div className="relative group h-48 bg-gray-100 rounded-md overflow-hidden">
                  {photo.url ? (
                    <>
                      <img 
                        src={photo.url} 
                        alt={`Progress photo ${photo.index}`} 
                        className="w-full h-full object-cover cursor-pointer transition-transform group-hover:scale-105"
                        onClick={() => setSelectedPhoto(photo.url)}
                      />
                      <div 
                        className="absolute inset-0 bg-black/0 group-hover:bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={() => setSelectedPhoto(photo.url)}
                      >
                        <Maximize2 className="text-white h-8 w-8" />
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground">
                      No image
                    </div>
                  )}
                </div>
                {photo.description && (
                  <div className="mt-2 text-sm">
                    {photo.description}
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!selectedPhoto} onOpenChange={(open) => !open && setSelectedPhoto(null)}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden">
          <DialogTitle className="sr-only">Photo View</DialogTitle>
          {selectedPhoto && (
            <div className="relative w-full h-full max-h-[80vh] bg-black flex items-center justify-center">
              <img 
                src={selectedPhoto} 
                alt="Expanded photo" 
                className="max-w-full max-h-full object-contain"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
