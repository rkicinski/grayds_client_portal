
import { useState, useEffect } from "react";
import { ReportData, WeeklyActivity } from "@/types/report";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2 } from "lucide-react";
import { fetchWeeklyActivities } from "@/lib/airtable";

interface WeeklyActivitiesProps {
  report: ReportData;
}

export function WeeklyActivities({ report }: WeeklyActivitiesProps) {
  const [activities, setActivities] = useState<WeeklyActivity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Get the record IDs of the linked weekly activities
  const activityIds = report.fields["Weekly Activities (from Project)"] || [];
  
  // Order of days for sorting
  const dayOrder = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  
  useEffect(() => {
    async function loadActivitiesData() {
      try {
        setIsLoading(true);
        setError(null);
        
        if (activityIds.length === 0) {
          setActivities([]);
          setIsLoading(false);
          return;
        }
        
        console.log("Weekly Activity IDs:", activityIds);
        const activitiesData = await fetchWeeklyActivities(activityIds);
        console.log("Fetched Weekly Activities:", activitiesData);
        
        // Sort activities by day of week (Monday to Sunday)
        const sortedActivities = [...activitiesData].sort((a, b) => {
          const dayA = a["Day of Week"] || '';
          const dayB = b["Day of Week"] || '';
          
          const indexA = dayOrder.indexOf(dayA);
          const indexB = dayOrder.indexOf(dayB);
          
          // If day not found in order array, put it at the end
          return (indexA === -1 ? 100 : indexA) - (indexB === -1 ? 100 : indexB);
        });
        
        setActivities(sortedActivities);
      } catch (err) {
        console.error("Error loading activities data:", err);
        setError("Failed to load weekly activities information");
      } finally {
        setIsLoading(false);
      }
    }
    
    loadActivitiesData();
  }, [activityIds]);
  
  // Get day of week class based on day name
  const getDayClass = (day: string | undefined): string => {
    // Guard against undefined or null days
    if (!day) return '';
    
    switch(day.toLowerCase()) {
      case 'monday': return 'day-monday';
      case 'tuesday': return 'day-tuesday';
      case 'wednesday': return 'day-wednesday';
      case 'thursday': return 'day-thursday';
      case 'friday': return 'day-friday';
      case 'saturday': return 'day-saturday';
      case 'sunday': return 'day-sunday';
      default: return '';
    }
  };
  
  // Show loading state while fetching data
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-primary">Project Weekly Activities</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center items-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2">Loading weekly activities...</span>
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
          <CardTitle className="text-primary">Project Weekly Activities</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <p className="text-destructive">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // If no activities data available, show a helpful message
  if (activities.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-primary">Project Weekly Activities</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <p className="text-muted-foreground">No weekly activities available for this report.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-primary">Project Weekly Activities</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-1/4">Day of Week</TableHead>
              <TableHead>Activity Description</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {activities.map((activity, index) => (
              <TableRow key={activity.id || index}>
                <TableCell>
                  <span className={`day-of-week ${getDayClass(activity["Day of Week"])}`}>
                    {activity["Day of Week"] || 'Unspecified'}
                  </span>
                </TableCell>
                <TableCell>{activity["Activity Description"] || 'No description available'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
