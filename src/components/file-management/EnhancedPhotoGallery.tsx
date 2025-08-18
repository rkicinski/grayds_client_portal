import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { 
  ZoomIn, Download, Trash2, Calendar as CalendarIcon, Plus, 
  Check, X, Clock, ChevronDown, ChevronRight, Filter
} from "lucide-react";
import { getProjectPhotos, deleteFile, updatePhotoStatus } from "@/lib/supabase-helpers";
import { useToast } from "@/hooks/use-toast";
import { format, isWithinInterval, startOfDay, endOfDay } from "date-fns";
import { PhotoUpload } from "./PhotoUpload";
import { cn } from "@/lib/utils";

interface Photo {
  id: string;
  file_name: string;
  file_path: string;
  folder_path: string;
  upload_date: string;
  description?: string;
  status?: string;
  status_updated_at?: string;
  status_notes?: string;
  publicUrl: string;
  source_report_id?: string;
  report_date?: string;
  photo_type?: 'manual' | 'report_transfer';
}

interface PhotoGalleryProps {
  projectId: string;
  refreshTrigger?: number;
}

interface DateGroup {
  date: string;
  photos: Photo[];
  expanded: boolean;
}

export function EnhancedPhotoGallery({ projectId, refreshTrigger }: PhotoGalleryProps) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [selectedPhoto, setSelectedPhoto] = useState<Photo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [dateRange, setDateRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined
  });
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [statusNotes, setStatusNotes] = useState("");
  const { toast } = useToast();

  const loadPhotos = async () => {
    try {
      setIsLoading(true);
      const data = await getProjectPhotos(projectId);
      setPhotos(data as Photo[]);
      
      // Expand all groups by default
      const dates = [...new Set(data.map(photo => format(new Date(photo.upload_date), "yyyy-MM-dd")))];
      setExpandedGroups(new Set(dates));
    } catch (error) {
      console.error('Error loading photos:', error);
      toast({
        title: "Error loading photos",
        description: "Failed to load project photos",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPhotos();
  }, [projectId, refreshTrigger]);

  // Filter and group photos
  const { filteredPhotos, photoGroups, statusCounts } = useMemo(() => {
    let filtered = photos;

    // Filter by status
    if (statusFilter !== "all") {
      filtered = filtered.filter(photo => (photo.status || 'pending') === statusFilter);
    }

    // Filter by type
    if (typeFilter !== "all") {
      filtered = filtered.filter(photo => (photo.photo_type || 'manual') === typeFilter);
    }

    // Filter by date range
    if (dateRange.from || dateRange.to) {
      filtered = filtered.filter(photo => {
        const photoDate = new Date(photo.upload_date);
        if (dateRange.from && dateRange.to) {
          return isWithinInterval(photoDate, {
            start: startOfDay(dateRange.from),
            end: endOfDay(dateRange.to)
          });
        } else if (dateRange.from) {
          return photoDate >= startOfDay(dateRange.from);
        } else if (dateRange.to) {
          return photoDate <= endOfDay(dateRange.to);
        }
        return true;
      });
    }

    // Group by date
    const groups = filtered.reduce((acc, photo) => {
      const dateKey = format(new Date(photo.upload_date), "yyyy-MM-dd");
      if (!acc[dateKey]) {
        acc[dateKey] = [];
      }
      acc[dateKey].push(photo);
      return acc;
    }, {} as Record<string, Photo[]>);

    const photoGroups: DateGroup[] = Object.entries(groups)
      .map(([date, photos]) => ({
        date,
        photos: photos.sort((a, b) => new Date(b.upload_date).getTime() - new Date(a.upload_date).getTime()),
        expanded: expandedGroups.has(date)
      }))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Calculate status counts
    const statusCounts = photos.reduce((acc, photo) => {
      const status = photo.status || 'pending';
      acc[status] = (acc[status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return { filteredPhotos: filtered, photoGroups, statusCounts };
  }, [photos, statusFilter, typeFilter, dateRange, expandedGroups]);

  const handleDelete = async (photo: Photo) => {
    if (!confirm('Are you sure you want to delete this photo?')) return;
    
    try {
      await deleteFile(projectId, photo.id, photo.file_path, true);
      setPhotos(photos.filter(p => p.id !== photo.id));
      setSelectedPhoto(null);
      
      toast({
        title: "Photo deleted",
        description: "Photo has been successfully deleted"
      });
    } catch (error) {
      console.error('Error deleting photo:', error);
      toast({
        title: "Delete failed",
        description: "Failed to delete photo",
        variant: "destructive"
      });
    }
  };

  const handleStatusChange = async (photo: Photo, newStatus: 'pending' | 'approved' | 'issue') => {
    try {
      await updatePhotoStatus(photo.id, newStatus, statusNotes);
      
      // Update local state
      setPhotos(photos.map(p => 
        p.id === photo.id 
          ? { ...p, status: newStatus, status_notes: statusNotes, status_updated_at: new Date().toISOString() }
          : p
      ));

      if (selectedPhoto?.id === photo.id) {
        setSelectedPhoto({ 
          ...selectedPhoto, 
          status: newStatus, 
          status_notes: statusNotes,
          status_updated_at: new Date().toISOString()
        });
      }

      setStatusNotes("");
      
      toast({
        title: "Status updated",
        description: `Photo marked as ${newStatus}`
      });
    } catch (error) {
      console.error('Error updating photo status:', error);
      toast({
        title: "Status update failed",
        description: "Failed to update photo status",
        variant: "destructive"
      });
    }
  };

  const handleDownload = (photo: Photo) => {
    const link = document.createElement('a');
    link.href = photo.publicUrl;
    link.download = photo.file_name;
    link.click();
  };

  const toggleGroup = (date: string) => {
    const newExpanded = new Set(expandedGroups);
    if (newExpanded.has(date)) {
      newExpanded.delete(date);
    } else {
      newExpanded.add(date);
    }
    setExpandedGroups(newExpanded);
  };

  const getStatusBadge = (status?: string) => {
    const actualStatus = status || 'pending';
    switch (actualStatus) {
      case 'approved':
        return <Badge variant="default" className="bg-green-500"><Check className="h-3 w-3 mr-1" />Approved</Badge>;
      case 'issue':
        return <Badge variant="destructive"><X className="h-3 w-3 mr-1" />Issue</Badge>;
      default:
        return <Badge variant="secondary"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Photo Gallery</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <p className="text-muted-foreground">Loading photos...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <span>Photo Gallery</span>
              <div className="flex items-center gap-2">
                <Badge variant="outline">{filteredPhotos.length} photos</Badge>
                {statusCounts.approved && <Badge className="bg-green-500">{statusCounts.approved} approved</Badge>}
                {statusCounts.issue && <Badge variant="destructive">{statusCounts.issue} issues</Badge>}
                {statusCounts.pending && <Badge variant="secondary">{statusCounts.pending} pending</Badge>}
              </div>
            </div>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setShowUpload(!showUpload)}
            >
              <Plus className="h-4 w-4 mr-1" />
              Add Photos
            </Button>
          </CardTitle>
          
          {/* Filters */}
            <div className="flex items-center gap-4 mt-4">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4" />
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="issue">Issues</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex items-center gap-2">
              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="manual">Manual Upload</SelectItem>
                  <SelectItem value="report_transfer">From Reports</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm">
                  <CalendarIcon className="h-4 w-4 mr-2" />
                  {dateRange.from ? (
                    dateRange.to ? (
                      `${format(dateRange.from, "MMM d")} - ${format(dateRange.to, "MMM d")}`
                    ) : (
                      format(dateRange.from, "MMM d, yyyy")
                    )
                  ) : (
                    "Pick date range"
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="range"
                  selected={dateRange}
                  onSelect={(range) => setDateRange({ from: range?.from, to: range?.to })}
                  className="pointer-events-auto"
                />
                <div className="p-3 border-t">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => setDateRange({ from: undefined, to: undefined })}
                    className="w-full"
                  >
                    Clear
                  </Button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </CardHeader>
        <CardContent>
          {showUpload && (
            <div className="mb-6">
              <PhotoUpload 
                projectId={projectId} 
                onUploadComplete={() => {
                  loadPhotos();
                  setShowUpload(false);
                }}
              />
            </div>
          )}
          
          {photoGroups.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">No photos found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {photoGroups.map((group) => (
                <Collapsible key={group.date} open={group.expanded}>
                  <CollapsibleTrigger 
                    onClick={() => toggleGroup(group.date)}
                    className="flex items-center gap-2 w-full text-left p-2 hover:bg-muted rounded-lg"
                  >
                    {group.expanded ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                    <span className="font-medium">
                      {format(new Date(group.date), "EEEE, MMMM d, yyyy")}
                    </span>
                    <Badge variant="outline">{group.photos.length} photos</Badge>
                  </CollapsibleTrigger>
                  
                  <CollapsibleContent>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-2 ml-6">
                      {group.photos.map((photo) => (
                        <div key={photo.id} className="group relative">
                          <div 
                            className="aspect-square bg-muted rounded-lg overflow-hidden cursor-pointer relative"
                            onClick={() => setSelectedPhoto(photo)}
                          >
                            <img
                              src={photo.publicUrl}
                              alt={photo.description || photo.file_name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <ZoomIn className="h-6 w-6 text-white" />
                            </div>
                            <div className="absolute top-2 right-2 flex gap-1">
                              {photo.photo_type === 'report_transfer' && (
                                <Badge variant="outline" className="text-xs bg-purple-50">
                                  Report
                                </Badge>
                              )}
                              {getStatusBadge(photo.status)}
                            </div>
                          </div>
                          
                           <div className="mt-2">
                             <p className="text-sm font-medium truncate">
                               {photo.description || photo.file_name}
                             </p>
                             <div className="flex items-center gap-1 text-xs text-muted-foreground">
                               <CalendarIcon className="h-3 w-3" />
                               {format(new Date(photo.upload_date), "h:mm a")}
                             </div>
                             {photo.source_report_id && (
                               <p className="text-xs text-purple-600 mt-1">
                                 From report: {photo.source_report_id}
                               </p>
                             )}
                           </div>
                        </div>
                      ))}
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!selectedPhoto} onOpenChange={() => setSelectedPhoto(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>{selectedPhoto?.description || selectedPhoto?.file_name}</span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => selectedPhoto && handleDownload(selectedPhoto)}
                >
                  <Download className="h-4 w-4" />
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => selectedPhoto && handleDelete(selectedPhoto)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </DialogTitle>
          </DialogHeader>
          
          {selectedPhoto && (
            <div className="space-y-4">
              <div className="flex justify-center">
                <img
                  src={selectedPhoto.publicUrl}
                  alt={selectedPhoto.description || selectedPhoto.file_name}
                  className="max-h-[60vh] max-w-full object-contain rounded-lg"
                />
              </div>
              
              <Separator />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium mb-2">Current Status</p>
                    {getStatusBadge(selectedPhoto.status)}
                  </div>
                  
                   {selectedPhoto.description && (
                     <div>
                       <p className="text-sm font-medium">Description</p>
                       <p className="text-sm text-muted-foreground">{selectedPhoto.description}</p>
                     </div>
                   )}

                   {selectedPhoto.source_report_id && (
                     <div>
                       <p className="text-sm font-medium">Source</p>
                       <div className="flex items-center gap-2">
                         <Badge variant="outline" className="bg-purple-50">Report Transfer</Badge>
                         <span className="text-sm text-muted-foreground">From report: {selectedPhoto.source_report_id}</span>
                       </div>
                     </div>
                   )}
                  
                  <div className="text-sm text-muted-foreground">
                    <p>Uploaded: {format(new Date(selectedPhoto.upload_date), "PPP 'at' p")}</p>
                    {selectedPhoto.status_updated_at && (
                      <p>Status updated: {format(new Date(selectedPhoto.status_updated_at), "PPP 'at' p")}</p>
                    )}
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <p className="text-sm font-medium mb-2">Update Status</p>
                    <div className="flex gap-2 mb-3">
                      <Button
                        size="sm"
                        variant={selectedPhoto.status === 'approved' ? 'default' : 'outline'}
                        onClick={() => handleStatusChange(selectedPhoto, 'approved')}
                        className={selectedPhoto.status === 'approved' ? 'bg-green-500' : ''}
                      >
                        <Check className="h-4 w-4 mr-1" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant={selectedPhoto.status === 'issue' ? 'destructive' : 'outline'}
                        onClick={() => handleStatusChange(selectedPhoto, 'issue')}
                      >
                        <X className="h-4 w-4 mr-1" />
                        Mark Issue
                      </Button>
                      <Button
                        size="sm"
                        variant={selectedPhoto.status === 'pending' ? 'secondary' : 'outline'}
                        onClick={() => handleStatusChange(selectedPhoto, 'pending')}
                      >
                        <Clock className="h-4 w-4 mr-1" />
                        Pending
                      </Button>
                    </div>
                    
                    <Textarea
                      placeholder="Add notes about this photo..."
                      value={statusNotes}
                      onChange={(e) => setStatusNotes(e.target.value)}
                      className="min-h-20"
                    />
                    
                    {selectedPhoto.status_notes && (
                      <div className="mt-2 p-2 bg-muted rounded text-sm">
                        <p className="font-medium">Previous notes:</p>
                        <p>{selectedPhoto.status_notes}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}