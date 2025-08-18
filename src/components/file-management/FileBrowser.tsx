import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  File, 
  Folder, 
  Download, 
  Trash2, 
  Plus, 
  FolderPlus,
  Calendar,
  HardDrive,
  Upload,
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown
} from "lucide-react";
import { getProjectFiles, getProjectFolders, createFolder, deleteFile } from "@/lib/supabase-helpers";
import { useToast } from "@/components/ui/use-toast";
import { format } from "date-fns";
import { FileUpload } from "./FileUpload";
import { getFileTypeInfo, sortFiles, filterFiles, SortField, SortDirection } from "@/lib/file-utils";

interface FileItem {
  id: string;
  file_name: string;
  file_path: string;
  folder_path: string;
  upload_date: string;
  file_type: string;
  file_size: number;
  description?: string;
  publicUrl: string;
}

interface FolderItem {
  id: string;
  folder_name: string;
  folder_path: string;
  parent_folder: string;
}

interface FileBrowserProps {
  projectId: string;
  refreshTrigger?: number;
}

export function FileBrowser({ projectId, refreshTrigger }: FileBrowserProps) {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [currentFolder, setCurrentFolder] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [showUpload, setShowUpload] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const { toast } = useToast();

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [filesData, foldersData] = await Promise.all([
        getProjectFiles(projectId),
        getProjectFolders(projectId)
      ]);
      setFiles(filesData);
      setFolders(foldersData);
    } catch (error) {
      console.error('Error loading files:', error);
      toast({
        title: "Error loading files",
        description: "Failed to load project files",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [projectId, refreshTrigger]);

  // Filter files by current folder and search term
  const currentFolderFiles = files.filter(file => file.folder_path === currentFolder);
  const filteredFiles = filterFiles(currentFolderFiles, searchTerm);
  
  // Filter folders by current folder and search term  
  const currentFolderFolders = folders.filter(folder => folder.parent_folder === currentFolder);
  const filteredFolders = currentFolderFolders.filter(folder => 
    !searchTerm.trim() || folder.folder_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const sortedFiles = sortFiles(filteredFiles, sortField, sortDirection);

  const handleSort = (field: SortField) => {
    const newDirection = sortField === field ? (sortDirection === 'asc' ? 'desc' : 'asc') : 'asc';
    setSortField(field);
    setSortDirection(newDirection);
    
    toast({
      title: "Files sorted",
      description: `Sorted by ${field} (${newDirection === 'asc' ? 'ascending' : 'descending'})`
    });
  };

  const handleSortFromDropdown = (value: string) => {
    const [field, direction] = value.split('-') as [SortField, SortDirection];
    setSortField(field);
    setSortDirection(direction);
    
    toast({
      title: "Files sorted",
      description: `Sorted by ${field} (${direction === 'asc' ? 'ascending' : 'descending'})`
    });
  };

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown className="h-3 w-3" />;
    return sortDirection === 'asc' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />;
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;

    try {
      await createFolder(projectId, newFolderName.trim(), currentFolder);
      setNewFolderName('');
      setShowCreateFolder(false);
      await loadData();
      
      toast({
        title: "Folder created",
        description: "New folder has been created successfully"
      });
    } catch (error) {
      console.error('Error creating folder:', error);
      toast({
        title: "Error creating folder",
        description: "Failed to create folder",
        variant: "destructive"
      });
    }
  };

  const handleDeleteFile = async (file: FileItem) => {
    if (!confirm('Are you sure you want to delete this file?')) return;

    try {
      await deleteFile(projectId, file.id, file.file_path, false);
      setFiles(files.filter(f => f.id !== file.id));
      
      toast({
        title: "File deleted",
        description: "File has been successfully deleted"
      });
    } catch (error) {
      console.error('Error deleting file:', error);
      toast({
        title: "Delete failed",
        description: "Failed to delete file",
        variant: "destructive"
      });
    }
  };

  const handleDownload = (file: FileItem) => {
    const link = document.createElement('a');
    link.href = file.publicUrl;
    link.download = file.file_name;
    link.click();
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const breadcrumbs = currentFolder ? currentFolder.split('/') : [];

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>File Browser</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-muted-foreground">Loading files...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HardDrive className="h-5 w-5" />
            File Browser
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary">{sortedFiles.length} files</Badge>
            
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setShowUpload(!showUpload)}
            >
              <Upload className="h-4 w-4 mr-1" />
              Upload Files
            </Button>
            
            <Dialog open={showCreateFolder} onOpenChange={setShowCreateFolder}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <FolderPlus className="h-4 w-4 mr-1" />
                  New Folder
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Folder</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="folderName">Folder Name</Label>
                    <Input
                      id="folderName"
                      value={newFolderName}
                      onChange={(e) => setNewFolderName(e.target.value)}
                      placeholder="Enter folder name"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setShowCreateFolder(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleCreateFolder}>
                      Create Folder
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardTitle>
        
        {/* Search and Sort Controls */}
        <div className="flex items-center gap-4 mt-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search files and folders..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={`${sortField}-${sortDirection}`} onValueChange={handleSortFromDropdown}>
            <SelectTrigger className="w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name-asc">Name (A-Z)</SelectItem>
              <SelectItem value="name-desc">Name (Z-A)</SelectItem>
              <SelectItem value="type-asc">Type (A-Z)</SelectItem>
              <SelectItem value="type-desc">Type (Z-A)</SelectItem>
              <SelectItem value="size-asc">Size (Small-Large)</SelectItem>
              <SelectItem value="size-desc">Size (Large-Small)</SelectItem>
              <SelectItem value="date-asc">Date (Old-New)</SelectItem>
              <SelectItem value="date-desc">Date (New-Old)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {showUpload && (
          <div className="mb-6">
            <FileUpload 
              projectId={projectId} 
              folderPath={currentFolder}
              onUploadComplete={() => {
                loadData();
                setShowUpload(false);
              }}
            />
          </div>
        )}
        
        {/* Breadcrumb navigation */}
        <div className="flex items-center gap-2 mb-4 text-sm">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCurrentFolder('')}
            className="p-1 h-auto"
          >
            Root
          </Button>
          {breadcrumbs.map((folder, index) => (
            <div key={index} className="flex items-center gap-2">
              <span className="text-muted-foreground">/</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setCurrentFolder(breadcrumbs.slice(0, index + 1).join('/'))}
                className="p-1 h-auto"
              >
                {folder}
              </Button>
            </div>
          ))}
        </div>

        {(filteredFolders.length === 0 && sortedFiles.length === 0) ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">
              {searchTerm ? "No files or folders match your search" : "No files or folders in this location"}
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead 
                  className="cursor-pointer hover:bg-muted/50 select-none"
                  onClick={() => handleSort('name')}
                >
                  <div className="flex items-center gap-2">
                    Name
                    {getSortIcon('name')}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-muted/50 select-none"
                  onClick={() => handleSort('type')}
                >
                  <div className="flex items-center gap-2">
                    Type
                    {getSortIcon('type')}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-muted/50 select-none"
                  onClick={() => handleSort('size')}
                >
                  <div className="flex items-center gap-2">
                    Size
                    {getSortIcon('size')}
                  </div>
                </TableHead>
                <TableHead 
                  className="cursor-pointer hover:bg-muted/50 select-none"
                  onClick={() => handleSort('date')}
                >
                  <div className="flex items-center gap-2">
                    Modified
                    {getSortIcon('date')}
                  </div>
                </TableHead>
                <TableHead className="w-[120px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {/* Folders */}
              {filteredFolders.map((folder) => (
                <TableRow 
                  key={folder.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => setCurrentFolder(folder.folder_path)}
                >
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Folder className="h-4 w-4 text-primary" />
                      <span className="font-medium">{folder.folder_name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="text-xs">Folder</Badge>
                  </TableCell>
                  <TableCell>—</TableCell>
                  <TableCell>—</TableCell>
                  <TableCell>—</TableCell>
                </TableRow>
              ))}
              
              {/* Files */}
              {sortedFiles.map((file) => {
                const fileTypeInfo = getFileTypeInfo(file.file_type);
                const IconComponent = fileTypeInfo.icon;
                
                return (
                  <TableRow key={file.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <IconComponent className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="font-medium">{file.file_name}</p>
                          {file.description && (
                            <p className="text-xs text-muted-foreground">{file.description}</p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-xs">
                        {fileTypeInfo.name}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatFileSize(file.file_size)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1 text-sm">
                        <Calendar className="h-3 w-3" />
                        {format(new Date(file.upload_date), "MMM d, yyyy 'at' h:mm a")}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDownload(file)}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteFile(file)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}