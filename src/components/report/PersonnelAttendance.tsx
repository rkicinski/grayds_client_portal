
import { useState, useEffect } from "react";
import { ReportData, Personnel } from "@/types/report";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Square, X, Loader2 } from "lucide-react";
import { fetchPersonnel } from "@/lib/airtable";

interface PersonnelAttendanceProps {
  report: ReportData;
}

export function PersonnelAttendance({ report }: PersonnelAttendanceProps) {
  const [personnel, setPersonnel] = useState<Personnel[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Get the record IDs of the personnel
  const personnelIds = report.fields["On Site Construction Personnel"] || [];
  
  useEffect(() => {
    async function loadPersonnelData() {
      try {
        setIsLoading(true);
        setError(null);
        
        if (personnelIds.length === 0) {
          setPersonnel([]);
          setIsLoading(false);
          return;
        }
        
        console.log("On Site Personnel IDs:", personnelIds);
        const personnelData = await fetchPersonnel(personnelIds);
        console.log("Fetched On Site Personnel:", personnelData);
        setPersonnel(personnelData);
      } catch (err) {
        console.error("Error loading personnel data:", err);
        setError("Failed to load personnel information");
      } finally {
        setIsLoading(false);
      }
    }
    
    loadPersonnelData();
  }, [personnelIds]);
  
  // Show loading state while fetching data
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-primary">On Site Construction Personnel Attendance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center items-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2">Loading personnel data...</span>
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
          <CardTitle className="text-primary">On Site Construction Personnel Attendance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <p className="text-destructive">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // If no personnel data available, show a helpful message
  if (personnel.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-primary">On Site Construction Personnel Attendance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <p className="text-muted-foreground">No on-site personnel data available for this report.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-primary">On Site Construction Personnel Attendance</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Full Name</TableHead>
              <TableHead>Company / Title</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone Number</TableHead>
              <TableHead>CPR/First Aid Trained</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {personnel.map((person, index) => (
              <TableRow key={person.id || index}>
                <TableCell className="font-medium">{person["Full Name"] || 'Unknown'}</TableCell>
                <TableCell>{person["Company / Title"] || 'Not specified'}</TableCell>
                <TableCell>
                  {person["Email"] ? (
                    <a href={`mailto:${person["Email"]}`} className="text-blue-600 hover:underline">
                      {person["Email"]}
                    </a>
                  ) : (
                    'No email provided'
                  )}
                </TableCell>
                <TableCell>{person["Phone Number"] || 'No phone provided'}</TableCell>
                <TableCell>
                  {person["CPR/First Aid Trained"] ? 
                    <X className="h-5 w-5 text-black" /> : 
                    <Square className="h-5 w-5 text-gray-400" />
                  }
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
