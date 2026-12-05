import { AsyncLocalStorage } from 'node:async_hooks';

/**
 * Design time-to-first-line on zo.fyi, 2026-12-05.
 * Seven composed wedge cards. Client clock from the `designing` event to the first `node`.
 * Sorted: 793, 850, 894, 894, 896, 921, 990. The middle value is 894.
 * Each model call in a fixture replay waits this long, then returns the recorded body.
 */
export const MODEL_TTFT_P50_MS = 894;

const flag = new AsyncLocalStorage<boolean>();

/** True only inside a preview ask that opted into the replay. */
export function modelFixtureActive(): boolean {
  return flag.getStore() === true;
}

export function withModelFixture<T>(on: boolean, run: () => Promise<T>): Promise<T> {
  return flag.run(on, run);
}

/** One recorded JSON body. Understand, source check, and review all accept it and do not start another search. */
export const RECORDED_MODEL_JSON = {
  intent: 'The price they asked for',
  queries: [] as string[],
  freshness: 'any',
  enough: true,
  query: '',
  verdict: 'ok',
};

/**
 * Recorded design lines. The text has no figure, so grounding keeps it.
 * The text node is first: that is the first card.
 */
export const RECORDED_MODEL_LINES = [
  '{"type":"text","text":"The recorded answer uses the sources already fetched.","size":"lg"}',
  '{"title":"Recorded answer","icon":"tag"}',
  '{"type":"citations","refs":[1]}',
  '{"followups":["What period is that price","Who publishes this price"]}',
];

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function replayModelJson<T>(): Promise<T> {
  await sleep(MODEL_TTFT_P50_MS);
  return RECORDED_MODEL_JSON as T;
}

export async function replayModelLines(onLine: (line: string) => void): Promise<string> {
  await sleep(MODEL_TTFT_P50_MS);
  for (const line of RECORDED_MODEL_LINES) onLine(line);
  return 'fixture';
}

/** Preview host only. zo.fyi and the production pages host never match. */
export function fixtureReplayRequested(request: Request): boolean {
  if (request.headers.get('x-zo-model-fixture') !== '1') return false;
  const host = new URL(request.url).hostname;
  return host.endsWith('.zo2.pages.dev') && host !== 'zo2.pages.dev';
}
