import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { fetchReportById } from "@/lib/airtable";
import { ReportData } from "@/types/report";
import { ReportViewer } from "@/components/report/ReportViewer";
import { ReportLayout } from "@/components/ReportLayout";
import { useToast } from "@/components/ui/use-toast";
import { PasswordModal } from "@/components/PasswordModal";
import { 
  hasValidReportSession, 
  hasValidProjectSession, 
  saveReportSession,
  saveProjectSession,
  listAllSessionCookies
} from "@/lib/auth";

// Sample mock data for development/testing
const MOCK_REPORT: ReportData = {
  id: "rec123456789",
  fields: {
    "Report Name": "Daily Report - 04/19/2025",
    "Date": "2025-04-19",
    "Site Conditions": "Sunny and hot",
    "Brief Overview of Today's Activities": "Equipment has been delivered the roll off dumster arrived. Visited about talking to a on electrician there isnt one. Trying to find out who NDOT uses.",
    "Submitted By": ["User1"],
    "Project": ["Project1"],
    "Summary": "Daily site activities completed as scheduled.",
    "Weather Forecast": "High: 75.2, Low: 43.5",
    "Notes": "some notes",
    "Site Name (from Project)": "123 Washington Ave / Sawyer Replacement",
    "Project Name (from Project)": "Las Vegas NVDOT MW System Upgrade Tower Replacement",
    "Jurisdiction (from Project)": "State of Nevada",
    "Latitude (from Project)": "34°10'17.49\"N",
    "Longitude (from Project)": "117°27'29.32\"W",
    "Elevation (from Project)": 1841,
    "Tower work (elevated work)": true,
    "Heavy Equipment": true,
    "Vehicle | Construction traffic": true,
    "Slip, trips or falls": true,
    "High Noise (>85 dB)": true,
    "Lifting hazards": true,
    "Construction Sign at Gate": true,
    "Hot Work Permit": true,
    "Tailgate Meeting": true,
    "Hard Hats": true,
    "Safety boots": true,
    "After Inspection, Initial Here": "ET"
  }
};

export default function ReportPage() {
  const [report, setReport] = useState<ReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isFirstLoad, setIsFirstLoad] = useState(true);
  
  const location = useLocation();
  const { toast } = useToast();

  // Get reportId and projectId from URL query parameters
  const params = new URLSearchParams(location.search);
  const reportId = params.get("reportId");
  const projectId = params.get("projectId") || sessionStorage.getItem("lastProjectId");

  // Check authentication status on first load
  useEffect(() => {
    if (!reportId) return;
    
    // Debug: List all cookies to troubleshoot session issues
    listAllSessionCookies();
    
    // Check if we have a valid session for the report
    const hasReportSession = hasValidReportSession(reportId);
    console.log(`Report session check for ${reportId}: ${hasReportSession}`);
    
    // Check if this report is part of a project and we have a valid project session
    let hasProjectSession = false;
    if (projectId) {
      hasProjectSession = hasValidProjectSession(projectId);
      console.log(`Project session check for ${projectId}: ${hasProjectSession}`);
      
      // Store projectId in sessionStorage for the back button
      sessionStorage.setItem("lastProjectId", projectId);
      console.log(`Stored project ID in session storage: ${projectId}`);
    } else {
      // Try to get the project ID from sessionStorage if not in URL
      const storedProjectId = sessionStorage.getItem("lastProjectId");
      if (storedProjectId) {
        console.log(`Found stored project ID: ${storedProjectId}`);
        hasProjectSession = hasValidProjectSession(storedProjectId);
        console.log(`Project session check for stored ID ${storedProjectId}: ${hasProjectSession}`);
      }
    }
    
    // User is authenticated if they have either a valid report session or a valid project session
    const hasAuth = hasReportSession || hasProjectSession;
    console.log("Auth status:", { hasReportSession, hasProjectSession, hasAuth });
    
    if (hasAuth) {
      // User is already authenticated, no need to show password modal
      setIsAuthenticated(true);
      setShowPasswordModal(false);
      
      // IMPORTANT: If authenticated via project, save a report session too
      // This ensures they don't get asked for a password when clicking from project to report
      if (!hasReportSession && reportId) {
        console.log(`Creating report session for ${reportId} based on project session`);
        saveReportSession(reportId);
      }
      
      // If authenticated via report but not via project and we have a project ID, save a project session too
      if (!hasProjectSession && projectId) {
        console.log(`Creating project session for ${projectId} based on report session`);
        saveProjectSession(projectId);
      }
    } else {
      // Need to authenticate
      setShowPasswordModal(true);
      // Only fetch the report if this is the first load and we need to authenticate
      if (isFirstLoad) {
        fetchReportForAuth();
      }
    }
    
    setIsFirstLoad(false);
  }, [reportId, projectId]);

  // Separate function to fetch report data just for authentication
  const fetchReportForAuth = async () => {
    if (!reportId) return;
    
    try {
      console.log("Fetching report for authentication:", reportId);
      const reportData = await fetchReportById(reportId);
      
      if (reportData) {
        console.log("Report data loaded for auth:", reportData.id);
        console.log("Report password field:", reportData.fields["Portal Password"]);
        
        // Save the project ID if it exists in the report data
        if (reportData.fields.Project && reportData.fields.Project.length > 0) {
          const reportProjectId = reportData.fields.Project[0];
          console.log(`Saving project ID from report: ${reportProjectId}`);
          sessionStorage.setItem("lastProjectId", reportProjectId);
        }
        
        setReport(reportData);
      } else {
        console.error("Report not found for ID:", reportId);
        // For demo purposes, we'll use mock data if no report is found
        setReport(MOCK_REPORT);
      }
    } catch (err) {
      console.error("Error fetching report for auth:", err);
      // For demo purposes, we'll use mock data if there's an error
      setReport(MOCK_REPORT);
    }
  };

  // Load full report data once authenticated
  useEffect(() => {
    const fetchReport = async () => {
      if (!reportId) {
        setError("No report ID provided in URL. Use ?reportId=recXYZ in the URL.");
        setIsLoading(false);
        return;
      }

      if (!isAuthenticated) {
        // Don't fetch full report data until authenticated
        return;
      }

      setIsLoading(true);
      setError(null);
      
      try {
        // Fetch report from Airtable
        const reportData = await fetchReportById(reportId);
        
        if (!reportData) {
          // If no data returned, use mock data for development
          setReport(MOCK_REPORT);
          toast({
            title: "Using sample data",
            description: "The specified report wasn't found. Showing sample data instead.",
            variant: "destructive"
          });
        } else {
          setReport(reportData);
          
          // If we have a Project ID in the report, store it for the back button
          if (reportData.fields.Project && reportData.fields.Project.length > 0) {
            sessionStorage.setItem("lastProjectId", reportData.fields.Project[0]);
          }
          
          toast({
            title: "Report loaded successfully",
            description: "The report data has been loaded from Airtable."
          });
        }
      } catch (err) {
        console.error("Error fetching report:", err);
        setError("Failed to load report data. Please try again later.");
        toast({
          title: "Error loading report",
          description: "There was a problem loading the report data.",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchReport();
  }, [reportId, toast, isAuthenticated]);

  const handlePasswordSubmit = (isValid: boolean) => {
    if (isValid && reportId) {
      console.log("Password validated successfully");
      
      // Save report session
      saveReportSession(reportId);
      
      // If we have a project ID, save project session too
      if (projectId) {
        console.log(`Saving project session for ${projectId} from report authentication`);
        saveProjectSession(projectId);
      }
      
      setIsAuthenticated(true);
      setShowPasswordModal(false);
      
      // After successful authentication, double-check our sessions are stored correctly
      setTimeout(() => {
        listAllSessionCookies();
      }, 500);
      
      toast({
        title: "Access Granted",
        description: "You have successfully accessed the report."
      });
    } else {
      console.log("Password validation failed");
    }
  };

  // Show password modal with report data
  if (showPasswordModal) {
    console.log("Showing password modal with report:", report?.id);
    return (
      <ReportLayout>
        {report ? (
          <PasswordModal
            isOpen={showPasswordModal}
            correctPassword={report.fields["Portal Password"]}
            onPasswordSubmit={handlePasswordSubmit}
            title="Report Access Required"
            description="Please enter the password to view this report."
          />
        ) : (
          <div className="flex items-center justify-center min-h-[70vh]">
            <div className="text-center">
              <div className="text-3xl font-bold text-gray-400 animate-pulse mb-4">
                Loading Report...
              </div>
              <p className="text-gray-500">Please wait while we fetch the report data.</p>
            </div>
          </div>
        )}
      </ReportLayout>
    );
  }

  return (
    <ReportLayout>
      <ReportViewer 
        report={report || MOCK_REPORT} 
        isLoading={isLoading} 
        error={error} 
        projectId={(report || MOCK_REPORT)?.fields?.["Project"]?.[0] || ""}
      />
    </ReportLayout>
  );
}
