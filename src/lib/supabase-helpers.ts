/**
 * Supabase helper functions for project context and file management
 */

import { supabase } from "@/integrations/supabase/client";

/**
 * Sets the current project context in Supabase session
 * This enables RLS policies to filter data by project
 */
export async function setProjectContext(projectId: string) {
  // Use the new project context function
  const { error } = await supabase.rpc('set_project_context', {
    project_id: projectId
  });
  
  if (error) {
    console.error('Error setting project context:', error);
    // Continue without throwing since we're using permissive policies now
  }
  
  console.log('Project context set to:', projectId);
}

/**
 * Uploads a file to Supabase storage and saves metadata
 */
export async function uploadFile(
  file: File,
  projectId: string,
  folderPath: string = '',
  description?: string
) {
  // Set project context first
  await setProjectContext(projectId);
  
  const fileExt = file.name.split('.').pop();
  const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
  // Include project ID in the path to organize files by project
  const fullPath = folderPath ? `${projectId}/${folderPath}/${fileName}` : `${projectId}/${fileName}`;
  
  // Only upload non-image files to project-files bucket
  const { data: uploadData, error: uploadError } = await supabase.storage
    .from('project-files')
    .upload(fullPath, file);
    
  if (uploadError) {
    throw uploadError;
  }
  
  // Save metadata to file_metadata table
  const metadata = {
    project_id: projectId,
    file_name: file.name,
    file_path: uploadData.path,
    folder_path: folderPath,
    upload_date: new Date().toISOString().split('T')[0],
    description: description || null,
    file_type: file.type,
    file_size: file.size
  };
  
  const { data: metadataData, error: metadataError } = await supabase
    .from('file_metadata')
    .insert(metadata)
    .select()
    .single();
    
  if (metadataError) {
    throw metadataError;
  }
  
  return {
    metadata: metadataData,
    publicUrl: supabase.storage.from('project-files').getPublicUrl(uploadData.path).data.publicUrl
  };
}

/**
 * Gets photos for a project
 */
export async function getProjectPhotos(projectId: string) {
  await setProjectContext(projectId);
  
  const { data, error } = await supabase
    .from('photo_metadata')
    .select('*')
    .order('upload_date', { ascending: false });
    
  if (error) {
    throw error;
  }
  
  return data.map(photo => ({
    ...photo,
    folder_path: '', // Add default folder_path for compatibility
    publicUrl: supabase.storage.from('project-photos').getPublicUrl(photo.file_path).data.publicUrl
  })).filter(photo => photo.project_id === projectId);
}

export async function updatePhotoStatus(photoId: string, status: 'pending' | 'approved' | 'issue', notes?: string) {
  const { data, error } = await supabase
    .from('photo_metadata')
    .update({ 
      status, 
      status_updated_at: new Date().toISOString(),
      status_notes: notes 
    })
    .eq('id', photoId)
    .select();

  if (error) {
    console.error('Error updating photo status:', error);
    throw error;
  }

  return data[0];
}

/**
 * Gets files for a project
 */
export async function getProjectFiles(projectId: string) {
  await setProjectContext(projectId);
  
  const { data, error } = await supabase
    .from('file_metadata')
    .select('*')
    .order('upload_date', { ascending: false });
    
  if (error) {
    throw error;
  }
  
  return data.map(file => ({
    ...file,
    publicUrl: supabase.storage.from('project-files').getPublicUrl(file.file_path).data.publicUrl
  })).filter(file => file.project_id === projectId);
}

/**
 * Creates a new folder
 */
export async function createFolder(projectId: string, folderName: string, parentFolder: string = '') {
  await setProjectContext(projectId);
  
  const folderPath = parentFolder ? `${parentFolder}/${folderName}` : folderName;
  
  const { data, error } = await supabase
    .from('project_folders')
    .insert({
      project_id: projectId,
      folder_name: folderName,
      folder_path: folderPath,
      parent_folder: parentFolder
    })
    .select()
    .single();
    
  if (error) {
    throw error;
  }
  
  return data;
}

/**
 * Gets folders for a project
 */
export async function getProjectFolders(projectId: string) {
  await setProjectContext(projectId);
  
  const { data, error } = await supabase
    .from('project_folders')
    .select('*')
    .order('folder_name');
    
  if (error) {
    throw error;
  }
  
  return data.filter(folder => folder.project_id === projectId);
}

/**
 * Deletes a file and its metadata
 */
export async function deleteFile(projectId: string, fileId: string, filePath: string, isPhoto: boolean = false) {
  await setProjectContext(projectId);
  
  const bucket = isPhoto ? 'project-photos' : 'project-files';
  const table = isPhoto ? 'photo_metadata' : 'file_metadata';
  
  // Delete from storage
  const { error: storageError } = await supabase.storage
    .from(bucket)
    .remove([filePath]);
    
  if (storageError) {
    throw storageError;
  }
  
  // Delete metadata
  const { error: metadataError } = await supabase
    .from(table)
    .delete()
    .eq('id', fileId);
    
  if (metadataError) {
    throw metadataError;
  }
}