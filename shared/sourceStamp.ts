import { fnv1a } from './answerKey';

/** The official page, the date that page states or the day it was checked, and the text the answer was built from. */
export interface SourceStamp {
  hash: string;
  date: string;
}

export function sourceStamp(input: { url: string; date: string; text: string }): SourceStamp {
  const date = input.date.replace(/\s+/g, ' ').trim();
  const text = input.text.replace(/\s+/g, ' ').trim();
  return { hash: fnv1a(`${input.url}\n${date}\n${text}`), date };
}

export function sameStamp(stored: SourceStamp | undefined, current: SourceStamp): boolean {
  return !!stored && stored.hash === current.hash && stored.date === current.date;
}
