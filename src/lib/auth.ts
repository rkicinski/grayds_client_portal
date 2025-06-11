
/**
 * Handles authentication and session management for password protected pages
 */

import Cookies from 'js-cookie';

// Cookie name constants
const PROJECT_SESSION_PREFIX = 'project_session_';
const REPORT_SESSION_PREFIX = 'report_session_';
const SESSION_DURATION_HOURS = 2;

/**
 * Saves a valid project session in cookies
 */
export function saveProjectSession(projectId: string): void {
  console.log(`Saving project session for ${projectId}`);
  
  // Use js-cookie
  Cookies.set(
    `${PROJECT_SESSION_PREFIX}${projectId}`,
    'authenticated',
    { 
      expires: SESSION_DURATION_HOURS / 24, // Convert hours to days for the cookie
      path: '/', // Ensure the cookie is available on all paths
      sameSite: 'lax' // Changed from 'strict' to 'lax' to better support cross-page navigation
    }
  );
  
  // Also set with document.cookie as a fallback
  const expires = new Date();
  expires.setTime(expires.getTime() + (SESSION_DURATION_HOURS * 60 * 60 * 1000));
  document.cookie = `${PROJECT_SESSION_PREFIX}${projectId}=authenticated; expires=${expires.toUTCString()}; path=/; samesite=lax`;
  
  // Debug: log all cookies after setting to verify
  console.log(`After setting project cookie, all cookies:`, document.cookie);
}

/**
 * Checks if a valid project session exists
 */
export function hasValidProjectSession(projectId: string): boolean {
  const cookieName = `${PROJECT_SESSION_PREFIX}${projectId}`;
  
  // Try all methods to access the cookie
  const jsValue = Cookies.get(cookieName);
  
  // Also try to access the cookie directly using document.cookie as a backup method
  const allCookies = document.cookie.split(';');
  const directCookie = allCookies.find(c => c.trim().startsWith(`${cookieName}=`));
  
  const hasSession = jsValue === 'authenticated' || (directCookie !== undefined);
  
  console.log(`Checking project session for ${projectId}: ${hasSession} (cookie: ${cookieName}, jsValue: ${jsValue}, directCookie: ${directCookie !== undefined})`);
  return hasSession;
}

/**
 * Saves a valid report session in cookies
 */
export function saveReportSession(reportId: string): void {
  console.log(`Saving report session for ${reportId}`);
  
  // Use js-cookie
  Cookies.set(
    `${REPORT_SESSION_PREFIX}${reportId}`,
    'authenticated',
    { 
      expires: SESSION_DURATION_HOURS / 24, // Convert hours to days for the cookie
      path: '/', // Ensure the cookie is available on all paths
      sameSite: 'lax' // Changed from 'strict' to 'lax' to better support cross-page navigation
    }
  );
  
  // Also set with document.cookie as a fallback
  const expires = new Date();
  expires.setTime(expires.getTime() + (SESSION_DURATION_HOURS * 60 * 60 * 1000));
  document.cookie = `${REPORT_SESSION_PREFIX}${reportId}=authenticated; expires=${expires.toUTCString()}; path=/; samesite=lax`;
  
  // Debug: log all cookies after setting to verify
  console.log(`After setting report cookie, all cookies:`, document.cookie);
}

/**
 * Checks if a valid report session exists
 */
export function hasValidReportSession(reportId: string): boolean {
  const cookieName = `${REPORT_SESSION_PREFIX}${reportId}`;
  
  // Try all methods to access the cookie
  const jsValue = Cookies.get(cookieName);
  
  // Also try to access the cookie directly using document.cookie as a backup method
  const allCookies = document.cookie.split(';');
  const directCookie = allCookies.find(c => c.trim().startsWith(`${cookieName}=`));
  
  const hasSession = jsValue === 'authenticated' || (directCookie !== undefined);
  
  console.log(`Checking report session for ${reportId}: ${hasSession} (cookie: ${cookieName}, jsValue: ${jsValue}, directCookie: ${directCookie !== undefined})`);
  return hasSession;
}

/**
 * List all session cookies for debugging
 */
export function listAllSessionCookies(): void {
  // Log raw document.cookie for debugging
  console.log("Raw document.cookie:", document.cookie);
  
  // Parse document.cookie manually
  const cookies = document.cookie.split(';').reduce((acc, cookie) => {
    if (!cookie.trim()) return acc;
    const [key, value] = cookie.trim().split('=');
    acc[key] = value || '';
    return acc;
  }, {} as Record<string, string>);
  
  // Also log cookies from js-cookie for comparison
  const jsCookies = Cookies.get();
  
  console.log("All cookies from document.cookie:", cookies);
  console.log("All cookies from js-cookie:", jsCookies);
  
  // Log all session cookies specifically
  const sessionCookies: Record<string, string> = {};
  Object.keys(cookies).forEach(key => {
    if (key.startsWith(PROJECT_SESSION_PREFIX) || key.startsWith(REPORT_SESSION_PREFIX)) {
      sessionCookies[key] = cookies[key];
    }
  });
  
  console.log("Session cookies found:", sessionCookies);
  Object.keys(sessionCookies).forEach(cookie => {
    console.log(`- Session cookie: ${cookie} = ${sessionCookies[cookie]}`);
  });
}

/**
 * Clear all sessions (for testing purposes)
 */
export function clearAllSessions(): void {
  Object.keys(Cookies.get() || {}).forEach(cookie => {
    if (cookie.startsWith(PROJECT_SESSION_PREFIX) || 
        cookie.startsWith(REPORT_SESSION_PREFIX)) {
      Cookies.remove(cookie, { path: '/' });
    }
  });
  
  // Also try clearing using document.cookie directly
  document.cookie.split(';').forEach(cookie => {
    const cookieName = cookie.split('=')[0].trim();
    if (cookieName.startsWith(PROJECT_SESSION_PREFIX) || 
        cookieName.startsWith(REPORT_SESSION_PREFIX)) {
      document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/;`;
    }
  });
  
  console.log("All session cookies cleared");
}
