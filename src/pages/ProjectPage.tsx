import { useEffect, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { fetchProjectById, fetchReportsByProject } from "@/lib/airtable";
import { ProjectData, ReportData } from "@/types/report";
import { ProjectLayout } from "@/components/ProjectLayout";
import { useToast } from "@/components/ui/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format, parseISO } from "date-fns";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ChevronRight, Calendar, Image, Files } from "lucide-react";
import { PasswordModal } from "@/components/PasswordModal";
import { PhotoGallery } from "@/components/file-management/PhotoGallery";
import { FileBrowser } from "@/components/file-management/FileBrowser";
import { FileUpload } from "@/components/file-management/FileUpload";
import { 
  hasValidProjectSession, 
  saveProjectSession, 
  saveReportSession,
  listAllSessionCookies 
} from "@/lib/auth";

export default function ProjectPage() {
  const [project, setProject] = useState<ProjectData | null>(null);
  const [reports, setReports] = useState<ReportData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isFirstLoad, setIsFirstLoad] = useState(true);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [projectIdInput, setProjectIdInput] = useState("");
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();

  // Get projectId from URL query parameters
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const urlProjectId = params.get("projectId");
    
    if (urlProjectId) {
      setProjectId(urlProjectId);
      setIsLoading(true);
    } else {
      // No project ID, so we're on the home page
      setIsLoading(false);
    }
  }, [location.search]);

  // First, check if user is authenticated before trying to load the project
  useEffect(() => {
    if (!projectId) return;
    
    // Debug: List all cookies to troubleshoot session issues
    listAllSessionCookies();
    
    // Check if we have a valid session for this project
    const hasSession = hasValidProjectSession(projectId);
    console.log(`Authentication check for project ${projectId}: ${hasSession}`);
    
    if (hasSession) {
      // User is already authenticated, no need to show password modal
      setIsAuthenticated(true);
      setShowPasswordModal(false);
    } else {
      // Need to authenticate
      setShowPasswordModal(true);
      // Only fetch the project if this is the first load and we need to authenticate
      if (isFirstLoad) {
        fetchProjectForAuth();
      }
    }
    
    setIsFirstLoad(false);
  }, [projectId]);

  // Separate function to fetch project data just for authentication
  const fetchProjectForAuth = async () => {
    if (!projectId) return;
    
    try {
      console.log("Fetching project for authentication:", projectId);
      const projectData = await fetchProjectById(projectId);
      
      if (projectData) {
        console.log("Project data loaded for auth:", projectData.id);
        console.log("Project password field:", projectData.fields["Portal Password"]);
        setProject(projectData);
      } else {
        console.error("Project not found for ID:", projectId);
        setError("Project not found. Please check the project ID.");
        setIsLoading(false);
      }
    } catch (err) {
      console.error("Error fetching project for auth:", err);
      setError("Failed to load project data. Please try again later.");
    }
  };

  // Load full project data once authenticated
  useEffect(() => {
    const fetchProject = async () => {
      if (!projectId) {
        // No project ID, don't try to fetch
        return;
      }

      if (!isAuthenticated) {
        // Don't fetch full project data until authenticated
        return;
      }

      setIsLoading(true);
      setError(null);
      
      try {
        // Fetch project from Airtable
        const projectData = await fetchProjectById(projectId);
        
        if (!projectData) {
          setError("Project not found. Please check the project ID.");
          setIsLoading(false);
          return;
        }

        setProject(projectData);
        
        // Fetch reports associated with this project
        const projectReports = await fetchReportsByProject(projectId);
        
        // Sort reports by date (newest first)
        const sortedReports = projectReports.sort((a, b) => {
          const dateA = a.fields.Date ? new Date(a.fields.Date).getTime() : 0;
          const dateB = b.fields.Date ? new Date(b.fields.Date).getTime() : 0;
          return dateB - dateA;
        });
        
        setReports(sortedReports);
        
        // IMPORTANT NEW CODE: Pre-authorize sessions for all reports in this project
        // This ensures the user doesn't get asked for a password when clicking a report
        if (projectReports.length > 0) {
          console.log(`Pre-authorizing sessions for ${projectReports.length} reports`);
          projectReports.forEach(report => {
            if (report.id) {
              saveReportSession(report.id);
              console.log(`Created report session for ${report.id}`);
            }
          });
        }
        
        toast({
          title: "Project loaded successfully",
          description: "The project and report data have been loaded from Airtable."
        });
      } catch (err) {
        console.error("Error fetching project:", err);
        setError("Failed to load project data. Please try again later.");
        toast({
          title: "Error loading project",
          description: "There was a problem loading the project data.",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchProject();
  }, [projectId, toast, isAuthenticated]);

  const handlePasswordSubmit = (isValid: boolean) => {
    if (isValid && projectId) {
      console.log("Password validated successfully");
      
      // Save project session
      saveProjectSession(projectId);
      
      // After successful authentication, double-check our sessions are stored correctly
      setTimeout(() => {
        listAllSessionCookies();
      }, 500);
      
      setIsAuthenticated(true);
      setShowPasswordModal(false);
      
      toast({
        title: "Access Granted",
        description: "You have successfully accessed the project."
      });
    } else {
      console.log("Password validation failed");
    }
  };

  const handleProjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!projectIdInput.trim()) {
      toast({
        title: "Project ID required",
        description: "Please enter a valid Airtable record ID",
        variant: "destructive"
      });
      return;
    }
    
    // Navigate to the project with the projectId as a query parameter
    navigate(`/?projectId=${projectIdInput.trim()}`);
  };

  // Show password modal with loading state
  if (showPasswordModal) {
    console.log("Showing password modal with project:", project?.id);
    return (
      <ProjectLayout>
        {project ? (
          <PasswordModal
            isOpen={showPasswordModal}
            correctPassword={project.fields["Portal Password"]}
            onPasswordSubmit={handlePasswordSubmit}
            title="Project Access Required"
            description="Please enter the password to view this project."
          />
        ) : (
          <div className="flex items-center justify-center min-h-[70vh]">
            <div className="text-center">
              <div className="text-3xl font-bold text-gray-400 animate-pulse mb-4">
                Loading Project...
              </div>
              <p className="text-gray-500">Please wait while we fetch the project data.</p>
            </div>
          </div>
        )}
      </ProjectLayout>
    );
  }

  // Show project ID input form if no project ID is provided
  if (!projectId) {
    return (
      <ProjectLayout>
        <div className="min-h-[70vh] flex flex-col items-center justify-center p-4">
          <div className="max-w-md w-full space-y-8">
            <div className="text-center">
              <h1 className="text-4xl font-bold text-gray-900 mb-2">GrayDS Project Portal</h1>
              <p className="text-gray-600">
                View construction project details and daily reports by entering an Airtable project ID
              </p>
            </div>
            
            <Card>
              <CardHeader>
                <CardTitle>View Project</CardTitle>
                <CardDescription>
                  Enter an Airtable project ID to view the corresponding project and its reports.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleProjectSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="projectId">Project Record ID</Label>
                    <Input
                      id="projectId"
                      type="text"
                      placeholder="e.g., recXYZ123"
                      value={projectIdInput}
                      onChange={(e) => setProjectIdInput(e.target.value)}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full">
                    View Project
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </ProjectLayout>
    );
  }

  // Normal loading state
  if (isLoading) {
    return (
      <ProjectLayout>
        <div className="flex items-center justify-center min-h-[70vh]">
          <div className="text-center">
            <div className="text-3xl font-bold text-gray-400 animate-pulse mb-4">
              Loading Project...
            </div>
            <p className="text-gray-500">Please wait while we fetch the project data.</p>
          </div>
        </div>
      </ProjectLayout>
    );
  }

  if (error) {
    return (
      <ProjectLayout>
        <div className="flex items-center justify-center min-h-[70vh]">
          <div className="text-center">
            <div className="text-3xl font-bold text-destructive mb-4">Error Loading Project</div>
            <p className="text-gray-600 mb-6">{error}</p>
            <Button 
              onClick={() => window.location.reload()}
              variant="default"
            >
              Try Again
            </Button>
          </div>
        </div>
      </ProjectLayout>
    );
  }

  if (!project) {
    return (
      <ProjectLayout>
        <div className="flex items-center justify-center min-h-[70vh]">
          <div className="text-center">
            <div className="text-3xl font-bold text-gray-400 mb-4">No Project Data Available</div>
            <p className="text-gray-500 mb-6">
              Please check that you have the correct project ID in the URL.
            </p>
            <p className="text-sm text-gray-400">
              Example: ?projectId=rec123abc
            </p>
          </div>
        </div>
      </ProjectLayout>
    );
  }

  return (
    <ProjectLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold mb-2">
            {project.fields["Project Name"] || "Unnamed Project"}
          </h1>
          <p className="text-gray-600">
            {project.fields["Site Name"] || ""} {project.fields["Location"] ? `| ${project.fields["Location"]}` : ""}
          </p>
        </div>
        
        <Card>
          <CardHeader>
            <CardTitle>Project Details</CardTitle>
            <CardDescription>Basic information about this project</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Project Name</h3>
                  <p>{project.fields["Project Name"] || "N/A"}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Site Name</h3>
                  <p>{project.fields["Site Name"] || "N/A"}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Client</h3>
                  <p>{project.fields["Client"] || "N/A"}</p>
                </div>
              </div>
              
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Jurisdiction</h3>
                  <p>{project.fields["Jurisdiction"] || "N/A"}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Location</h3>
                  <p>{project.fields["Location"] || "N/A"}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-muted-foreground">Coordinates</h3>
                  <p>
                    {project.fields["Latitude Formatted"] && project.fields["Longitude Formatted"]
                      ? `${project.fields["Latitude Formatted"]}, ${project.fields["Longitude Formatted"]}`
                      : "N/A"}
                  </p>
                </div>
              </div>
            </div>
            
            {project.fields["Description"] && (
              <div className="mt-6">
                <h3 className="text-sm font-medium text-muted-foreground mb-2">Description</h3>
                <p className="text-sm">{project.fields["Description"]}</p>
              </div>
            )}
          </CardContent>
        </Card>
        
        <Tabs defaultValue="reports" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="reports">Daily Reports</TabsTrigger>
            <TabsTrigger value="photos">
              <Image className="h-4 w-4 mr-1" />
              Photos
            </TabsTrigger>
            <TabsTrigger value="files">
              <Files className="h-4 w-4 mr-1" />
              Files
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="reports" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Daily Reports</CardTitle>
                <CardDescription>
                  Showing only approved reports for this project
                </CardDescription>
              </CardHeader>
              <CardContent>
                {reports.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No approved reports available for this project.</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Report Name</TableHead>
                        <TableHead>Site Conditions</TableHead>
                        <TableHead className="w-[100px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reports.map((report) => (
                        <TableRow key={report.id} className="cursor-pointer hover:bg-muted/50" onClick={() => navigate(`/report?reportId=${report.id}`)}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              {report.fields.Date 
                                ? format(parseISO(report.fields.Date), "MMM d, yyyy") 
                                : "N/A"}
                            </div>
                          </TableCell>
                          <TableCell className="font-medium">{report.fields["Report Name"] || "Unnamed Report"}</TableCell>
                          <TableCell>{report.fields["Site Conditions"] || "N/A"}</TableCell>
                          <TableCell>
                            <Button variant="ghost" size="sm" asChild>
                              <Link to={`/report?reportId=${report.id}`}>
                                <ChevronRight className="h-4 w-4" />
                              </Link>
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="photos" className="mt-6">
            <PhotoGallery projectId={projectId} refreshTrigger={refreshTrigger} />
          </TabsContent>
          
          <TabsContent value="files" className="mt-6">
            <FileBrowser projectId={projectId} refreshTrigger={refreshTrigger} />
          </TabsContent>
          
        </Tabs>
      </div>
    </ProjectLayout>
  );
}
