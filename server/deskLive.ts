/**
 * The public-inspection list, read when /changes is requested.
 * A failed read keeps the stored figures and names the checked date.
 */

import { BROWSER_UA } from './pages';
import { checkedLabel } from '../shared/pricePage';
import {
  DESK_CHECKED,
  DESK_FRESH_INTRO,
  deskLinesFor,
  deskPageLines,
  type InspectionFiling,
} from '../shared/desk72';

const CURRENT = 'https://www.federalregister.gov/api/v1/public-inspection-documents/current.json';

export interface ChangesDesk {
  intro: string;
  lines: string[];
}

interface InspectionRow {
  document_number?: unknown;
  filed_at?: unknown;
  publication_date?: unknown;
}

function filing(row: InspectionRow): InspectionFiling | undefined {
  if (typeof row.document_number !== 'string' || typeof row.filed_at !== 'string' || typeof row.publication_date !== 'string') return undefined;
  return { number: row.document_number, filedAt: row.filed_at, publicationDate: row.publication_date };
}

/** Figures on the current public-inspection list that were filed or published within 72 hours. */
export async function loadChangesDesk(now = Date.now()): Promise<ChangesDesk> {
  try {
    const res = await fetch(CURRENT, {
      headers: { accept: 'application/json', 'user-agent': BROWSER_UA },
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(String(res.status));
    const body = await res.json() as { results?: InspectionRow[] };
    const filings = (body.results ?? []).flatMap((row) => {
      const item = filing(row);
      return item ? [item] : [];
    });
    const lines = deskLinesFor(filings, now);
    if (!lines.length) {
      const checked = new Date(now).toISOString().slice(0, 10);
      return { intro: `Checked ${checkedLabel(checked)}.`, lines };
    }
    return { intro: DESK_FRESH_INTRO, lines };
  } catch {
    return { intro: `Checked ${checkedLabel(DESK_CHECKED)}.`, lines: deskPageLines() };
  }
}
