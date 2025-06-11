
import { ReportData } from "@/types/report";
import { format, parseISO } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building, Calendar, MapPin } from "lucide-react";

interface ReportHeaderProps {
  report: ReportData;
}

export function ReportHeader({ report }: ReportHeaderProps) {
  const fields = report.fields;
  const siteName = fields["Site Name (from Project)"] || fields["Site Name"] || "Site Name Not Available";
  const projectName = fields["Project Name (from Project)"] || "Project Name Not Available";
  
  // Format date if available
  let formattedDate = "Date Not Available";
  if (fields.Date) {
    try {
      formattedDate = format(parseISO(fields.Date), "MMMM d, yyyy");
    } catch (e) {
      console.error("Error formatting date:", e);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold mb-6">
        {siteName} | {projectName} | {formattedDate}
      </h1>
      
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-primary">
            <Building className="h-5 w-5" />
            Project Details
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <section className="space-y-2">
              <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                <div className="text-sm font-medium text-muted-foreground">Report Date</div>
                <div className="text-sm">{fields.Date ? format(parseISO(fields.Date), "MM/dd/yyyy") : "N/A"}</div>
                
                <div className="text-sm font-medium text-muted-foreground">Project Name</div>
                <div className="text-sm">{fields["Project Name (from Project)"] || "N/A"}</div>
                
                <div className="text-sm font-medium text-muted-foreground">Jurisdiction</div>
                <div className="text-sm">{fields["Jurisdiction (from Project)"] || "N/A"}</div>
              </div>
            </section>
            
            <section className="space-y-2">
              <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                <div className="text-sm font-medium text-muted-foreground">Site Name</div>
                <div className="text-sm">{fields["Site Name (from Project)"] || fields["Site Name"] || "N/A"}</div>
                
                <div className="text-sm font-medium text-muted-foreground">Latitude</div>
                <div className="text-sm">{fields["Latitude Formatted (from Project)"] || fields["Latitude Formatted"] || fields["Latitude (from Project)"] || fields.Latitude || "N/A"}</div>
                
                <div className="text-sm font-medium text-muted-foreground">Longitude</div>
                <div className="text-sm">{fields["Longitude Formatted (from Project)"] || fields["Longitude Formatted"] || fields["Longitude (from Project)"] || fields.Longitude || "N/A"}</div>
              </div>
            </section>
            
            <section className="space-y-2">
              <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                <div className="text-sm font-medium text-muted-foreground">Elevation (ft)</div>
                <div className="text-sm">{fields["Elevation (from Project)"] || fields.Altitude || "N/A"}</div>
                
                <div className="text-sm font-medium text-muted-foreground">Weather Forecast</div>
                <div className="text-sm">{fields["Weather Forecast"] || "N/A"}</div>
                
                <div className="text-sm font-medium text-muted-foreground">Site Conditions</div>
                <div className="text-sm">{fields["Site Conditions"] || "N/A"}</div>
              </div>
            </section>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
