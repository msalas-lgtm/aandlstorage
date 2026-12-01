// Spam trap shared by every public form. The form shows a field that real visitors never see (it is hidden and
// off-screen, skipped by the keyboard and screen readers), so only a bot that fills in every field will touch it.
// The server checks it before doing anything else, so a bot's message is never saved, emailed or counted.

export const HONEYPOT_FIELD = "website";

// True when the trap was touched. ANY value counts, even a single space (bots often pad fields), and so does a
// field that arrives as something other than text.
export function honeypotTripped(data: FormData): boolean {
  const value = data.get(HONEYPOT_FIELD);
  if (value === null) return false;
  return typeof value !== "string" || value.length > 0;
}
