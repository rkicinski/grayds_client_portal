
import { ReportData } from "@/types/report";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface SafetyMeetingProps {
  report: ReportData;
}

export function SafetyMeeting({ report }: SafetyMeetingProps) {
  const fields = report.fields;
  const safetyTopics = fields["Safety Meeting Topic"] || [];
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-primary">Safety Meeting</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-4">
          <div className="flex flex-col gap-2">
            <div className="text-sm font-medium">
              Safety Meeting Topics
            </div>
            {safetyTopics.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {safetyTopics.map((topic, index) => (
                  <div 
                    key={index} 
                    className="bg-blue-50 text-blue-700 px-3 py-1 rounded-md text-sm"
                  >
                    {topic}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-muted-foreground">
                No safety topics recorded
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
