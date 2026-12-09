import { chainAskedPages } from './superseded';
import { planAskedPages } from './planPrice';

export interface AskedPage {
  slug: string;
  question: string;
  answer: string;
  url: string;
}

/** One page for each plan-price row and each superseded rule. */
export function askedPages(): AskedPage[] {
  return [...planAskedPages(), ...chainAskedPages()];
}

export function askedPage(slug: string): AskedPage | undefined {
  return askedPages().find((page) => page.slug === slug);
}
