/** Internal domain for Supabase Auth — never shown to users. */
export const AUTH_EMAIL_DOMAIN = "users.vinurban.local";

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

export function toAuthEmail(username: string): string {
  return `${normalizeUsername(username)}@${AUTH_EMAIL_DOMAIN}`;
}

export function isLikelyEmail(value: string): boolean {
  return value.includes("@");
}
