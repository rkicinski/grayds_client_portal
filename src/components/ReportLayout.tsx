
import { useToast } from "@/components/ui/use-toast";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Printer } from "lucide-react";
import { useLocation, Link, useNavigate } from "react-router-dom";
import { hasValidProjectSession, saveProjectSession } from "@/lib/auth";

interface ReportLayoutProps {
  children: React.ReactNode;
}

export function ReportLayout({ children }: ReportLayoutProps) {
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const reportId = params.get("reportId");
  
  // Check if we have a projectId in the URL or in sessionStorage
  const projectId = params.get("projectId") || sessionStorage.getItem("lastProjectId");
  
  const handlePrint = () => {
    toast({
      title: "Preparing for print...",
      description: "Your report is being prepared for printing."
    });
    window.print();
  };
  
  const handleBackToProject = () => {
    if (projectId) {
      // Check if we have a valid session for this project before navigating
      const hasSession = hasValidProjectSession(projectId);
      console.log(`Back button: Checking session for project ${projectId}: ${hasSession}`);
      
      // If we don't have a valid session, save one to avoid re-authentication
      if (!hasSession) {
        console.log(`No valid session found for project ${projectId}, creating one`);
        saveProjectSession(projectId);
      }
      
      // Always navigate to the project URL with the ID
      navigate(`/?projectId=${projectId}`);
    } else {
      // If no project ID, just go to the home page
      navigate('/');
    }
  };
  
  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <img 
              src="https://grayds.com/wp-content/uploads/2024/02/GrayDS-Logo-small.png" 
              alt="GrayDS Logo" 
              className="h-10 w-auto"
            />
            
            {projectId && (
              <Button
                variant="ghost"
                onClick={handleBackToProject}
                className="flex items-center gap-2 ml-4" 
              >
                <ArrowLeft size={16} />
                Back to Project
              </Button>
            )}
          </div>
          <Button
            variant="outline"
            onClick={handlePrint}
            className="flex items-center gap-2"
          >
            <Printer size={16} />
            Print Report
          </Button>
        </div>
      </header>
      
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
      
      <footer className="bg-white border-t border-gray-200 mt-auto print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col items-center justify-center">
            <p className="text-sm text-grayds-500">
              GrayDS Report Builder © {new Date().getFullYear()}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
