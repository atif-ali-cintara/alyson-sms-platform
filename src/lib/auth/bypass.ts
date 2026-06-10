/** Skip login in local dev — set VITE_AUTH_BYPASS=true in .env */
export function isAuthBypassed(): boolean {
  return import.meta.env.VITE_AUTH_BYPASS === "true";
}
