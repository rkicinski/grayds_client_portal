import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Upload, X, Image } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { setProjectContext } from "@/lib/supabase-helpers";

interface PhotoUploadProps {
  projectId: string;
  onUploadComplete?: () => void;
  maxPhotos?: number;
}

export function PhotoUpload({ 
  projectId, 
  onUploadComplete, 
  maxPhotos = 10 
}: PhotoUploadProps) {
  const [selectedPhotos, setSelectedPhotos] = useState<File[]>([]);
  const [descriptions, setDescriptions] = useState<{[key: string]: string}>({});
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter(file => 
      file.type.startsWith('image/')
    );
    
    if (selectedPhotos.length + files.length > maxPhotos) {
      toast({
        title: "Too many photos",
        description: `Maximum ${maxPhotos} photos allowed`,
        variant: "destructive"
      });
      return;
    }
    
    setSelectedPhotos([...selectedPhotos, ...files]);
  };

  const removePhoto = (index: number) => {
    const newPhotos = selectedPhotos.filter((_, i) => i !== index);
    setSelectedPhotos(newPhotos);
    
    const newDescriptions = { ...descriptions };
    delete newDescriptions[selectedPhotos[index].name];
    setDescriptions(newDescriptions);
  };

  const updateDescription = (fileName: string, description: string) => {
    setDescriptions(prev => ({
      ...prev,
      [fileName]: description
    }));
  };

  const uploadPhoto = async (photo: File, description?: string) => {
    await setProjectContext(projectId);
    
    const fileExt = photo.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
    const fullPath = `${projectId}/${fileName}`;
    
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('project-photos')
      .upload(fullPath, photo);
      
    if (uploadError) {
      throw uploadError;
    }
    
    const metadata = {
      project_id: projectId,
      file_name: photo.name,
      file_path: uploadData.path,
      upload_date: new Date().toISOString().split('T')[0],
      description: description || null
    };
    
    const { data: metadataData, error: metadataError } = await supabase
      .from('photo_metadata')
      .insert(metadata)
      .select()
      .single();
      
    if (metadataError) {
      throw metadataError;
    }
    
    return {
      metadata: metadataData,
      publicUrl: supabase.storage.from('project-photos').getPublicUrl(uploadData.path).data.publicUrl
    };
  };

  const handleUpload = async () => {
    if (selectedPhotos.length === 0) return;
    
    setIsUploading(true);
    
    try {
      await Promise.all(
        selectedPhotos.map(photo => 
          uploadPhoto(photo, descriptions[photo.name])
        )
      );
      
      toast({
        title: "Upload successful",
        description: `${selectedPhotos.length} photo(s) uploaded successfully`
      });
      
      setSelectedPhotos([]);
      setDescriptions({});
      onUploadComplete?.();
      
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: "Failed to upload photos. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files).filter(file => 
      file.type.startsWith('image/')
    );
    
    if (selectedPhotos.length + files.length > maxPhotos) {
      toast({
        title: "Too many photos",
        description: `Maximum ${maxPhotos} photos allowed`,
        variant: "destructive"
      });
      return;
    }
    
    setSelectedPhotos([...selectedPhotos, ...files]);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  return (
    <div className="space-y-4">
      <Card 
        className="border-2 border-dashed border-muted-foreground/25 hover:border-muted-foreground/50 transition-colors cursor-pointer"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onClick={() => fileInputRef.current?.click()}
      >
        <CardContent className="flex flex-col items-center justify-center p-6 text-center">
          <Upload className="h-8 w-8 text-muted-foreground mb-2" />
          <p className="text-muted-foreground mb-1">
            Drop photos here or click to browse
          </p>
          <p className="text-sm text-muted-foreground">
            Images only • Maximum {maxPhotos} photos
          </p>
        </CardContent>
      </Card>
      
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*"
        onChange={handlePhotoSelect}
        className="hidden"
      />
      
      {selectedPhotos.length > 0 && (
        <div className="space-y-3">
          {selectedPhotos.map((photo, index) => (
            <Card key={index}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0">
                    <Image className="h-5 w-5 text-primary" />
                  </div>
                  
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-sm">{photo.name}</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removePhoto(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    
                    <p className="text-xs text-muted-foreground">
                      {(photo.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                    
                    <div className="space-y-1">
                      <Label htmlFor={`desc-${index}`} className="text-xs">
                        Description (optional)
                      </Label>
                      <Textarea
                        id={`desc-${index}`}
                        placeholder="Add a description for this photo..."
                        value={descriptions[photo.name] || ''}
                        onChange={(e) => updateDescription(photo.name, e.target.value)}
                        className="h-20"
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          
          <Button 
            onClick={handleUpload} 
            disabled={isUploading}
            className="w-full"
          >
            {isUploading ? "Uploading..." : `Upload ${selectedPhotos.length} photo(s)`}
          </Button>
        </div>
      )}
    </div>
  );
}