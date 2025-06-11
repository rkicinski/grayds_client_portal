
import { useState, useEffect } from "react";
import { ReportData, ContactPerson } from "@/types/report";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fetchContactPersonnel } from "@/lib/airtable";
import { Loader2 } from "lucide-react";

interface ProjectContactsProps {
  report: ReportData;
}

export function ProjectContacts({ report }: ProjectContactsProps) {
  const [contacts, setContacts] = useState<ContactPerson[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Get the record IDs of the linked records from Project
  const contactIds = report.fields["Personnel (from Project)"] || [];
  
  useEffect(() => {
    async function loadContactData() {
      try {
        setIsLoading(true);
        setError(null);
        
        if (contactIds.length === 0) {
          setContacts([]);
          setIsLoading(false);
          return;
        }
        
        console.log("Project Contacts IDs:", contactIds);
        const contactsData = await fetchContactPersonnel(contactIds);
        console.log("Fetched Project Contacts:", contactsData);
        setContacts(contactsData);
      } catch (err) {
        console.error("Error loading contact data:", err);
        setError("Failed to load contact information");
      } finally {
        setIsLoading(false);
      }
    }
    
    loadContactData();
  }, [contactIds]);
  
  // Show loading state while fetching data
  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-primary">Project Contact Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center items-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2">Loading contacts...</span>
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
          <CardTitle className="text-primary">Project Contact Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <p className="text-destructive">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // If no contact data available, show a helpful message
  if (contacts.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-primary">Project Contact Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">
            <p className="text-muted-foreground">No project contact information available for this report.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-primary">Project Contact Information</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Company / Title</TableHead>
              <TableHead>Full Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone Number</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {contacts.map((contact, index) => (
              <TableRow key={contact.id || index}>
                <TableCell>{contact["Company / Title"] || 'Not specified'}</TableCell>
                <TableCell className="font-medium">{contact["Full Name"] || 'Unknown'}</TableCell>
                <TableCell>
                  {contact["Email"] ? (
                    <a href={`mailto:${contact["Email"]}`} className="text-blue-600 hover:underline">
                      {contact["Email"]}
                    </a>
                  ) : (
                    'No email provided'
                  )}
                </TableCell>
                <TableCell>{contact["Phone Number"] || 'No phone provided'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
