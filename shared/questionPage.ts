import { chainAskedPages } from './superseded';
import { planAskedPages } from './planPrice';
import { uspsAskedPages } from './usps2027';
import { sourceStamp, type SourceStamp } from './sourceStamp';

export interface AskedPage {
  slug: string;
  question: string;
  answer: string;
  url: string;
}

/** One page for each plan-price row, each superseded rule, and the USPS 2027 recommendation. */
export function askedPages(): AskedPage[] {
  return [...planAskedPages(), ...chainAskedPages(), ...uspsAskedPages()];
}

/** Hash of the official URL and the answer built from it. A changed page is a different stamp. */
export function questionStamp(page: AskedPage): SourceStamp {
  const date = page.answer.match(/Checked ([A-Z][a-z]{2,8} \d{1,2}, \d{4})/)?.[1] ?? 'undated';
  return sourceStamp({ url: page.url, date, text: page.answer });
}

export function questionStampForPath(pathname: string): SourceStamp | undefined {
  const slug = pathname.match(/^\/q\/([a-z0-9-]{8,80})$/)?.[1];
  const page = slug ? askedPage(slug) : undefined;
  return page ? questionStamp(page) : undefined;
}

export function askedPage(slug: string): AskedPage | undefined {
  return askedPages().find((page) => page.slug === slug);
}
