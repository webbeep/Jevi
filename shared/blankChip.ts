import type { AnswerCard, CardNode } from './card';

/** A cell the card already shows as empty. "None" and "N/A" stay: they are answers. */
const HOLE = /^(?:not (?:yet )?(?:stated|reported|listed|found|detailed|given|provided|specified|mentioned)(?: in (?:the |these )?(?:sources|results))?|not in (?:the |these )?sources|unavailable|unknown|no data)\.?$/i;
const LIFE = /\bbattery[\s-]+life\b|\bendurance\b|\bruntime\b|\bplayback\b/i;
const HOURS = /\d+(?:\.\d+)?\s*hours?\b/i;

interface Hit {
  rank: number;
  question: string;
}

function bare(text: string): string {
  return text.replace(/\[\d+\]/g, ' ').replace(/\s+/g, ' ').trim();
}

function hollow(text: string): boolean {
  return !bare(text).replace(/[\s·•|,.;:()\-–—″"°%$€£¥~]+/g, '');
}

function hole(text: string): boolean {
  const value = bare(text);
  return !value || hollow(value) || HOLE.test(value);
}

function measured(text: string): boolean {
  return /\d/.test(bare(text));
}

function lowerFirst(text: string): string {
  return /^[A-Z][a-z]/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text;
}

function ask(lead: string, thing: string): string {
  const who = bare(lead);
  const what = bare(thing);
  if (!what) return '';
  const named = who && who.toLowerCase() !== what.toLowerCase() && !what.toLowerCase().includes(who.toLowerCase());
  const body = named ? `${who} ${lowerFirst(what)}` : lowerFirst(what);
  return `What is the ${body}?`;
}

function push(hits: Hit[], rank: number, question: string): void {
  const text = question.replace(/\s+/g, ' ').trim();
  if (text) hits.push({ rank, question: text });
}

function walk(node: CardNode, hits: Hit[], topic: string, seen: { filled: boolean }): void {
  if (node.type === 'table') {
    node.rows.forEach((row) => {
      const label = bare(row[0] ?? '');
      if (!label) return;
      const cells = row.slice(1);
      const life = LIFE.test(label);
      const anyHours = cells.some((cell) => HOURS.test(bare(cell)));
      const anyMeasure = cells.some((cell) => measured(cell) && !hole(cell));
      cells.forEach((cell, index) => {
        const side = bare(node.columns[index + 1] ?? '');
        if (life && !HOURS.test(bare(cell)) && !anyHours && !measured(cell)) {
          seen.filled = seen.filled || cells.some((other) => !hole(other));
          push(hits, 0, ask(side || topic, label));
          return;
        }
        if (hole(cell)) {
          push(hits, 2, ask(side || topic, label));
          return;
        }
        seen.filled = true;
        if (!measured(cell) && anyMeasure) push(hits, 1, ask(side || topic, label));
      });
    });
    return;
  }
  if (node.type === 'steps') {
    const instruction = (title: string) => bare(title).split(/\s+/).length >= 6;
    const detailed = node.items.some((item) => (item.detail && !hole(item.detail)) || instruction(item.title));
    if (detailed) seen.filled = true;
    node.items.forEach((item) => {
      const title = bare(item.title);
      // A title that already states the instruction is the step. A one-word label with no detail is the hole.
      if (!title || instruction(title) || !detailed || (item.detail && !hole(item.detail))) return;
      const where = topic ? ` of ${topic}` : '';
      push(hits, 3, `What happens during the ${lowerFirst(title)} step${where}?`);
    });
    return;
  }
  if (node.type === 'tile' || node.type === 'stat') {
    const value = node.type === 'tile' ? (node.value ?? '') : node.value;
    const pictured = node.type === 'tile' && !!(node.imageSrc || node.imageRef != null);
    if (pictured || (value && !hole(value))) {
      seen.filled = true;
      return;
    }
    push(hits, 4, ask(topic, node.label));
    return;
  }
  if (node.type === 'keyvalue') {
    node.items.forEach((item) => {
      if (!hole(item.value)) {
        seen.filled = true;
        return;
      }
      push(hits, 4, ask(topic, item.label));
    });
    return;
  }
  if (node.type === 'profile' && node.facts) {
    if (node.name) seen.filled = true;
    node.facts.forEach((fact) => {
      if (!hole(fact.value)) {
        seen.filled = true;
        return;
      }
      push(hits, 4, ask(node.name || topic, fact.label));
    });
    return;
  }
  if (node.type === 'tabs') {
    node.tabs.forEach((tab) => tab.children.forEach((child) => walk(child, hits, topic, seen)));
    return;
  }
  if ('children' in node && Array.isArray(node.children)) {
    node.children.forEach((child) => walk(child, hits, topic, seen));
  }
}

function norm(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * One follow-up for a blank still on a finished card. Undefined when the card has no hole,
 * or when the hole is the whole card.
 */
export function blankChip(card: AnswerCard): string | undefined {
  const topic = bare((card.title ?? '').replace(/[?]+$/g, ''));
  const hits: Hit[] = [];
  const seen = { filled: false };
  for (const node of card.body) walk(node, hits, topic, seen);
  if (!seen.filled) return undefined;
  hits.sort((a, b) => a.rank - b.rank);
  return hits[0]?.question;
}

/** True when this follow-up is exactly the one blank chip for a card in the request. */
export function isBlankChipFollowup(body: unknown): boolean {
  if (!body || typeof body !== 'object') return false;
  const rec = body as { kind?: unknown; question?: unknown; original?: unknown; from?: unknown; cards?: unknown };
  if (rec.kind !== 'followup' || typeof rec.question !== 'string') return false;
  const cards = Array.isArray(rec.cards) ? rec.cards : [];
  const from = typeof rec.from === 'number' ? rec.from : undefined;
  const picked = cards.find((item) => {
    if (!item || typeof item !== 'object') return false;
    const row = item as { id?: unknown; card?: unknown };
    return row.id === from && !!row.card;
  }) ?? [...cards].reverse().find((item) => !!item && typeof item === 'object' && !!(item as { card?: unknown }).card);
  const card = picked && typeof picked === 'object' ? (picked as { card?: AnswerCard }).card : undefined;
  if (!card || !Array.isArray(card.body)) return false;
  const chip = blankChip(card);
  return !!chip && norm(chip) === norm(rec.question);
}
