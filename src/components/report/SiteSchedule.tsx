import { useState, useEffect } from "react";
import { ReportData, ScheduleItem } from "@/types/report";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2 } from "lucide-react";
import { fetchSiteSchedule } from "@/lib/airtable";

interface SiteScheduleProps {
  report: ReportData;
}

export function SiteSchedule({ report }: SiteScheduleProps) {
  const [scheduleItems, setScheduleItems] = useState<ScheduleItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Get the record IDs of the linked schedule items
  const scheduleIds = report.fields["Site Schedule (from Project)"] || [];
  
  useEffect(() => {
    async function loadScheduleData() {
      try {
        setIsLoading(true);
        setError(null);
        
        if (scheduleIds.length === 0) {
          setScheduleItems([]);
          setIsLoading(false);
          return;
        }
        
        console.log("Site Schedule IDs:", scheduleIds);
        const scheduleData = await fetchSiteSchedule(scheduleIds);
        console.log("Fetched Site Schedule:", scheduleData);
        
        // Sort schedule items by start date (oldest to newest)
        const sortedScheduleData = [...scheduleData].sort((a, b) => {
          const dateA = a["Start Date"] ? new Date(a["Start Date"]).getTime() : 0;
          const dateB = b["Start Date"] ? new Date(b["Start Date"]).getTime() : 0;
          return dateA - dateB;
        });
        
        setScheduleItems(sortedScheduleData);
      } catch (err) {
        console.error("Error loading schedule data:", err);
        setError("Failed to load site schedule information");
      } finally {
        setIsLoading(false);
      }
    }
    
    loadScheduleData();
  }, [scheduleIds]);
  
  // Show loading state while fetching data
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-primary">Site Schedule</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center items-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2">Loading schedule data...</span>
          </div>
        </CardContent>
      </Card>
    );
  }
  
  // Show error state if something went wrong
  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-primary">Site Schedule</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <p className="text-destructive">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // If no schedule data available, show a helpful message
  if (scheduleItems.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-primary">Site Schedule</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <p className="text-muted-foreground">No site schedule available for this report.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-primary">Site Schedule</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-1/3">Construction Activity</TableHead>
              <TableHead>Start Date</TableHead>
              <TableHead>End Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {scheduleItems.map((item, index) => (
              <TableRow key={item.id || index}>
                <TableCell className="font-medium">{item["Construction Activity"] || 'Unspecified'}</TableCell>
                <TableCell>{item["Start Date"] || 'Not set'}</TableCell>
                <TableCell>{item["End Date"] || 'Not set'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
