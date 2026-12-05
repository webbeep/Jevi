import { canSpend, charge, charsToTokens, estimateNeurons, neuronsFromResponse, workersAiAffordable } from './aiBudget.ts';
import { isQuotaError, markWorkersAiQuota, workersAiQuotaDown } from './aiQuota.ts';
import { modelFixtureActive, replayModelJson, replayModelLines } from './modelFixture.ts';
import type { Env } from './util';

/**
 * Chat-completion providers, tried in order until one answers. DeepSeek is the
 * first choice; every other provider is used only when its key is set (Workers AI
 * only when the AI binding exists). LLM_ORDER (comma-separated ids) overrides the
 * order and can leave providers out.
 */
interface ProviderDef {
  id: string;
  label: string;
  keyVar: string;
  baseVar: string;
  modelVar: string;
  base: string;
  model: string;
  /** Extra request fields for this provider, e.g. how much hidden reasoning to allow. */
  extra?: (think: boolean, model: string) => Record<string, unknown>;
}

const DEFS: ProviderDef[] = [
  {
    id: 'deepseek', label: 'DeepSeek', keyVar: 'DEEPSEEK_API_KEY', baseVar: 'DEEPSEEK_BASE_URL', modelVar: 'DEEPSEEK_MODEL',
    base: 'https://api.deepseek.com', model: 'deepseek-flash',
    extra: (think) => ({ thinking: { type: think ? 'enabled' : 'disabled' } }),
  },
  {
    id: 'gemini', label: 'Gemini', keyVar: 'GEMINI_API_KEY', baseVar: 'GEMINI_BASE_URL', modelVar: 'GEMINI_MODEL',
    base: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.5-flash',
    extra: (think) => ({ reasoning_effort: think ? 'medium' : 'none' }),
  },
  {
    id: 'groq', label: 'Groq', keyVar: 'GROQ_API_KEY', baseVar: 'GROQ_BASE_URL', modelVar: 'GROQ_MODEL',
    base: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-120b',
    extra: (think, model) => (model.includes('gpt-oss') ? { reasoning_effort: think ? 'medium' : 'low' } : {}),
  },
  { id: 'openrouter', label: 'OpenRouter', keyVar: 'OPENROUTER_API_KEY', baseVar: 'OPENROUTER_BASE_URL', modelVar: 'OPENROUTER_MODEL', base: 'https://openrouter.ai/api/v1', model: 'openrouter/free' },
  { id: 'mistral', label: 'Mistral', keyVar: 'MISTRAL_API_KEY', baseVar: 'MISTRAL_BASE_URL', modelVar: 'MISTRAL_MODEL', base: 'https://api.mistral.ai/v1', model: 'mistral-small-latest' },
  { id: 'openai', label: 'OpenAI', keyVar: 'OPENAI_API_KEY', baseVar: 'OPENAI_BASE_URL', modelVar: 'OPENAI_MODEL', base: 'https://api.openai.com/v1', model: 'gpt-4.1-mini' },
  { id: 'anthropic', label: 'Claude', keyVar: 'ANTHROPIC_API_KEY', baseVar: 'ANTHROPIC_BASE_URL', modelVar: 'ANTHROPIC_MODEL', base: 'https://api.anthropic.com/v1', model: 'claude-haiku-4-5' },
  /** Any other OpenAI-compatible endpoint. */
  { id: 'custom', label: 'Custom', keyVar: 'LLM_API_KEY', baseVar: 'LLM_BASE_URL', modelVar: 'LLM_MODEL', base: '', model: '' },
];

const WORKERS_AI = { id: 'workers-ai', label: 'Workers AI', model: '@cf/meta/llama-3.1-8b-instruct-fast' };
const WORKERS_AI_DEFAULT_CHARS = 4000;

/** Keep the head (sources, most relevant first) and the tail (TASK + QUERY) inside `cap`. */
export function trimForWorkersAi(user: string, cap: number): string {
  if (user.length <= cap) return user;
  const tail = user.slice(-Math.min(1600, Math.floor(cap * 0.4)));
  const head = user.slice(0, cap - tail.length - 3);
  return `${head}\n…\n${tail}`;
}

function workersAiMaxChars(env: Env): number {
  const n = Number(env.WORKERS_AI_MAX_CHARS);
  return Number.isFinite(n) && n >= 1000 ? n : WORKERS_AI_DEFAULT_CHARS;
}

interface WorkersAiBinding {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

type Provider =
  | { kind: 'http'; id: string; label: string; base: string; key: string; model: string; extra: ProviderDef['extra'] }
  | { kind: 'binding'; id: string; label: string; ai: WorkersAiBinding; model: string; maxChars: number };

function providers(env: Env): Provider[] {
  const all: Provider[] = DEFS.flatMap((d): Provider[] => {
    const key = env[d.keyVar];
    const base = env[d.baseVar] || d.base;
    const model = env[d.modelVar] || d.model;
    return key && base && model ? [{ kind: 'http', id: d.id, label: d.label, base: base.replace(/\/$/, ''), key, model, extra: d.extra }] : [];
  });
  const ai = (env as Record<string, unknown>).AI as WorkersAiBinding | undefined;
  if (ai && typeof ai.run === 'function' && env.WORKERS_AI !== 'off' && !workersAiQuotaDown()) {
    all.push({ kind: 'binding', id: WORKERS_AI.id, label: WORKERS_AI.label, ai, model: env.WORKERS_AI_MODEL || WORKERS_AI.model, maxChars: workersAiMaxChars(env) });
  }
  const order = env.LLM_ORDER?.split(',').map((s) => s.trim()).filter(Boolean);
  if (!order?.length) return all;
  return order.flatMap((id) => all.filter((p) => p.id === id));
}

export function hasLlm(env: Env): boolean {
  return modelFixtureActive() || providers(env).length > 0;
}

export function llmNames(env: Env): string[] {
  return providers(env).map((p) => p.label);
}

/** Providers that just failed are skipped for a while instead of making every request wait on them again. */
const downUntil = new Map<string, number>();
const isDown = (p: Provider) => (downUntil.get(p.id) ?? 0) > Date.now();
const markDown = (p: Provider, ms: number) => downUntil.set(p.id, Date.now() + ms);

class ProviderError extends Error {
  readonly cooldownMs: number;
  constructor(message: string, cooldownMs: number) {
    super(message);
    this.cooldownMs = cooldownMs;
  }
}

/** Waits `firstByteMs` for the response headers, then up to `totalMs` for the whole answer. */
async function post(p: Extract<Provider, { kind: 'http' }>, body: Record<string, unknown>, firstByteMs: number, totalMs: number): Promise<Response> {
  const controller = new AbortController();
  const headerTimer = setTimeout(() => controller.abort(new Error(`${p.label} did not answer in ${firstByteMs / 1000}s`)), firstByteMs);
  const totalTimer = setTimeout(() => controller.abort(new Error(`${p.label} timed out`)), totalMs);
  try {
    const res = await fetch(`${p.base}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${p.key}`, 'Content-Type': 'application/json', ...(p.id === 'anthropic' ? { 'x-api-key': p.key, 'anthropic-version': '2023-06-01' } : {}) },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    clearTimeout(headerTimer);
    if (!res.ok) {
      const detail = (await res.text()).slice(0, 200);
      // Bad keys and exhausted quotas stay out longer than a hiccup.
      const cooldown = res.status === 401 || res.status === 403 ? 600_000 : res.status === 429 ? 60_000 : res.status >= 500 ? 45_000 : 0;
      throw new ProviderError(`${p.label} HTTP ${res.status}: ${detail}`, cooldown);
    }
    return res;
  } catch (err) {
    clearTimeout(headerTimer);
    clearTimeout(totalTimer);
    if (err instanceof ProviderError) throw err;
    const msg = err instanceof Error ? err.message : String(err);
    throw new ProviderError(msg, localFailure(msg) ? 0 : 45_000);
  }
}

/** Errors from this request's own limits say nothing about the provider, so they must not bench it for everyone. */
const localFailure = (msg: string) => /too many subrequests/i.test(msg);

/** Workers AI calls have no built-in deadline; one stuck call must not hold the stream open. */
function deadline<T>(work: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new ProviderError(`${label} timed out`, 45_000)), ms);
  });
  return Promise.race([work, timeout]).finally(() => clearTimeout(timer));
}

function messages(system: string, user: string) {
  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}

const stripFences = (s: string) => s.trim().replace(/^```(?:json)?\s*|\s*```$/g, '');

/** First JSON object in a reply, for models that wrap it in prose. */
function parseObject<T>(text: string): T {
  const s = stripFences(text);
  try {
    return JSON.parse(s) as T;
  } catch {
    const start = s.indexOf('{');
    const end = s.lastIndexOf('}');
    if (start >= 0 && end > start) return JSON.parse(s.slice(start, end + 1)) as T;
    throw new Error('Reply was not JSON');
  }
}

function budgetRefusal(): ProviderError {
  return new ProviderError(workersAiQuotaDown() ? '4006: daily neuron cap' : 'Workers AI budget unavailable', workersAiQuotaDown() ? 86_400_000 : 30_000);
}

/** Reserves the worst-case neuron cost. Null means do not call the model. */
async function reserveWorkersAi(env: Env, model: string, inChars: number, maxOut: number): Promise<number | null> {
  const est = estimateNeurons(model, charsToTokens(inChars), maxOut);
  if (!(await canSpend(env, est))) return null;
  return est;
}

async function jsonFrom<T>(env: Env, p: Provider, system: string, user: string, maxTokens: number): Promise<T> {
  switch (p.kind) {
    case 'http': {
      const deepseek = p.id === 'deepseek';
      const res = await post(p, {
        model: p.model,
        messages: messages(system, user),
        max_tokens: deepseek ? maxTokens : maxTokens + 1500,
        temperature: 0.4,
        response_format: { type: 'json_object' },
        stream: false,
        ...p.extra?.(false, p.model),
      }, 15_000, 40_000);
      const data = (await deadline(res.json(), 15_000, p.label)) as { choices?: { message?: { content?: string } }[] };
      return parseObject<T>(data.choices?.[0]?.message?.content ?? '');
    }
    case 'binding': {
      const userTrim = trimForWorkersAi(user, p.maxChars);
      const maxOut = Math.min(maxTokens + 500, 1500);
      const est = await reserveWorkersAi(env, p.model, system.length + userTrim.length, maxOut);
      if (est === null) throw budgetRefusal();
      let hold = est;
      try {
        const out = (await deadline(p.ai.run(p.model, { messages: messages(system, userTrim), max_tokens: maxOut, temperature: 0.4 }), 25_000, p.label)) as { response?: unknown };
        charge(env, neuronsFromResponse(p.model, out, est), hold);
        hold = 0;
        return typeof out.response === 'object' && out.response ? (out.response as T) : parseObject<T>(String(out.response ?? ''));
      } catch (err) {
        if (hold) charge(env, hold, hold);
        throw err;
      }
    }
    default: {
      const unreachable: never = p;
      return unreachable;
    }
  }
}

const CONTENT_DELTA = '"delta":{"content":"';

/**
 * The text of a frame whose delta is exactly `{"content":"…"}`, the shape of almost every token frame.
 * Reads just that JSON string instead of parsing the whole frame. Anything else (role or reasoning
 * deltas, Workers AI `response`, odd layouts) returns undefined and takes the full JSON.parse path.
 * The needle cannot occur inside a JSON string value, where quotes are escaped.
 */
export function contentDelta(data: string): string | undefined {
  const at = data.indexOf(CONTENT_DELTA);
  if (at < 0 || data.charCodeAt(0) !== 123 || data.charCodeAt(data.length - 1) !== 125) return undefined;
  const open = at + CONTENT_DELTA.length - 1;
  for (let i = open + 1; ; ) {
    const q = data.indexOf('"', i);
    if (q < 0) return undefined;
    let slashes = 0;
    while (data.charCodeAt(q - 1 - slashes) === 92) slashes++;
    if (slashes % 2 === 0) {
      if (data.charCodeAt(q + 1) !== 125) return undefined;
      // Without escapes or control characters the JSON string is its own text.
      const raw = data.slice(open + 1, q);
      if (!/[\\\u0000-\u001f]/.test(raw)) return raw;
      try {
        return JSON.parse(data.slice(open, q + 1)) as string;
      } catch {
        return undefined;
      }
    }
    i = q + 1;
  }
}

/** Parses an SSE body into text deltas; `onReasoning` fires on hidden-reasoning deltas. */
async function readSse(body: ReadableStream<Uint8Array>, onText: (t: string) => void, onReasoning: () => void, signal?: AbortSignal): Promise<void> {
  // Decoding in place instead of piping through a TextDecoderStream saves a stream hop per network chunk.
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const stopped = new Error('answer stream stopped');
  let rejectRead: ((err: Error) => void) | undefined;
  const onAbort = () => {
    rejectRead?.(stopped);
    reader.cancel().catch(() => undefined);
  };
  signal?.addEventListener('abort', onAbort, { once: true });
  let buf = '';
  const take = (value: string) => {
    buf += value;
    let events: string[];
    if (buf.includes('\r')) {
      events = buf.split(/\r?\n\r?\n/);
      buf = events.pop() ?? '';
    } else {
      // Same events as the split above when there is no \r, without the regex.
      events = [];
      let from = 0;
      for (let end = buf.indexOf('\n\n'); end >= 0; end = buf.indexOf('\n\n', from)) {
        events.push(buf.slice(from, end));
        from = end + 2;
      }
      buf = buf.slice(from);
    }
    for (const event of events) {
      // One-line `data: {...}` events (nearly all) skip the multiline regex; the result is the same string.
      const data = (event.startsWith('data: ') && !/[\r\n]/.test(event) ? event.slice(6) : event.replace(/^data:\s*/gm, '')).trim();
      if (!data || data === '[DONE]') continue;
      const fast = contentDelta(data);
      if (fast !== undefined) {
        if (fast) onText(fast);
        continue;
      }
      try {
        const obj = JSON.parse(data) as { response?: string; choices?: { delta?: { content?: string; reasoning_content?: string; reasoning?: string } }[] };
        const delta = obj.choices?.[0]?.delta;
        if (delta?.reasoning_content || delta?.reasoning) onReasoning();
        const text = delta?.content ?? obj.response;
        if (text) onText(text);
      } catch {
        // keep-alive or partial frame
      }
    }
  };
  try {
  if (signal?.aborted) throw stopped;
  for (;;) {
    const pending = reader.read();
    const { value, done } = await new Promise<ReadableStreamReadResult<Uint8Array>>((resolve, reject) => {
      rejectRead = reject;
      pending.then(resolve, reject);
    });
    if (done) {
      const tail = decoder.decode();
      if (tail) take(tail);
      break;
    }
    const text = decoder.decode(value, { stream: true });
    if (text) take(text);
  }
  } finally {
    signal?.removeEventListener('abort', onAbort);
    reader.cancel().catch(() => undefined);
  }
}

async function streamFrom(env: Env, p: Provider, system: string, user: string, maxTokens: number, think: boolean, onText: (t: string) => void, onReasoning: () => void, budgetMs = 60_000): Promise<void> {
  switch (p.kind) {
    case 'http': {
      const deepseek = p.id === 'deepseek';
      const total = Math.max(2000, Math.min(60_000, budgetMs));
      const res = await post(p, {
        model: p.model,
        messages: messages(system, user),
        max_tokens: think ? maxTokens + 4000 : deepseek ? maxTokens : maxTokens + 1500,
        ...(think ? {} : { temperature: 0.4 }),
        stream: true,
        ...p.extra?.(think, p.model),
      }, Math.min(think ? 30_000 : 12_000, total), total);
      if (!res.body) throw new ProviderError(`${p.label} sent no body`, 45_000);
      // Aborting the fetch does not always end reader.read(). The signal ends the read in the open.
      return readSse(res.body, onText, onReasoning, AbortSignal.timeout(total));
    }
    case 'binding': {
      const userTrim = trimForWorkersAi(user, p.maxChars);
      const maxOut = Math.min(maxTokens + 500, 1500);
      const est = await reserveWorkersAi(env, p.model, system.length + userTrim.length, maxOut);
      if (est === null) throw budgetRefusal();
      let hold = est;
      try {
        const out = await deadline(p.ai.run(p.model, { messages: messages(system, userTrim), max_tokens: maxOut, temperature: 0.4, stream: true }), 15_000, p.label);
        // A stream has no usage object; charge the pre-call ceiling (input chars/4 + max_tokens).
        const billed = out instanceof ReadableStream ? est : neuronsFromResponse(p.model, out, est);
        charge(env, billed, hold);
        hold = 0;
        if (out instanceof ReadableStream) return deadline(readSse(out as ReadableStream<Uint8Array>, onText, onReasoning), 60_000, p.label);
        onText(String((out as { response?: unknown }).response ?? ''));
        return;
      } catch (err) {
        if (hold) charge(env, hold, hold);
        throw err;
      }
    }
    default: {
      const unreachable: never = p;
      return unreachable;
    }
  }
}

function fail(p: Provider, err: unknown) {
  const message = `${err instanceof Error ? err.message : ''} ${String(err)}`;
  if (p.kind === 'binding' && isQuotaError(message)) markWorkersAiQuota();
  const cooldown = err instanceof ProviderError ? err.cooldownMs : localFailure(message) ? 0 : 30_000;
  if (cooldown) markDown(p, cooldown);
  console.error(`LLM ${p.label} failed`, err instanceof Error ? err.message : err);
}

/**
 * Healthy providers first. Workers AI is left out when another call does not fit
 * under the neuron cap, so a funded HTTP provider answers instead of a budget refusal.
 * If every remaining provider is cooling down, try them all anyway rather than give up.
 */
async function candidates(env: Env): Promise<Provider[]> {
  let all = providers(env);
  if (all.some((p) => p.kind === 'binding') && !(await workersAiAffordable(env, 40))) {
    all = all.filter((p) => p.kind !== 'binding');
  }
  if (!all.length) throw new Error('No language model configured: set DEEPSEEK_API_KEY or another provider key');
  const up = all.filter((p) => !isDown(p));
  return up.length ? up : all;
}

/** One JSON object from the first provider that answers. Returns the provider's label alongside. */
export async function llmJson<T>(env: Env, system: string, user: string, maxTokens = 1400): Promise<T> {
  if (modelFixtureActive()) return replayModelJson<T>();
  let last: unknown;
  for (const p of await candidates(env)) {
    try {
      return await jsonFrom<T>(env, p, system, user, maxTokens);
    } catch (err) {
      fail(p, err);
      last = err;
    }
  }
  throw last instanceof Error ? last : new Error(String(last));
}

/**
 * Streams the completion and calls `onLine` for every complete output line as soon as it is written.
 * Falls back to the next provider only if nothing has been written yet, so a card never gets two
 * half-answers. Resolves with the label of the provider that answered.
 */
export async function llmLines(
  env: Env,
  system: string,
  user: string,
  maxTokens: number,
  onLine: (line: string) => void,
  opts: { think?: boolean; onThinking?: () => void; deadlineMs?: number } = {},
): Promise<string> {
  if (modelFixtureActive()) return replayModelLines(onLine);
  let last: unknown;
  // A stuck provider must not be retried until the card has waited for minutes.
  const deadline = opts.deadlineMs ?? 25_000;
  const started = Date.now();
  for (const p of await candidates(env)) {
    const remain = deadline - (Date.now() - started);
    if (remain < 2000) {
      last = new Error('answer timed out');
      break;
    }
    let text = '';
    let wrote = false;
    let thinking = false;
    const flush = (final: boolean) => {
      const lines = text.split('\n');
      text = final ? '' : lines.pop() ?? '';
      for (const line of lines) {
        if (!line.trim()) continue;
        wrote = true;
        onLine(line.trim());
      }
    };
    try {
      await streamFrom(env, p, system, user, maxTokens, !!opts.think, (t) => {
        text += t;
        // `text` holds no newline between flushes, so a delta without one cannot finish a line.
        // Skipping the split here keeps a long line from being re-split on every token (quadratic CPU).
        if (t.includes('\n')) flush(false);
      }, () => {
        if (thinking) return;
        thinking = true;
        opts.onThinking?.();
      }, remain);
      flush(true);
      if (!wrote) throw new ProviderError(`${p.label} returned nothing`, 0);
      return p.label;
    } catch (err) {
      fail(p, err);
      if (wrote) throw err;
      last = err;
    }
  }
  throw last instanceof Error ? last : new Error(String(last));
}
