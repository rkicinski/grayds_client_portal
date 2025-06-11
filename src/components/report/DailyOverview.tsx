
import { ReportData } from "@/types/report";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface DailyOverviewProps {
  report: ReportData;
}

export function DailyOverview({ report }: DailyOverviewProps) {
  const fields = report.fields;
  
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-primary">Brief Overview of Today</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-4">
          <div>
            <div className="text-sm font-medium mb-2">Activities</div>
            <div className="p-3 bg-gray-50 rounded-md">
              {fields["Brief Overview of Today's Activities"] || "No activities reported for today."}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
