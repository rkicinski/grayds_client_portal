import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, X, File, Image, Folder, Plus } from "lucide-react";
import { uploadFile, getProjectFolders } from "@/lib/supabase-helpers";
import { useToast } from "@/components/ui/use-toast";

interface FileUploadProps {
  projectId: string;
  folderPath?: string;
  onUploadComplete?: () => void;
  acceptedTypes?: string;
  maxFiles?: number;
}

export function FileUpload({ 
  projectId, 
  folderPath = '', 
  onUploadComplete, 
  acceptedTypes = "*/*,!image/*",
  maxFiles = 5 
}: FileUploadProps) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [descriptions, setDescriptions] = useState<{[key: string]: string}>({});
  const [isUploading, setIsUploading] = useState(false);
  const [folders, setFolders] = useState<any[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string>(folderPath);
  const [isLoadingFolders, setIsLoadingFolders] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Load project folders on mount
  useEffect(() => {
    const loadFolders = async () => {
      if (!projectId) return;
      
      setIsLoadingFolders(true);
      try {
        const projectFolders = await getProjectFolders(projectId);
        setFolders(projectFolders);
      } catch (error) {
        console.error('Error loading folders:', error);
        toast({
          title: "Failed to load folders",
          description: "Could not load project folders",
          variant: "destructive"
        });
      } finally {
        setIsLoadingFolders(false);
      }
    };

    loadFolders();
  }, [projectId, toast]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter(file => 
      !file.type.startsWith('image/')
    );
    
    if (selectedFiles.length + files.length > maxFiles) {
      toast({
        title: "Too many files",
        description: `Maximum ${maxFiles} files allowed`,
        variant: "destructive"
      });
      return;
    }
    
    setSelectedFiles([...selectedFiles, ...files]);
  };

  const removeFile = (index: number) => {
    const newFiles = selectedFiles.filter((_, i) => i !== index);
    setSelectedFiles(newFiles);
    
    // Clean up descriptions
    const newDescriptions = { ...descriptions };
    delete newDescriptions[selectedFiles[index].name];
    setDescriptions(newDescriptions);
  };

  const updateDescription = (fileName: string, description: string) => {
    setDescriptions(prev => ({
      ...prev,
      [fileName]: description
    }));
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return;
    
    setIsUploading(true);
    
    try {
      await Promise.all(
        selectedFiles.map(file => 
          uploadFile(file, projectId, selectedFolder, descriptions[file.name])
        )
      );
      
      toast({
        title: "Upload successful",
        description: `${selectedFiles.length} file(s) uploaded successfully`
      });
      
      setSelectedFiles([]);
      setDescriptions({});
      onUploadComplete?.();
      
    } catch (error) {
      console.error('Upload error:', error);
      toast({
        title: "Upload failed",
        description: "Failed to upload files. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files).filter(file => 
      !file.type.startsWith('image/')
    );
    
    if (selectedFiles.length + files.length > maxFiles) {
      toast({
        title: "Too many files",
        description: `Maximum ${maxFiles} files allowed`,
        variant: "destructive"
      });
      return;
    }
    
    setSelectedFiles([...selectedFiles, ...files]);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const isImage = (file: File) => file.type.startsWith('image/');

  return (
    <div className="space-y-4">
      {/* Folder Selection */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">Upload Destination</Label>
        <Select value={selectedFolder || "root"} onValueChange={(value) => setSelectedFolder(value === "root" ? "" : value)}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder={isLoadingFolders ? "Loading folders..." : "Select a folder"}>
              <div className="flex items-center gap-2">
                <Folder className="h-4 w-4" />
                {selectedFolder ? (
                  <span>{selectedFolder}</span>
                ) : (
                  <span className="text-muted-foreground">Root folder</span>
                )}
              </div>
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="root">
              <div className="flex items-center gap-2">
                <Folder className="h-4 w-4" />
                Root folder
              </div>
            </SelectItem>
            {folders.map((folder) => (
              <SelectItem key={folder.id} value={folder.folder_path}>
                <div className="flex items-center gap-2">
                  <Folder className="h-4 w-4" />
                  {folder.folder_name}
                  {folder.parent_folder && (
                    <span className="text-xs text-muted-foreground">
                      ({folder.parent_folder})
                    </span>
                  )}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {selectedFolder && (
          <p className="text-xs text-muted-foreground">
            Files will be uploaded to: {selectedFolder}
          </p>
        )}
      </div>

      <Card 
        className="border-2 border-dashed border-muted-foreground/25 hover:border-muted-foreground/50 transition-colors cursor-pointer"
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onClick={() => fileInputRef.current?.click()}
      >
        <CardContent className="flex flex-col items-center justify-center p-6 text-center">
          <Upload className="h-8 w-8 text-muted-foreground mb-2" />
          <p className="text-muted-foreground mb-1">
            Drop files here or click to browse
          </p>
          <p className="text-sm text-muted-foreground">
            Documents and files only • Maximum {maxFiles} files
          </p>
        </CardContent>
      </Card>
      
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={acceptedTypes}
        onChange={handleFileSelect}
        className="hidden"
      />
      
      {selectedFiles.length > 0 && (
        <div className="space-y-3">
          {selectedFiles.map((file, index) => (
            <Card key={index}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0">
                    {isImage(file) ? (
                      <Image className="h-5 w-5 text-primary" />
                    ) : (
                      <File className="h-5 w-5 text-muted-foreground" />
                    )}
                  </div>
                  
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-sm">{file.name}</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    
                    <p className="text-xs text-muted-foreground">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                    
                    <div className="space-y-1">
                      <Label htmlFor={`desc-${index}`} className="text-xs">
                        Description (optional)
                      </Label>
                      <Textarea
                        id={`desc-${index}`}
                        placeholder="Add a description..."
                        value={descriptions[file.name] || ''}
                        onChange={(e) => updateDescription(file.name, e.target.value)}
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
            {isUploading ? "Uploading..." : `Upload ${selectedFiles.length} file(s)`}
          </Button>
        </div>
      )}
    </div>
  );
}