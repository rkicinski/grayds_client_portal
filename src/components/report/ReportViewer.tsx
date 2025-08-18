
import { ReportData } from "@/types/report";
import { ReportHeader } from "./ReportHeader";
import { ProgressPhotos } from "./ProgressPhotos";
import { SafetyMeeting } from "./SafetyMeeting";
import { WeeklyActivities } from "./WeeklyActivities";
import { SiteSchedule } from "./SiteSchedule";
import { DailyOverview } from "./DailyOverview";
import { HazardsRisks } from "./HazardsRisks";
import { PersonnelAttendance } from "./PersonnelAttendance";
import { ProjectContacts } from "./ProjectContacts";

interface ReportViewerProps {
  report: ReportData;
  isLoading: boolean;
  error: string | null;
  projectId: string;
}

export function ReportViewer({ report, isLoading, error, projectId }: ReportViewerProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="text-center">
          <div className="text-3xl font-bold text-grayds-400 animate-pulse mb-4">
            Loading Report...
          </div>
          <p className="text-grayds-500">Please wait while we fetch the report data.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="text-center">
          <div className="text-3xl font-bold text-destructive mb-4">Error Loading Report</div>
          <p className="text-grayds-600 mb-6">{error}</p>
          <button 
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-primary text-white rounded-md hover:bg-primary/90"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <div className="text-center">
          <div className="text-3xl font-bold text-grayds-400 mb-4">No Report Data Available</div>
          <p className="text-grayds-500 mb-6">
            Please check that you have the correct report ID in the URL.
          </p>
          <p className="text-sm text-grayds-400">
            Example: ?reportId=rec123abc
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20">
      <ReportHeader report={report} />
      
      <ProjectContacts report={report} />
      
      <PersonnelAttendance report={report} />
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <DailyOverview report={report} />
        <ProgressPhotos report={report} projectId={projectId} />
      </div>
      
      <SafetyMeeting report={report} />
      
      <HazardsRisks report={report} />
      
      <div className="grid grid-cols-1 gap-6">
        <WeeklyActivities report={report} />
        <SiteSchedule report={report} />
      </div>
    </div>
  );
}
