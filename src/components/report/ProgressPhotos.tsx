
import { useState, useEffect } from "react";
import { ReportData } from "@/types/report";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Maximize2, Upload, CheckCircle2, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface ProgressPhotosProps {
  report: ReportData;
  projectId: string;
}

export function ProgressPhotos({ report, projectId }: ProgressPhotosProps) {
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [isTransferring, setIsTransferring] = useState(false);
  const [isTransferred, setIsTransferred] = useState(false);
  const [hasCheckedTransfer, setHasCheckedTransfer] = useState(false);
  const { toast } = useToast();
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
  const isApproved = fields["Report Approval Status"] === "Report Approved";

  // Check if photos have already been transferred
  const checkTransferStatus = async () => {
    if (!report.id || hasCheckedTransfer) return;
    
    try {
      const { data, error } = await supabase
        .from('photo_metadata')
        .select('id')
        .eq('source_report_id', report.id)
        .limit(1);

      if (error) throw error;
      
      setIsTransferred(data && data.length > 0);
      setHasCheckedTransfer(true);
    } catch (error) {
      console.error('Error checking transfer status:', error);
      setHasCheckedTransfer(true);
    }
  };

  // Auto-transfer photos when report is approved
  useEffect(() => {
    if (isApproved && photos.length > 0 && hasCheckedTransfer && !isTransferred && !isTransferring) {
      handleTransferPhotos(true); // Pass true to indicate auto-transfer
    }
  }, [isApproved, photos.length, hasCheckedTransfer, isTransferred, isTransferring]);

  // Check transfer status on component mount
  useEffect(() => {
    checkTransferStatus();
  }, [report.id]);

  const handleTransferPhotos = async (isAutoTransfer = false) => {
    if (photos.length === 0) {
      if (!isAutoTransfer) {
        toast({
          title: "No photos to transfer",
          description: "This report doesn't contain any photos.",
          variant: "destructive"
        });
      }
      return;
    }

    setIsTransferring(true);
    try {
      const { data, error } = await supabase.functions.invoke('transfer-report-photos', {
        body: { reportData: report, projectId }
      });

      if (error) throw error;

      setIsTransferred(true);
      
      if (isAutoTransfer) {
        toast({
          title: "Photos automatically transferred",
          description: `${data.transferredCount} photos have been moved to the project gallery.`,
        });
      } else {
        toast({
          title: "Photos transferred successfully",
          description: `${data.transferredCount} photos have been moved to the project gallery.`,
        });
      }

    } catch (error) {
      console.error('Transfer error:', error);
      if (!isAutoTransfer) {
        toast({
          title: "Transfer failed",
          description: "Failed to transfer photos to gallery. Please try again.",
          variant: "destructive"
        });
      }
    } finally {
      setIsTransferring(false);
    }
  };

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
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-primary">Daily Site Progress Photos</CardTitle>
          {isApproved && photos.length > 0 && (
            <div className="flex items-center gap-2">
              {isTransferring ? (
                <div className="flex items-center gap-2 text-blue-600">
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Transferring to gallery...</span>
                </div>
              ) : isTransferred ? (
                <div className="flex items-center gap-2 text-green-600">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="text-sm">Photos transferred to gallery</span>
                  <Button
                    onClick={() => handleTransferPhotos()}
                    variant="outline"
                    size="sm"
                    className="ml-2 flex items-center gap-1"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Re-transfer
                  </Button>
                </div>
              ) : (
                <Button
                  onClick={() => handleTransferPhotos()}
                  disabled={isTransferring}
                  size="sm"
                  className="flex items-center gap-1"
                >
                  <Upload className="h-4 w-4" />
                  Transfer to Gallery
                </Button>
              )}
            </div>
          )}
        </CardHeader>
        <CardContent>
          {isApproved && !isTransferred && (
            <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
              <p className="text-sm text-blue-800">
                ✓ This report is approved. Photos will be automatically transferred to the project gallery where they'll be organized by date.
              </p>
            </div>
          )}
          {isTransferred && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-md">
              <p className="text-sm text-green-800">
                ✓ Photos have been transferred to the project gallery and organized by date.
              </p>
            </div>
          )}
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
