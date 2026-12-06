const OAUTH_CONSENT = /^\/oauth\/consent\?authorization_id=[A-Za-z0-9._~-]+$/;

export function workspaceReturnPath(value: unknown) {
  // An assistant's sign-in request returns to its consent screen after login.
  if (typeof value === "string" && OAUTH_CONSENT.test(value)) return value;
  if (typeof value !== "string" || !/^\/(qa|maintenance|team|director|portal|workbook|config|finance|hr|links)(?:[/?]|$)/.test(value)) return "/";
  const base = "https://workspace.invalid";
  const url = new URL(value, base);
  const allowedArea = /^\/(qa|maintenance|team|director|portal|workbook|finance|hr)(?:\/|$)/.test(url.pathname) || url.pathname === "/links";
  const allowedConfig = url.pathname === "/config" || /^\/config\/(?:users|permissions)(?:\/|$)/.test(url.pathname);
  if (url.origin !== base || (!allowedArea && !allowedConfig)) return "/";
  return url.pathname + url.search;
}
