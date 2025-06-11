/**
 * Utility functions for interacting with Airtable API
 */

import { ReportData, ProjectData, Personnel, WeeklyActivity, ScheduleItem, ContactPerson } from "@/types/report";

const AIRTABLE_API_KEY = "patbpAjDb0vzMnyqd.1bda3acfea9abe76764d67f2d98a35927b8e6ff61f4e54b86c0ceacee122c4e0";
const AIRTABLE_BASE_ID = "appRseNaiBPrJEzpp";
const AIRTABLE_TABLE_NAME = "Daily Reports";
const AIRTABLE_PROJECTS_TABLE = "Projects";
const AIRTABLE_PERSONNEL_TABLE = "Personnel";
const AIRTABLE_WEEKLY_ACTIVITIES_TABLE = "Weekly Activities";
const AIRTABLE_SITE_SCHEDULE_TABLE = "Site Schedule";

/**
 * Fetches a report from Airtable by its record ID
 */
export async function fetchReportById(reportId: string): Promise<ReportData | null> {
  try {
    const url = `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${encodeURIComponent(AIRTABLE_TABLE_NAME)}/${reportId}`;
    
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${AIRTABLE_API_KEY}`,
      },
    });

    if (!response.ok) {
      console.error("Error fetching report data:", await response.text());
      return null;
    }

    const data = await response.json();
    return data as ReportData;
  } catch (error) {
    console.error("Error fetching report:", error);
    return null;
  }
}

/**
 * Fetches multiple reports from Airtable with optional filters
 */
export async function fetchReports(options: { maxRecords?: number; view?: string; filterByFormula?: string } = {}): Promise<ReportData[]> {
  try {
    const { maxRecords = 10, view = "Grid view", filterByFormula } = options;
    
    let url = `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${encodeURIComponent(AIRTABLE_TABLE_NAME)}?maxRecords=${maxRecords}&view=${encodeURIComponent(view)}`;
    
    if (filterByFormula) {
      url += `&filterByFormula=${encodeURIComponent(filterByFormula)}`;
    }
    
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${AIRTABLE_API_KEY}`,
      },
    });

    if (!response.ok) {
      console.error("Error fetching reports:", await response.text());
      return [];
    }

    const data = await response.json();
    return data.records as ReportData[];
  } catch (error) {
    console.error("Error fetching reports:", error);
    return [];
  }
}

/**
 * Fetches a project from Airtable by its record ID
 */
export async function fetchProjectById(projectId: string): Promise<ProjectData | null> {
  try {
    const url = `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${encodeURIComponent(AIRTABLE_PROJECTS_TABLE)}/${projectId}`;
    
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${AIRTABLE_API_KEY}`,
      },
    });

    if (!response.ok) {
      console.error("Error fetching project data:", await response.text());
      return null;
    }

    const data = await response.json();
    return data as ProjectData;
  } catch (error) {
    console.error("Error fetching project:", error);
    return null;
  }
}

/**
 * Fetches reports associated with a specific project
 * First tries using the filterByFormula approach, and if that returns no results,
 * falls back to directly fetching reports listed in the project's "Daily Reports" field
 * Only returns reports with "Report Approval Status" set to "Report Approved"
 */
export async function fetchReportsByProject(projectId: string): Promise<ReportData[]> {
  try {
    // First attempt: Use filterByFormula to find reports linked to the project
    const filterByFormula = `AND(FIND("${projectId}", ARRAYJOIN({Project})), {Report Approval Status}="Report Approved")`;
    const reports = await fetchReports({ filterByFormula, maxRecords: 100 });
    
    // If we found reports via the first method, return them
    if (reports.length > 0) {
      console.log("Found approved reports via filterByFormula:", reports.length);
      return reports;
    }
    
    // Second attempt: If no reports found, fetch the project directly and get reports from its "Daily Reports" field
    console.log("No approved reports found via filterByFormula, trying direct project lookup");
    const project = await fetchProjectById(projectId);
    
    if (project && project.fields["Daily Reports"] && project.fields["Daily Reports"].length > 0) {
      console.log("Project has direct Daily Reports links:", project.fields["Daily Reports"].length);
      
      // Fetch each report individually
      const reportPromises = project.fields["Daily Reports"].map(reportId => fetchReportById(reportId));
      const reportResults = await Promise.all(reportPromises);
      
      // Filter out any null results and reports that don't have "Report Approved" status
      const validReports = reportResults.filter((report): report is ReportData => {
        return report !== null && 
               report.fields["Report Approval Status"] === "Report Approved";
      });
      
      console.log("Successfully fetched approved reports:", validReports.length);
      
      return validReports;
    }
    
    console.log("No approved reports found via any method for project:", projectId);
    return [];
  } catch (error) {
    console.error("Error fetching reports for project:", error);
    return [];
  }
}

/**
 * Fetches multiple records by their IDs from a specific table
 */
async function fetchRecordsByIds(tableId: string, recordIds: string[]): Promise<any[]> {
  try {
    if (!recordIds || recordIds.length === 0) {
      return [];
    }
    
    const formulaParts = recordIds.map(id => `RECORD_ID()='${id}'`);
    const filterByFormula = `OR(${formulaParts.join(',')})`;
    
    const url = `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${encodeURIComponent(tableId)}?filterByFormula=${encodeURIComponent(filterByFormula)}`;
    
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${AIRTABLE_API_KEY}`,
      },
    });

    if (!response.ok) {
      console.error(`Error fetching records from ${tableId}:`, await response.text());
      return [];
    }

    const data = await response.json();
    return data.records || [];
  } catch (error) {
    console.error(`Error fetching records from ${tableId}:`, error);
    return [];
  }
}

/**
 * Fetches personnel data by record IDs
 */
export async function fetchPersonnel(personnelIds: string[]): Promise<Personnel[]> {
  try {
    console.log("Fetching personnel records for IDs:", personnelIds);
    const records = await fetchRecordsByIds(AIRTABLE_PERSONNEL_TABLE, personnelIds);
    
    return records.map(record => ({
      id: record.id,
      ...record.fields
    }));
  } catch (error) {
    console.error("Error fetching personnel:", error);
    return [];
  }
}

/**
 * Fetches weekly activities by record IDs
 */
export async function fetchWeeklyActivities(activityIds: string[]): Promise<WeeklyActivity[]> {
  try {
    console.log("Fetching weekly activities for IDs:", activityIds);
    const records = await fetchRecordsByIds(AIRTABLE_WEEKLY_ACTIVITIES_TABLE, activityIds);
    
    return records.map(record => ({
      id: record.id,
      ...record.fields
    }));
  } catch (error) {
    console.error("Error fetching weekly activities:", error);
    return [];
  }
}

/**
 * Fetches site schedule items by record IDs
 */
export async function fetchSiteSchedule(scheduleIds: string[]): Promise<ScheduleItem[]> {
  try {
    console.log("Fetching site schedule for IDs:", scheduleIds);
    const records = await fetchRecordsByIds(AIRTABLE_SITE_SCHEDULE_TABLE, scheduleIds);
    
    return records.map(record => ({
      id: record.id,
      ...record.fields
    }));
  } catch (error) {
    console.error("Error fetching site schedule:", error);
    return [];
  }
}

/**
 * Fetches contact personnel by record IDs
 */
export async function fetchContactPersonnel(contactIds: string[]): Promise<ContactPerson[]> {
  try {
    console.log("Fetching contact personnel for IDs:", contactIds);
    const records = await fetchRecordsByIds(AIRTABLE_PERSONNEL_TABLE, contactIds);
    
    return records.map(record => ({
      id: record.id,
      ...record.fields
    }));
  } catch (error) {
    console.error("Error fetching contact personnel:", error);
    return [];
  }
}
