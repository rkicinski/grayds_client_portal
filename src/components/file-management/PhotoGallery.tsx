import { EnhancedPhotoGallery } from "./EnhancedPhotoGallery";

interface PhotoGalleryProps {
  projectId: string;
  refreshTrigger?: number;
}

export function PhotoGallery({ projectId, refreshTrigger }: PhotoGalleryProps) {
  return <EnhancedPhotoGallery projectId={projectId} refreshTrigger={refreshTrigger} />;
}