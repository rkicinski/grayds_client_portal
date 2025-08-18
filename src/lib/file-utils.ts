import { 
  FileText, 
  Image, 
  FileSpreadsheet, 
  FileType, 
  Archive, 
  Video, 
  Music, 
  FileCode,
  File as FileIcon
} from "lucide-react";

export interface FileTypeInfo {
  name: string;
  icon: any;
  category: string;
}

export function getFileTypeInfo(mimeType: string): FileTypeInfo {
  const type = mimeType.toLowerCase();
  
  // PDF Files
  if (type.includes('pdf')) {
    return { name: 'PDF', icon: FileText, category: 'document' };
  }
  
  // Microsoft Office Documents
  if (type.includes('msword') || type.includes('wordprocessingml')) {
    return { name: 'Word', icon: FileText, category: 'document' };
  }
  if (type.includes('excel') || type.includes('spreadsheetml')) {
    return { name: 'Excel', icon: FileSpreadsheet, category: 'spreadsheet' };
  }
  if (type.includes('powerpoint') || type.includes('presentationml')) {
    return { name: 'PowerPoint', icon: FileType, category: 'presentation' };
  }
  
  // Images
  if (type.startsWith('image/')) {
    const imageTypes: { [key: string]: string } = {
      'image/jpeg': 'JPEG',
      'image/jpg': 'JPG',
      'image/png': 'PNG',
      'image/gif': 'GIF',
      'image/svg': 'SVG',
      'image/webp': 'WebP'
    };
    const imageName = imageTypes[type] || 'Image';
    return { name: imageName, icon: Image, category: 'image' };
  }
  
  // Videos
  if (type.startsWith('video/')) {
    return { name: 'Video', icon: Video, category: 'video' };
  }
  
  // Audio
  if (type.startsWith('audio/')) {
    return { name: 'Audio', icon: Music, category: 'audio' };
  }
  
  // Archives
  if (type.includes('zip') || type.includes('rar') || type.includes('7z') || type.includes('tar')) {
    return { name: 'Archive', icon: Archive, category: 'archive' };
  }
  
  // Code files
  if (type.includes('text/') || type.includes('javascript') || type.includes('json') || type.includes('xml')) {
    return { name: 'Text', icon: FileCode, category: 'code' };
  }
  
  // Default
  return { name: 'File', icon: FileIcon, category: 'other' };
}

export type SortField = 'name' | 'type' | 'size' | 'date';
export type SortDirection = 'asc' | 'desc';

export function sortFiles<T extends { id: string; file_name: string; file_type: string; file_size: number; upload_date: string }>(
  files: T[], 
  field: SortField, 
  direction: SortDirection
): T[] {
  console.log(`Sorting ${files.length} files by ${field} (${direction})`);
  
  if (files.length === 0) return files;
  
  // Log sample data for debugging
  if (files.length > 0) {
    const sample = files[0];
    console.log('Sample file data:', {
      name: sample.file_name,
      type: sample.file_type,
      size: sample.file_size,
      date: sample.upload_date
    });
  }
  
  return [...files].sort((a, b) => {
    let comparison = 0;
    
    switch (field) {
      case 'name':
        comparison = a.file_name.localeCompare(b.file_name);
        break;
      case 'type':
        const typeA = getFileTypeInfo(a.file_type).name;
        const typeB = getFileTypeInfo(b.file_type).name;
        comparison = typeA.localeCompare(typeB);
        console.log(`Comparing types: ${typeA} vs ${typeB} = ${comparison}`);
        break;
      case 'size':
        comparison = a.file_size - b.file_size;
        console.log(`Comparing sizes: ${a.file_size} vs ${b.file_size} = ${comparison}`);
        break;
      case 'date':
        const dateA = new Date(a.upload_date).getTime();
        const dateB = new Date(b.upload_date).getTime();
        comparison = dateA - dateB;
        console.log(`Comparing dates: ${a.upload_date} vs ${b.upload_date} = ${comparison}`);
        break;
    }
    
    // Fallback to ID sorting if values are identical
    if (comparison === 0) {
      comparison = a.id.localeCompare(b.id);
      console.log(`Using ID fallback: ${a.id} vs ${b.id}`);
    }
    
    const result = direction === 'asc' ? comparison : -comparison;
    return result;
  });
}

export function filterFiles<T extends { file_name: string; description?: string }>(
  files: T[], 
  searchTerm: string
): T[] {
  if (!searchTerm.trim()) return files;
  
  const term = searchTerm.toLowerCase();
  return files.filter(file => 
    file.file_name.toLowerCase().includes(term) ||
    (file.description && file.description.toLowerCase().includes(term))
  );
}