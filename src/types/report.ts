export interface ReportData {
  id: string;
  createdTime?: string;
  fields: {
    [key: string]: any;
    "Report Name"?: string;
    "Date"?: string;
    "Site Conditions"?: string;
    "Brief Overview of Today's Activities"?: string;
    "Submitted By"?: string[];
    "Project"?: string[];
    "Summary"?: any;
    "Weather Forecast"?: string;
    "Notes"?: string;
    "Site Name (from Project)"?: string;
    "Project Name (from Project)"?: string;
    "Jurisdiction (from Project)"?: string;
    "Latitude (from Project)"?: string;
    "Longitude (from Project)"?: string;
    "Latitude Formatted (from Project)"?: string;
    "Longitude Formatted (from Project)"?: string;
    "Elevation (from Project)"?: number;
    "Tower work (elevated work)"?: boolean;
    "Heavy Equipment"?: boolean;
    "Vehicle | Construction traffic"?: boolean;
    "Slip, trips or falls"?: boolean;
    "High Noise (>85 dB)"?: boolean;
    "Lifting hazards"?: boolean;
    "Construction Sign at Gate"?: boolean;
    "Hot Work Permit"?: boolean;
    "Tailgate Meeting"?: boolean;
    "Hard Hats"?: boolean;
    "Safety boots"?: boolean;
    "After Inspection, Initial Here"?: string;
    "Portal Password"?: string;
    "Report Approval Status"?: string;
    "Weekly Activities (from Project)"?: string[];
    "Site Schedule (from Project)"?: string[];
    "On Site Construction Personnel"?: string[];
    "Personnel (from Project)"?: string[];
  };
}

export interface ProjectData {
  id: string;
  createdTime?: string;
  fields: {
    "Project Name"?: string;
    "Daily Reports"?: string[];
    "Site Name"?: string;
    "Jurisdiction"?: string;
    "Latitude"?: string;
    "Longitude"?: string;
    "Latitude Formatted"?: string;
    "Longitude Formatted"?: string;
    "Elevation"?: number;
    "Location"?: string;
    "Client"?: string;
    "Description"?: string;
    "Portal Password"?: string;
    [key: string]: any;
  };
}

export interface Personnel {
  id?: string;
  "Full Name": string;
  "Company / Title": string;
  "Email": string;
  "Phone Number": string;
  "CPR/First Aid Trained": boolean;
  [key: string]: any;
}

export interface WeeklyActivity {
  id?: string;
  "Day of Week": string;
  "Activity Description": string;
  [key: string]: any;
}

export interface ScheduleItem {
  id?: string;
  "Construction Activity": string;
  "Start Date": string;
  "End Date": string;
  "Definitions": string;
  [key: string]: any;
}

export interface ContactPerson {
  id?: string;
  "Company / Title": string;
  "Full Name": string;
  "Email": string;
  "Phone Number": string;
  [key: string]: any;
}
