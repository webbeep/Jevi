/**
 * One signup watches one CFR part or one agency. The email is stored separately.
 */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CFR = /^(\d{1,2})\s+cfr(?:\s+part)?\s+(\d+[a-z]?(?:\.\d+)*)$/i;

export function parseEmail(raw: string): string | undefined {
  const email = raw.trim().toLowerCase();
  if (email.length < 6 || email.length > 120) return undefined;
  if (!EMAIL.test(email)) return undefined;
  return email;
}

/** A single CFR part, such as "9 CFR 11", or a single agency name. */
export function parseWatch(raw: string): string | undefined {
  const text = raw.trim().replace(/\s+/g, ' ');
  if (!text || text.length > 60) return undefined;
  if (/[,;/]|\band\b/i.test(text)) return undefined;
  const cfr = CFR.exec(text);
  if (cfr) return `${cfr[1]} CFR ${cfr[2]}`;
  if (/\d/.test(text)) return undefined;
  if (!/^[A-Za-z][A-Za-z .'-]{1,48}$/.test(text)) return undefined;
  if (text.split(' ').length > 6) return undefined;
  return text;
}
