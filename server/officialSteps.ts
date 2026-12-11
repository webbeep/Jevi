/**
 * Steps for "how to cancel / change / change a setting" come from the vendor's
 * or the device maker's help page. A step is shown only when that page states it.
 * Platform tabs are the page's own headings, not a set of platforms we assume.
 */

import type { CardNode } from '../shared/card';
import { vendorsNamed, type VendorPage } from './vendorCatalog';
import { BROWSER_UA } from './pages';

export type Platform = 'Web' | 'iOS' | 'Android' | 'Store' | 'Windows' | 'Mac' | 'Linux' | 'ChromeOS';

interface Named {
  name: string;
  hosts: string[];
}

const MAKERS: { name: string; names: string[]; hosts: string[] }[] = [
  { name: 'Apple', names: ['iPhone', 'iPad', 'iOS', 'Mac', 'Apple Watch', 'Apple'], hosts: ['apple.com'] },
  { name: 'Google', names: ['Android', 'Chrome', 'Pixel'], hosts: ['support.google.com', 'android.com'] },
  { name: 'Microsoft', names: ['Windows'], hosts: ['support.microsoft.com'] },
  { name: 'Samsung', names: ['Samsung', 'Galaxy'], hosts: ['samsung.com'] },
];

const ACCOUNT = /\b(?:cancel(?:lation)?|downgrade|pause|unpause|refund|unsubscribe|change (?:your |the )?(?:plan|subscription|membership)|delete (?:my |your )?account)\b/i;
const SETTING = /\b(?:turn (?:on|off)|enable|disable|switch (?:on|off)|notification|dark mode|location|password|do not disturb|focus|cache|receipts?|permission|uninstall|default browser|search engine)\b/i;
const PROCEDURE = /\b(?:cancel|cancellation|downgrade|pause|refund|unsubscribe|subscription|membership|notification|dark mode|location|password|disturb|focus|cache|browser|receipt|setting|permission|uninstall)\b/i;
const VERB = /\b(?:go to|tap|click|open|select|choose|swipe|scroll|press|toggle|turn|enable|disable|sign in|log in|visit|navigate|under|read|enter|type|confirm|find|review|see)\b/i;
const STEPISH = VERB;

/** An instruction can name where it happens ("From the Overview tab, select") before the verb. */
function leads(text: string): boolean {
  const at = text.search(VERB);
  if (at < 0) return false;
  const prefix = text.slice(0, at).trim();
  if (!prefix) return true;
  if (/[.?!]/.test(prefix)) return false;
  return prefix.split(/\s+/).length <= 8;
}
const NAV = /\b(?:related articles|need more help|recommended topics|privacy policy|cookie policy|all rights reserved|sign up for free|help center home)\b/i;
const STOP_HEADING = /\b(?:related|need more help|recommended|footer|was this helpful)\b/i;

const PLATFORM: { id: Platform; re: RegExp }[] = [
  { id: 'Store', re: /\b(?:app store|google play|play store|store[- ]billed|subscribed (?:on|through)|billed through)\b/i },
  { id: 'iOS', re: /\b(?:\bios\b|iphone|ipad)\b/i },
  { id: 'Android', re: /\bandroid\b/i },
  { id: 'Windows', re: /\bwindows\b/i },
  { id: 'Mac', re: /\b(?:\bmac\b|macos)\b/i },
  { id: 'Linux', re: /\blinux\b/i },
  { id: 'ChromeOS', re: /\b(?:chromebook|chromeos|chrome os)\b/i },
  { id: 'Web', re: /\b(?:on the web|in a browser|on your computer|on a computer|desktop site|on the website)\b/i },
];

export function isOfficialHow(query: string): boolean {
  const s = query.trim();
  if (!s || /\bhow\s+(?:tall|high|long|much|many|old|far)\b/i.test(s)) return false;
  if (!/\b(?:how to|how do i|how can i|how do you|steps?\s+(?:to|for)|what are the steps)\b/i.test(s)) return false;
  return ACCOUNT.test(s) || SETTING.test(s);
}

function helpHosts(vendor: VendorPage): string[] {
  const hosts = [...vendor.hosts];
  const google = vendor.hosts.some((host) => host === 'youtube.com' || host === 'google.com' || host.endsWith('.google.com'));
  if (google && !hosts.includes('support.google.com')) hosts.push('support.google.com');
  return hosts;
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

function matchesHosts(url: string, hosts: readonly string[]): boolean {
  const host = hostOf(url);
  if (!host) return false;
  return hosts.some((item) => host === item || host.endsWith(`.${item}`));
}

/** The product or device the question names, and the hosts that count as its help site. */
export function namedHelp(query: string): Named | undefined {
  const vendor = vendorsNamed(query)[0];
  if (vendor) return { name: vendor.names[0] ?? vendor.id, hosts: helpHosts(vendor) };
  const lower = query.toLowerCase();
  for (const maker of MAKERS) {
    const hit = maker.names.find((name) => new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lower));
    if (hit) return { name: maker.name, hosts: maker.hosts };
  }
  return undefined;
}

/** A page about a more specific product (Dropbox Sign, a fax add-on) is not the product the question named. */
function productPenalty(query: string, blob: string): number {
  const name = namedHelp(query)?.name;
  if (!name) return 0;
  const q = query.toLowerCase();
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const hard = blob.match(new RegExp(`\\b${escaped}[\\s-]+(sign|fax|marketplace|plugin)\\b`, 'i'));
  if (hard && !q.includes(hard[1]!.toLowerCase())) return 8;
  if (name.toLowerCase() === 'dropbox' && /hellosign/i.test(blob) && !/hellosign/i.test(q)) return 8;
  const soft = blob.match(new RegExp(`\\b${escaped}[\\s-]+(family)\\b`, 'i'));
  if (soft && !q.includes(soft[1]!.toLowerCase())) return 2;
  return 0;
}

function resultScore(query: string, row: { url: string; title?: string }): number | undefined {
  const named = namedHelp(query);
  if (!named || !matchesHosts(row.url, named.hosts)) return undefined;
  const host = hostOf(row.url);
  const vendor = vendorsNamed(query)[0];
  // YouTube's procedure lives on its own help center, not another Google product and not the marketing page.
  if (vendor?.hosts.includes('youtube.com') && host === 'support.google.com' && !/\/youtube\//i.test(row.url)) return undefined;
  let score = 3;
  const blob = `${row.title ?? ''} ${row.url}`;
  if (PROCEDURE.test(blob)) score += 2;
  const focus = focusRe(query);
  if (focus?.test(blob)) score += 3;
  const helpish = /^(?:help|support|docs)\./.test(host) || /\/help\//.test(row.url);
  if (helpish) score += 2;
  else score -= 2;
  if (vendor?.hosts.includes('youtube.com') && (host === 'youtube.com' || host.endsWith('.youtube.com')) && !/\/help\//.test(row.url)) score -= 3;
  if (/community|forum|discuss/.test(host) || host.startsWith('answers.')) return undefined;
  if (/\/blob\//.test(row.url)) score -= 3;
  score -= productPenalty(query, blob);
  return score;
}

/** True when this result is allowed to supply the procedure. */
export function acceptableHelp(query: string, row: { url: string; title?: string }): boolean {
  const score = resultScore(query, row);
  return score !== undefined && score >= 3;
}

/** Official-site results, best first. A forum thread or a source file ranks below the help article. */
export function rankedOfficial(
  query: string,
  results: readonly { url: string; title?: string }[],
): number[] {
  const ranked: { n: number; score: number }[] = [];
  results.forEach((row, index) => {
    const score = resultScore(query, row);
    if (score !== undefined && score >= 3) ranked.push({ n: index + 1, score });
  });
  ranked.sort((a, b) => b.score - a.score);
  return ranked.map((item) => item.n);
}

export function pickOfficialResult(
  query: string,
  results: readonly { url: string; title?: string }[],
): number | undefined {
  return rankedOfficial(query, results)[0];
}

function collapse(value: string): string {
  return value
    .replace(/[\u200b\u200c\u200d\ufeff]/g, '')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\s+([.,;:)])/g, '$1')
    .trim();
}

/** Words the question is about, exact one first. A cancel question can use a downgrade heading when that is the page's name for it. */
function focusRes(query: string): RegExp[] {
  const rules: [RegExp, RegExp[]][] = [
    [/\bcancel/i, [/\bcancel/i, /\bdowngrade/i]],
    [/\bdowngrade/i, [/\bdowngrade/i]],
    [/\bpause\b/i, [/\bpause\b/i]],
    [/\brefund/i, [/\brefund/i]],
    [/\bnotification/i, [/\bnotification/i]],
    [/\bdark mode/i, [/\bdark/i]],
    [/\b(?:do not disturb|focus)\b/i, [/\b(?:disturb|focus)\b/i]],
    [/\blocation/i, [/\blocation/i]],
    [/\bpassword/i, [/\bpassword/i]],
    [/\bcache/i, [/\bcache/i]],
    [/\bdefault browser/i, [/\b(?:default|browser)\b/i]],
    [/\bsearch engine/i, [/\bsearch engine/i]],
    [/\buninstall/i, [/\buninstall|remove app|delete app/i]],
  ];
  return rules.find(([ask]) => ask.test(query))?.[1] ?? [];
}

function focusRe(query: string): RegExp | undefined {
  return focusRes(query)[0];
}

type AskedKind = 'off' | 'on' | 'change' | 'cancel' | 'pause';

/** The verb the question asks for. Turn off is not the same request as turn on. */
function askedKind(query: string): AskedKind | undefined {
  if (/\b(?:turn off|switch off|disable|shut off)\b/i.test(query)) return 'off';
  if (/\b(?:turn on|switch on|enable)\b/i.test(query)) return 'on';
  if (/\b(?:change|adjust|configure)\b/i.test(query) && /\b(?:setting|notification)\b/i.test(query)) return 'change';
  if (/\bcancel/i.test(query)) return 'cancel';
  if (/\bpause\b/i.test(query)) return 'pause';
  return undefined;
}

function opensCenter(step: string): boolean {
  return /clock|notification bell|windows key|swipe from the side|notification button/i.test(step) && !/\bsettings\b/i.test(step);
}

/** The steps do the thing the question asked. Dismiss, snooze, and opening the center do not. */
export function stepsPerform(query: string, steps: readonly string[]): boolean {
  const kind = askedKind(query);
  if (!kind) return true;
  const text = steps.join('\n');
  if (kind === 'off') return /\b(?:turn(?:\s+\w+){0,8}\s+off|switch(?:es|ed)? off|disable[sd]?)\b/i.test(text);
  if (kind === 'on') return /\b(?:turn(?:\s+\w+){0,8}\s+on|switch(?:es|ed)? on|enable[sd]?|select dark|tap .{0,48}do not disturb)\b/i.test(text);
  if (kind === 'change') {
    if (steps.length > 0 && steps.every(opensCenter)) return false;
    return /\bsettings\b/i.test(text) && /\b(?:toggle|turn|select|enable|disable|on or off)\b/i.test(text);
  }
  if (kind === 'cancel') return /\b(?:cancel|downgrade|finish cancellation)\b/i.test(text);
  if (kind === 'pause') return /\bpause\b/i.test(text);
  return true;
}

function distractor(query: string, steps: readonly string[]): boolean {
  const kind = askedKind(query);
  if (kind !== 'off' && kind !== 'change') return false;
  if (stepsPerform(query, steps)) return false;
  const text = steps.join('\n');
  return /\b(?:dismiss|snooze|clear all)\b/i.test(text) || (steps.length > 0 && steps.every(opensCenter));
}

function decode(value: string): string {
  return value
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;|&ldquo;|&rdquo;/gi, '"')
    .replace(/&#39;|&apos;|&lsquo;|&rsquo;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>');
}

function visible(html: string): string {
  const stripped = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
  return collapse(decode(stripped));
}

function quoteControls(fragment: string): string {
  const marked = fragment.replace(/<(a|strong|b)\b[^>]*>([\s\S]*?)<\/\1>/gi, (_all, _tag: string, inner: string) => {
    const text = collapse(inner.replace(/<[^>]+>/g, ' '));
    const words = text.split(' ').filter(Boolean);
    if (!text || words.length > 8 || text.length > 48) return ` ${text} `;
    if (text.startsWith('"') && text.endsWith('"')) return ` ${text} `;
    return ` "${text}" `;
  });
  return collapse(decode(marked.replace(/<[^>]+>/g, ' '))).replace(/\s+([.,])/g, '$1');
}

function platformOf(heading: string): Platform | undefined {
  return PLATFORM.find((item) => item.re.test(heading))?.id;
}

/** A help page's own operating-system label, such as "Windows 11" or "Mac". */
function osName(text: string): Platform | undefined {
  const name = collapse(text);
  if (/^windows(?:\s+\d+)?$/i.test(name)) return 'Windows';
  if (/^(?:mac|macos)$/i.test(name)) return 'Mac';
  if (/^linux$/i.test(name)) return 'Linux';
  if (/^(?:chromebook|chromeos|chrome os)$/i.test(name)) return 'ChromeOS';
  if (/^android$/i.test(name)) return 'Android';
  if (/^(?:iphone|ipad|ios)$/i.test(name)) return 'iOS';
  return undefined;
}

interface Section {
  platform?: Platform;
  heading?: string;
  steps: string[];
  prose: string[];
}

function shorten(step: string): string {
  const note = step.split(/\s+(?:Note|Tip)\b/i)[0] ?? step;
  if (note.length <= 220) return collapse(note);
  const sentence = note.match(/^[\s\S]{12,220}?\./);
  return collapse(sentence?.[0] ?? note.slice(0, 220));
}

function keptStep(step: string, page: string, have: readonly string[]): string | undefined {
  const text = shorten(collapse(step).replace(/^["“]|["”]$/g, ''));
  if (text.length < 12 || text.length > 220) return undefined;
  if (NAV.test(text) || !STEPISH.test(text) || !leads(text)) return undefined;
  const plain = text.replace(/["“”]([^"“”]*)["“”]?/g, '$1').replace(/["“”]/g, '');
  if (!page.replace(/["“”]/g, '').includes(plain)) return undefined;
  if (have.includes(text)) return undefined;
  const quotes = text.match(/"/g)?.length ?? 0;
  return quotes % 2 === 0 ? text : text.replace(/"/g, '');
}

function take(section: Section, field: 'steps' | 'prose', step: string, page: string): void {
  const bag = section[field];
  if (bag.length >= 24) return;
  const text = keptStep(step, page, [...section.steps, ...section.prose]);
  if (text) bag.push(text);
}

function articleHtml(html: string): string {
  const regions = [...html.matchAll(/<(main|article)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((match) => match[2] ?? '');
  if (!regions.length) return html;
  regions.sort((a, b) => (b.match(/<li\b/gi)?.length ?? 0) - (a.match(/<li\b/gi)?.length ?? 0) || b.length - a.length);
  return regions[0] ?? html;
}

function sectionsFromHtml(html: string): Section[] {
  const main = articleHtml(html);
  const page = visible(main);
  const sections: Section[] = [{ steps: [], prose: [] }];
  const tokens = main.matchAll(/<(h[1-3]|li|p|a)\b[^>]*>([\s\S]*?)<\/\1>/gi);
  for (const token of tokens) {
    const kind = token[1]!.toLowerCase();
    const inner = token[2]!.replace(/<(?:ul|ol)\b[\s\S]*?<\/(?:ul|ol)>/gi, ' ');
    const text = collapse(decode(inner.replace(/<[^>]+>/g, ' ')));
    if (!text) continue;
    if (kind === 'a') {
      const os = osName(text);
      if (!os) continue;
      sections.push({ platform: os, heading: text, steps: [], prose: [] });
      continue;
    }
    if (kind.startsWith('h')) {
      if (STOP_HEADING.test(text)) break;
      sections.push({ platform: platformOf(text), heading: text, steps: [], prose: [] });
      continue;
    }
    const current = sections[sections.length - 1]!;
    const linkOnly = kind === 'li' && /<a\b/i.test(inner) && collapse(inner.replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, '').replace(/<[^>]+>/g, '')) === '';
    const contentsItem = kind === 'li' && /data-tocid|toc-item|\btable of contents\b/i.test(token[0] ?? '');
    if (linkOnly || contentsItem) continue;
    take(current, kind === 'li' ? 'steps' : 'prose', quoteControls(inner), page);
  }
  const listed = sections.reduce((sum, section) => sum + section.steps.length, 0);
  if (listed < 2) {
    for (const section of sections) {
      section.steps.push(...section.prose);
      section.prose = [];
    }
  }
  return sections;
}

function quoteSpan(text: string, marks: readonly string[], linkKeys: ReadonlySet<string>): string {
  const clean = collapse(text);
  const words = clean.split(' ').filter(Boolean);
  const marked = marks.some((mark) => mark === 'strong' || linkKeys.has(mark));
  if (!marked || !clean || words.length > 8 || clean.length > 48) return clean;
  return `"${clean}"`;
}

function sectionsFromNext(html: string): Section[] | undefined {
  const raw = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i)?.[1];
  if (!raw) return undefined;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return undefined;
  }
  const content = findContent(data);
  if (!content?.length) return undefined;
  const plain: string[] = [];
  for (const block of content) {
    if (!block || typeof block !== 'object') continue;
    const children = (block as { children?: { text?: string }[] }).children ?? [];
    plain.push(collapse(children.map((child) => child.text ?? '').join(' ')));
  }
  const page = collapse(`${plain.join(' ')} ${visible(html)}`);
  const sections: Section[] = [{ steps: [], prose: [] }];
  for (const block of content) {
    if (!block || typeof block !== 'object') continue;
    const row = block as { style?: string; listItem?: string; children?: { text?: string; marks?: string[] }[]; markDefs?: { _key?: string; _type?: string }[] };
    const linkKeys = new Set((row.markDefs ?? []).filter((mark) => mark._type === 'link' && mark._key).map((mark) => mark._key as string));
    const text = collapse((row.children ?? []).map((child) => quoteSpan(child.text ?? '', child.marks ?? [], linkKeys)).join(' '));
    if (!text) continue;
    if (/^h[1-3]$/.test(row.style ?? '')) {
      if (STOP_HEADING.test(text)) break;
      sections.push({ platform: platformOf(text), heading: text, steps: [], prose: [] });
      continue;
    }
    const current = sections[sections.length - 1]!;
    take(current, row.listItem ? 'steps' : 'prose', text, page);
  }
  const listed = sections.reduce((sum, section) => sum + section.steps.length, 0);
  if (listed < 2) {
    for (const section of sections) {
      section.steps.push(...section.prose);
      section.prose = [];
    }
  }
  return sections.some((section) => section.steps.length) ? sections : undefined;
}

function articleContent(value: unknown): unknown[] | undefined {
  if (!value || typeof value !== 'object') return undefined;
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = articleContent(item);
      if (found) return found;
    }
    return undefined;
  }
  const row = value as Record<string, unknown>;
  const article = row.article;
  if (article && typeof article === 'object' && !Array.isArray(article)) {
    const content = (article as { content?: unknown }).content;
    if (Array.isArray(content)) return content;
  }
  for (const child of Object.values(row)) {
    const found = articleContent(child);
    if (found) return found;
  }
  return undefined;
}

function findContent(value: unknown): unknown[] | undefined {
  return articleContent(value);
}

export interface StepGroup {
  platform?: Platform;
  label?: string;
  steps: string[];
}

function onTopic(query: string, steps: readonly string[]): string[] {
  return steps.filter((step) => {
    const plain = step.replace(/"/g, '');
    if (/\bterms of service\b/i.test(plain)) return false;
    if (!/\bdark\b/i.test(query) && /\bdark mode\b/i.test(plain) && plain.length < 48) return false;
    if (/\bhow (?:do i|to|can i)\b/i.test(plain) && !stepsPerform(query, [plain])) return false;
    return true;
  });
}

/** Keep the steps that do the asked thing, plus the lines just before them, when a section is long. */
function focusedSteps(query: string, steps: string[]): string[] {
  const kind = askedKind(query);
  if (!kind) return steps.slice(0, 6);
  let index = steps.findIndex((step) => stepsPerform(query, [step]));
  if (kind === 'off') {
    const better = steps.findIndex((step) => /notifications?/i.test(step) && /\boff\b/i.test(step) && !/lock screen|silent|snooz/i.test(step));
    if (better >= 0) index = better;
  }
  if (kind === 'on') {
    const better = steps.findIndex((step) => /\b(?:dark theme|dark mode|do not disturb)\b/i.test(step) && /\b(?:turn(?:\s+\w+){0,4}\s+on|on or off)\b/i.test(step));
    if (better >= 0) index = better;
  }
  if (index < 0) return steps.slice(0, 6);
  const lead = kind === 'off' || kind === 'on' ? 2 : 5;
  const start = Math.max(0, index - lead);
  return steps.slice(start, start + 6);
}

function groupOf(section: Section, query: string): StepGroup | undefined {
  const steps = focusedSteps(query, onTopic(query, section.steps));
  if (steps.length < 2) return undefined;
  const label = section.heading && osName(section.heading) ? section.heading : undefined;
  return { platform: section.platform, label, steps };
}

function grouped(sections: readonly Section[], query: string): StepGroup[] {
  const kind = askedKind(query);
  if (kind) {
    const ready = sections
      .map((section) => ({ section, group: groupOf(section, query) }))
      .filter((item): item is { section: Section; group: StepGroup } => Boolean(item.group));
    const performing = ready.filter((item) => stepsPerform(query, item.group.steps));
    const pool = performing.length ? performing : kind === 'off' || kind === 'change' ? [] : ready.filter((item) => !distractor(query, item.group.steps));
    if (!performing.length && (kind === 'off' || kind === 'change')) return [];
    if (kind === 'change') {
      const named = pool.find((item) => item.section.heading && /\b(?:setting|configure|change)\b/i.test(item.section.heading));
      if (named) return [named.group];
    }
    for (const focus of focusRes(query)) {
      const hit = pool.find((item) => item.section.heading && focus.test(item.section.heading));
      if (hit) return [hit.group];
    }
    const first = pool[0];
    return first ? [first.group] : [];
  }
  let focused: Section[] = [];
  for (const focus of focusRes(query)) {
    focused = sections.filter((section) => section.heading && focus.test(section.heading) && section.steps.length >= 2);
    if (focused.length) break;
  }
  if (focused.length) {
    const group = groupOf(focused[0]!, query);
    return group ? [group] : [];
  }
  const use = sections;
  const labeled = use.filter((section) => section.platform && section.steps.length >= 2);
  const unlabeled = use.filter((section) => !section.platform).flatMap((section) => section.steps);
  if (!labeled.length) {
    const steps = onTopic(query, use.find((section) => section.steps.length >= 2)?.steps ?? []).slice(0, 6);
    return steps.length >= 2 ? [{ steps }] : [];
  }
  const tabs = labeled.flatMap((section) => {
    const group = groupOf(section, query);
    return group ? [group] : [];
  });
  if (unlabeled.length >= 2 && !tabs.some((tab) => tab.platform === 'Web')) {
    tabs.unshift({ platform: 'Web', steps: onTopic(query, unlabeled).slice(0, 6) });
  }
  return tabs;
}

export function stepsOnPage(html: string, query = ''): StepGroup[] {
  const next = sectionsFromNext(html);
  const sections = next ?? sectionsFromHtml(html);
  return grouped(sections, query);
}

/** Every step's words still appear on this page. Quotes the card added are ignored. */
export function stillStated(html: string, steps: readonly string[]): boolean {
  const page = collapse(decode(html.replace(/<[^>]+>/g, ' '))).toLowerCase();
  return steps.every((step) => {
    const plain = collapse(step.replace(/\[[0-9]+\]/g, '').replace(/["“”]/g, '')).toLowerCase();
    return plain.length > 0 && page.replace(/["“”]/g, '').includes(plain);
  });
}

export function readStamp(now = new Date()): string {
  return now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function helpLine(name: string, now: Date): string {
  return `from ${name} help · read ${readStamp(now)}`;
}

export async function readHelpHtml(url: string): Promise<string | undefined> {
  try {
    const res = await fetch(url, {
      headers: { 'user-agent': BROWSER_UA, accept: 'text/html' },
      redirect: 'follow',
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return undefined;
    return (await res.text()).slice(0, 500_000);
  } catch {
    return undefined;
  }
}

/** The card for an account or setting how-to. Undefined when the help page does not state two steps. */
export async function officialHowCard(
  query: string,
  results: readonly { url: string; title?: string }[],
  now = new Date(),
): Promise<CardNode[] | undefined> {
  if (!isOfficialHow(query)) return undefined;
  const named = namedHelp(query);
  const ranked = rankedOfficial(query, results).slice(0, 6);
  if (!named || !ranked.length) return undefined;
  const pages = await Promise.all(ranked.map(async (n) => {
    const row = results[n - 1];
    const html = row ? await readHelpHtml(row.url) : undefined;
    return { n, html };
  }));
  const hit = pages
    .map(({ n, html }) => ({ n, groups: html ? stepsOnPage(html, query) : [] }))
    .find(({ groups }) => groups.flatMap((group) => group.steps).length >= 2);
  if (!hit) return undefined;
  const { n, groups } = hit;
  const body: CardNode[] = [];
  if (groups.length === 1 && !groups[0]?.platform) {
    body.push({ type: 'steps', items: groups[0]!.steps.map((title) => ({ title: `${title} [${n}]` })) });
  } else {
    body.push({
      type: 'tabs',
      tabs: groups.map((group) => ({
        label: group.label ?? group.platform ?? 'Web',
        children: [{ type: 'steps', items: group.steps.map((title) => ({ title: `${title} [${n}]` })) }],
      })),
    });
  }
  body.push({ type: 'text', text: `${helpLine(named.name, now)} [${n}]` });
  body.push({ type: 'links', items: [{ source: n, label: `${named.name} help` }] });
  body.push({ type: 'citations', refs: [n] });
  return body;
}

function absUrl(base: string, href: string): string | undefined {
  try {
    const url = new URL(href, base);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

/** A help article linked from the vendor's own page. No article address is hardcoded. */
export function linkedHelp(html: string, pageUrl: string, hosts: readonly string[]): string | undefined {
  let best: { url: string; score: number } | undefined;
  for (const match of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const url = absUrl(pageUrl, match[1]!);
    if (!url || !matchesHosts(url, hosts)) continue;
    const text = collapse(decode(match[2]!.replace(/<[^>]+>/g, ' ')));
    const blob = `${text} ${url}`;
    if (!PROCEDURE.test(blob)) continue;
    const score = (ACCOUNT.test(blob) ? 2 : 0) + (hostOf(url).startsWith('help.') || hostOf(url).startsWith('support.') ? 1 : 0);
    if (!best || score > best.score) best = { url, score };
  }
  return best?.url;
}

export async function cancelSteps(vendor: VendorPage, now = new Date()): Promise<{ url: string; line: string; groups: StepGroup[] } | undefined> {
  const home = await readHelpHtml(vendor.url);
  if (!home) return undefined;
  const article = linkedHelp(home, vendor.url, helpHosts(vendor)) ?? (stepsOnPage(home, 'cancel').length ? vendor.url : undefined);
  if (!article) return undefined;
  const html = article === vendor.url ? home : await readHelpHtml(article);
  if (!html) return undefined;
  const ask = `How do I cancel ${vendor.names[0] ?? vendor.id}?`;
  const title = html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? '';
  if (!acceptableHelp(ask, { url: article, title })) return undefined;
  const groups = stepsOnPage(html, ask);
  if (groups.flatMap((group) => group.steps).length < 2) return undefined;
  return { url: article, line: helpLine(vendor.names[0] ?? vendor.id, now), groups };
}
