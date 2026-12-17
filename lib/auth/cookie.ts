// Shared by the auth module and proxy.ts. Kept free of server-only imports
// so the proxy can read the cookie name without pulling in the database.
export const SESSION_COOKIE = "overlap_session";
