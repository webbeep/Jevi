import { factTileLabel } from '../shared/factTile';
import { isComposite } from '../shared/imagematch';
import type { ImageResult } from '../shared/types';
import { isGenericPreview, isStockArt } from './images';

/**
 * T443 image relevance gate: a wrong picture is worse than none.
 * - Role, title, location, date and other attribute tiles never get a photo (icon instead).
 * - School, company and org tiles only get a picture from the entity's own site (host names it) or a
 *   knowledge-graph/pooled picture whose title and host name it.
 * - Named things and people need every significant name token in the picture's title, alt, page URL or file URL.
 */
export type PicKind = 'none' | 'org' | 'named';
export interface PicTarget {
  kind: PicKind;
  entity: string;
  /** Optional disambiguated entity (Backend patch-entity, t444) that the picture may match instead. */
  hint?: EntityHint;
}

/**
 * Entity hint hook for t444 (Backend patch-entity): the disambiguated name/aliases and official
 * domains for a tile, row or profile. When present, a named picture may match the hint's name or
 * any alias (all significant tokens), and an org picture may come from any listed domain.
 */
export interface EntityHint {
  name?: string;
  aliases?: string[];
  domains?: string[];
  /**
   * Disambiguating words for the chosen entity (its org, e.g. "Raycon"). When set, a named picture must also
   * carry one of them (or come from one of `domains`), so a namesake's photo is never used.
   */
  context?: string[];
  /**
   * The ask itself names the org ("Raycon CEO", "Ray Lee BlueFlame AI"). A full-name photo without the org word
   * is still taken unless its page names a different org; strict adds company-suffix pages to that check (t451).
   */
  strict?: boolean;
  /**
   * The card comes from a picked choice or a person+descriptor ask ("David Kim C2 Founder"): the photo must carry
   * a context word or come from the hint's domains, else no photo. A wrong face is worse than none (EN3 gate).
   */
  requireContext?: boolean;
}

/** The chosen entity's context words, or a picture from its own domains (t444: no namesake photos). */
function contextOk(target: PicTarget, words: string[], urls: string[]): boolean {
  const ctx = (target.hint?.context ?? []).flatMap((c) => tokens(c)).filter((t) => t.length >= 3 && !STOP.has(t) && !ORG_GENERIC.has(t));
  if (target.hint?.requireContext) {
    // Short org tokens ("C2") count here as exact words; generic tails ("AI") only when nothing else is left.
    const all = (target.hint?.context ?? []).flatMap((c) => tokens(c)).filter((t) => !STOP.has(t));
    const need = ctx.length ? ctx : all;
    if (!need.length) return true;
    if (need.some((t) => words.includes(t) || (t.length >= 5 && hit(t, words)))) return true;
    const ds = (target.hint?.domains ?? []).map((d) => norm(d).replace(/^www\./, '')).filter(Boolean);
    return urls.some((u) => { const h = hostOf(u); return !!h && ds.some((d) => h === d || h.endsWith(`.${d}`)); });
  }
  if (!ctx.length) return true;
  if (ctx.some((t) => hit(t, words))) return true;
  const domains = (target.hint?.domains ?? []).map((d) => norm(d).replace(/^www\./, '')).filter(Boolean);
  if (urls.some((u) => { const h = hostOf(u); return !!h && domains.some((d) => h === d || h.endsWith(`.${d}`)); })) return true;
  // t451: a single-entity card takes a full-name photo without the org word unless the picture's page names some
  // other org; an ask that names the org itself ("Raycon CEO") also rejects company-suffix pages ("Acme Capital").
  return !otherOrg(words, urls, !!target.hint?.strict, ctx);
}

/** School/athletics rosters and people-search pages: a namesake's photo, not the chosen person's (live: Eastern Michigan athlete for the Raycon CEO). */
const OTHER_ORG_WORDS = ['university', 'college', 'athletics', 'athletic', 'roster', 'sidearm', 'ncaa', 'varsity', 'highschool', 'alumni'];
const PEOPLE_SEARCH = ['humantic', 'rocketreach', 'zoominfo', 'apollo', 'signalhire', 'contactout', 'peoplelooker', 'spokeo', 'crunchbase', 'whitepages', 'truepeoplesearch'];
const COMPANY_WORDS = ['inc', 'llc', 'corp', 'capital', 'partners', 'ventures', 'holdings', 'bank', 'gmbh', 'plc'];
/** Live t451: "Ray Lee BlueFlame AI" took the photo of Raymond Lee (soccer) from Wikipedia. */
const SPORT_WORDS = ['soccer', 'football', 'basketball', 'baseball', 'hockey', 'athlete', 'player', 'nfl', 'nba', 'mls', 'mlb', 'nhl', 'fifa', 'olympic', 'cricket', 'rugby', 'tennis', 'golfer', 'boxer', 'wrestler'];
function otherOrg(words: string[], urls: string[], strict: boolean, ctx: string[]): boolean {
  if (OTHER_ORG_WORDS.some((t) => hit(t, words))) return true;
  if (strict && COMPANY_WORDS.some((t) => words.includes(t))) return true;
  if (strict && !ctx.some((t) => SPORT_WORDS.includes(t)) && SPORT_WORDS.some((t) => hit(t, words))) return true;
  // A disambiguated Wikipedia page ("Raymond_Lee_(soccer)") whose qualifier is not the asked org is a namesake.
  if (strict && urls.some((u) => { const m = /\/wiki\/[^?#]*_\(([^)]+)\)/.exec(decodeURIComponent(u ?? '')); return !!m && !tokens(m[1]!).some((t) => ctx.includes(t)); })) return true;
  return urls.some((u) => {
    const h = hostOf(u);
    if (!h) return false;
    if (h.endsWith('.edu') || h.split('.').includes('k12')) return true;
    if (h === 'me.sh' || h.endsWith('.me.sh')) return true;
    const parts = h.split('.');
    return PEOPLE_SEARCH.some((p) => parts.includes(p));
  });
}

/** Context for targetFor: result text (proper-noun evidence) and an optional per-entity hint lookup. */
export interface GateContext {
  /** Search result titles + snippets. A one-word label only counts as a name if it never appears lowercase here. */
  corpus?: string;
  hintFor?: (entity: string) => EntityHint | undefined;
  /** The one person the card is about. Every picture on it must be that person: no logos, team graphics or namesakes. */
  person?: string;
}

/** On a one-person card, only a slot that names that person may take a picture. */
function forPerson(target: PicTarget, ctx?: GateContext): PicTarget {
  if (!ctx?.person || target.kind === 'none') return target;
  return target.kind === 'named' && namesPerson(target.entity, ctx.person) ? target : NONE;
}

/** The label is the person: it carries their surname (or their only name token). */
export function namesPerson(label: string, person: string): boolean {
  const own = nameTokens(person);
  const surname = own[own.length - 1];
  return !!surname && tokens(label).includes(surname);
}

const STOP = new Set(['the', 'a', 'an', 'of', 'and', 'for', 'in', 'at', 'on', 'to', 'de', 'la', 'le', 'du', 'von', 'van', 'inc', 'llc', 'ltd', 'co', 'corp', 'company', 'group', 'official', 'jr', 'sr', 'ii', 'iii', 'vs']);
const ORG_GENERIC = new Set(['university', 'college', 'school', 'institute', 'academy', 'ai', 'labs', 'lab', 'team', 'club', 'foundation', 'technologies', 'technology', 'systems', 'union', 'society', 'association', 'hq', 'studio', 'studios']);

const ATTR = /^(role|title|job|job title|position|occupation|profession|current role|location|city|country|based in|based|hometown|home|born|birth ?date|birthday|date|dates|age|founded|year|years|since|height|weight|salary|pay|net worth|status|degree|major|field|focus|nationality|citizenship|experience|skills?|expertise|industry|level|seniority|tenure|languages?|email|phone|website|contact|followers|record|stats?|joined|class|graduated|graduation|specialty|speciality|seat|term|party|points?|pts|rebounds?|reb|assists?|ast|steals?|blocks?|turnovers?|minutes|mins?|fouls?|games?|gp|starts?|wins?|losses?|ppg|rpg|apg|spg|bpg|efficiency|usage|plus[- ]minus|score|scoring|shooting|ranking|rank|rating|grade|price|cost|msrp|battery|weight|size|capacity|speed|range|release|released|release date|runtime|duration|genre|budget|revenue|valuation|employees|funding|population|area|elevation|temperature|forecast)$/i;
const ORG = /^(company|employer|works? at|current company|workplace|education|school|university|college|alma mater|studied at|organi[sz]ation|org|team|club|studio|label|record label|publisher|brand|firm|agency|startup|institution|employer now|previously|former company)$/i;

/** "Lendeborg", "Steph Curry", "Nike Pegasus 41": 1–5 words starting with a capital or digit. */
export const nameLike = (s: string) => /^(?:[A-Z0-9][\w.'’&+-]*)(?:\s+[A-Za-z0-9][\w.'’&+-]*){0,4}$/.test(s.trim()) && /[A-Z]/.test(s);

export const norm = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const tokens = (s: string) => norm(s).split(/[^a-z0-9]+/).filter((t) => t.length >= 2);

/** Significant name tokens, longest first (numbers only when nothing else is left). */
function nameTokens(entity: string): string[] {
  const all = tokens(entity).filter((t) => !STOP.has(t));
  const words = all.filter((t) => !/^\d+$/.test(t));
  return (words.length ? words : all).slice(0, 4);
}

/** The token an org picture must carry ("cooper" for The Cooper Union, "blueflame" for BlueFlame AI). */
export function mainToken(entity: string): string | undefined {
  const t = nameTokens(entity);
  const specific = t.filter((x) => !ORG_GENERIC.has(x));
  return [...(specific.length ? specific : t)].sort((a, b) => b.length - a.length)[0];
}

const hostOf = (u: string) => {
  try {
    return norm(new URL(u).hostname).replace(/^www\./, '');
  } catch {
    return '';
  }
};

function hay(img: Pick<ImageResult, 'title' | 'url' | 'thumb'> & { source?: string; credit?: string }): string[] {
  return tokens(`${img.title ?? ''} ${img.url ?? ''} ${img.thumb ?? ''} ${img.source ?? ''}`);
}

/** Token present as a word, or (5+ letters) inside a compound word such as a domain ("blueflameai"). */
const hit = (token: string, words: string[]) => words.includes(token) || (token.length >= 5 && words.some((w) => w.includes(token)));

/** Does this host belong to the entity (cooper.edu for The Cooper Union)? */
export function hostNames(entity: string, url: string): boolean {
  const main = mainToken(entity);
  if (!main) return false;
  return hit(main, tokens(hostOf(url).replace(/\./g, ' ')));
}

const NONE: PicTarget = { kind: 'none', entity: '' };

/**
 * A one-word "name" ("Points", "Efficiency") is only a name when the result text uses it as one:
 * it appears there and never in lowercase. Multi-word name-like labels pass as before.
 */
/** Lowercase words a real name may carry ("Leonardo da Vinci", "Bank of America"). */
const NAME_JOINER = /^(?:da|de|del|della|di|du|la|le|van|von|der|den|bin|al|of|the|and|y|e|&|\+)$/i;

export function properName(entity: string, corpus?: string): boolean {
  if (!nameLike(entity)) return false;
  // "You need", "Market cap" and "What you get" are field labels: a name capitalises each main word
  // ("Espresso Vivace", "Soundcore Space Q45"; "iPhone" counts), so "You need" is not a picture of anything.
  const words = entity.trim().split(/\s+/);
  if (words.length > 1 && !words.every((word, i) => i === 0 || NAME_JOINER.test(word) || /^[A-Z0-9]|^[a-z][A-Z]/.test(word))) return false;
  // "Also at", "Based in": a label that ends on a joining word is a phrase, not a name.
  const last = entity.trim().split(/\s+/).pop()!.toLowerCase();
  if (entity.trim().includes(' ') && STOP.has(last)) return false;
  const sig = nameTokens(entity);
  if (sig.length !== 1 || entity.trim().split(/\s+/).length > 1) return sig.length > 0;
  if (!corpus) return false;
  const word = entity.trim().replace(/[^\w'’&+-]/g, '');
  if (!word) return false;
  const re = new RegExp(`(^|[^\\w])(${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?![\\w])`, 'gi');
  let seen = 0;
  for (const m of corpus.normalize('NFKD').matchAll(re)) {
    seen++;
    if (/^[a-z]/.test(m[2])) return false;
  }
  return seen > 0;
}

/** Attach the optional t444 entity hint. */
export function withHint(target: PicTarget, ctx?: GateContext): PicTarget {
  if (target.kind === 'none' || !ctx?.hintFor) return target;
  const hint = ctx.hintFor(target.entity);
  return hint ? { ...target, hint } : target;
}

/** A named target for a row/profile entity, or none when it isn't a real name. */
export function namedTarget(entity: string, ctx?: GateContext): PicTarget {
  return properName(entity, ctx?.corpus) ? forPerson(withHint({ kind: 'named', entity }, ctx), ctx) : NONE;
}


/** Event / country / category tiles ("China Games", "Preseason window") get an icon, never a photo or flag. */
export function isEventOrCategory(label: string): boolean {
  const l = label.trim().replace(/[:：]$/, '');
  if (/^(event|category|tournament|championship|festival|summit|conference|league|season|window|preseason|cup|open|flag|nation|national)$/i.test(l)) return true;
  if (/^[A-Z][\w.'-]*(?:\s+[A-Z][\w.'-]*){0,3}\s+(Games|Event|Tournament|Championship|Cup|Open|League|Season|Window|Preseason|Festival|Summit|Finals)$/i.test(l)) return true;
  return false;
}

/** What a tile, stat or row may show, from its label/value/imageQuery. */
export function targetFor(label: string, value?: string, imageQuery?: string, ctx?: GateContext): PicTarget {
  return forPerson(slotTarget(label, value, imageQuery, ctx), ctx);
}

/** A rating or award tile ("Michelin: 2 stars", "IMDb: 8.1") is a fact about the card's subject, not a picture of the rater. */
const RATER = /^(?:michelin(?: guide| stars?)?|zagat|yelp|tripadvisor|google (?:rating|reviews?)|imdb|rotten tomatoes|metacritic|letterboxd|goodreads|james beard(?: awards?)?|forbes travel guide|aaa diamonds?)$/i;

const BILLING_TOKEN = /^(?:monthly|annual|yearly|month|year)$/;

/** The picture query has to name the same thing the label shows. "Amazon" is not "Education monthly". */
function sharesSubject(label: string, query: string): boolean {
  const words = (s: string) => nameTokens(s).filter((t) => !BILLING_TOKEN.test(t));
  const a = words(label);
  const b = words(query);
  if (!a.length || !b.length) return false;
  return a.some((t) => b.includes(t));
}

function slotTarget(label: string, value?: string, imageQuery?: string, ctx?: GateContext): PicTarget {
  const l = label.trim().replace(/[:：]$/, '');
  if (ATTR.test(l) || factTileLabel(l) || isEventOrCategory(l) || RATER.test(l)) return NONE;
  // A store's price cell does not take the store's encyclopedia photo.
  if (value && /[$€£]\s?\d/.test(value) && RETAILER_LABEL.test(l)) return NONE;
  if (ORG.test(l)) return value && value.trim() ? withHint({ kind: 'org', entity: value.trim() }, ctx) : NONE;
  if (properName(l, ctx?.corpus)) return withHint({ kind: 'named', entity: l }, ctx);
  // A label that names something does not borrow a picture of a different thing.
  if (imageQuery && properName(imageQuery, ctx?.corpus) && sharesSubject(l, imageQuery)) return withHint({ kind: 'named', entity: imageQuery }, ctx);
  return NONE;
}

/**
 * Token sets a named picture may match: the entity, then the hint's name and aliases. A hint name
 * thinner than the entity ("R. J. Lee" → just "lee" for "Ray Lee") is ignored so hints never loosen the gate.
 */
function namesOf(target: PicTarget): string[][] {
  const base = nameTokens(target.entity);
  const floor = Math.min(2, base.length);
  const extra = [target.hint?.name, ...(target.hint?.aliases ?? [])].filter((n): n is string => !!n && !!n.trim()).map(nameTokens);
  return [base, ...extra.filter((t) => t.length >= Math.max(1, floor))].filter((t) => t.length > 0);
}

/** A building, campus, or headquarters shot. A product photo is not one of these. */
const STRUCTURE = /\b(?:tower|towers|headquarters|building|buildings|campus|spheres|skyline|skyscraper)\b/i;

/** A price cell named only for the store. Its encyclopedia photo is the company, not the product. */
const RETAILER_LABEL = /^(?:amazon|best buy|bestbuy|walmart|target|costco|ebay|newegg)$/i;

/**
 * A product photo has to be that product. A Wikipedia picture of the seller's building is not,
 * and neither is any building shot whose name the label does not carry. Empty is the alternative.
 */
export function productPhotoOk(entity: string, img: { title?: string; url?: string; thumb?: string; source?: string }): boolean {
  let blob = `${img.title ?? ''} ${img.url ?? ''} ${img.thumb ?? ''} ${img.source ?? ''}`;
  try {
    blob = decodeURIComponent(blob);
  } catch {
    // A broken escape still carries the file name.
  }
  const spaced = blob.replace(/[_-]+/g, ' ');
  if (STRUCTURE.test(spaced) && !STRUCTURE.test(entity)) return false;
  if (!/wikipedia\.org|wikimedia\.org/i.test(blob)) return true;
  return !RETAILER_LABEL.test(entity.trim());
}

/** A Wikipedia article photo is that article, not a product that merely shares a retailer. */
function wikiAgrees(entity: string, img: { title?: string; url?: string; thumb?: string; source?: string }): boolean {
  const blob = `${img.source ?? ''} ${img.url ?? ''} ${img.thumb ?? ''}`;
  if (!/wikipedia\.org|wikimedia\.org/i.test(blob)) return true;
  const title = img.title ?? '';
  const need = nameTokens(entity);
  if (!need.length || !title) return false;
  const words = new Set(tokens(title));
  return need.every((t) => words.has(t));
}

/** The gate. */
export function accepts(target: PicTarget, img: Pick<ImageResult, 'title' | 'url' | 'thumb'> & { source?: string }): boolean {
  if (target.kind === 'none' || !target.entity || !/^https:\/\//i.test(img.thumb)) return false;
  if (!productPhotoOk(target.entity, img)) return false;
  if (target.kind === 'named' && !namedPictureOk(target.entity, img)) return false;
  if (target.kind === 'named' && !wikiAgrees(target.entity, img)) return false;
  if (target.kind === 'org') {
    const main = mainToken(target.entity);
    if (!main) return false;
    // Official site or its CDN names the org; a knowledge/pool picture must name it in title AND host.
    if (hostNames(target.entity, img.url) || hostNames(target.entity, img.thumb)) return true;
    const domains = (target.hint?.domains ?? []).map((d) => norm(d).replace(/^www\./, ''));
    return domains.some((d) => !!d && [hostOf(img.url), hostOf(img.thumb)].some((h) => h === d || h.endsWith(`.${d}`)));
  }
  const words = hay(img);
  if (namesakeLabel(target.entity, `${img.title ?? ''} ${img.source ?? ''}`)) return false;
  return namesOf(target).some((need) => need.slice(0, 3).every((t) => hit(t, words))) && contextOk(target, words, [img.url, img.thumb]);
}

/**
 * A middle initial is what tells Michael I. Jordan from Michael Jordan.
 * A label that writes the first and last name side by side, without the initial, is the other person.
 */
export function namesakeLabel(entity: string, label: string): boolean {
  const parts = entity.trim().match(/^(\p{L}[\p{L}'’-]+)\s+(\p{L})\.?\s+(\p{L}[\p{L}'’-]+)$/u);
  if (!parts) return false;
  const [, first, initial, last] = parts;
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (new RegExp(`\\b${esc(first!)}\\s+${esc(initial!)}\\.?\\s+${esc(last!)}\\b`, 'iu').test(label)) return false;
  return new RegExp(`\\b${esc(first!)}\\s+${esc(last!)}\\b`, 'iu').test(label);
}

/** Looser check for galleries and card-level pictures: the subject's main token appears in the picture's title or URLs. */
export function mentions(entity: string, img: Pick<ImageResult, 'title' | 'url' | 'thumb'> & { source?: string }): boolean {
  const main = mainToken(entity);
  return !!main && /^https:\/\//i.test(img.thumb) && hit(main, hay(img));
}

/** The entity's own page text (title + snippet) names it: lets that page's og:image through. */
export function pageNames(target: PicTarget, page: { title?: string; snippet?: string; url: string }): boolean {
  if (target.kind === 'org') return hostNames(target.entity, page.url);
  if (target.kind !== 'named') return false;
  const words = tokens(`${page.title ?? ''} ${page.snippet ?? ''} ${page.url}`);
  return namesOf(target).some((need) => need.slice(0, 3).every((t) => hit(t, words))) && contextOk(target, words, [page.url]);
}

/** A roundup of several people, not one person's portrait. */
const TEAM_PAGE = /\b(?:our team|meet the team|leadership team|staff directory|group photo|team photo|meet our|people directory)\b/i;

/** Site chrome and group graphics. A profile photo does not use these paths. */
const NOT_PORTRAIT = /company-logo|team-photo|group-photo|ghost-person|default-avatar|wordmark|static\.licdn\.com|\/aero-v1\//i;

const HEAD_SPLIT = /\s+[|–—]\s+|\s+-\s+/;

function headOf(title: string): string {
  return title.split(HEAD_SPLIT)[0]?.trim() ?? title.trim();
}

/** The title names a different person ("Raj Bakhru"), not this one and not a middle name. */
function otherPersonIn(person: string, head: string): boolean {
  const own = tokens(person);
  const owned = new Set(own);
  const first = own[0] ?? '';
  const re = /\b([A-Z][a-z'’-]{2,})\s+([A-Z][a-z'’-]{2,})\b/g;
  for (const match of head.matchAll(re)) {
    const a = match[1]!.toLowerCase();
    const b = match[2]!.toLowerCase();
    if (owned.has(a) && owned.has(b)) continue;
    if (owned.has(b) && (a === first || (a.length >= 3 && first.startsWith(a)))) continue;
    return true;
  }
  return false;
}

function slugHasName(person: string, url: string): boolean {
  let path = url;
  try {
    path = new URL(url).pathname;
  } catch {
    // A bare path still carries the name slug.
  }
  const bits = path.toLowerCase().split(/[^a-z0-9]+/).filter((part) => part.length >= 3);
  const own = tokens(person);
  const surname = own[own.length - 1];
  const first = own[0];
  if (!surname || !first || !bits.includes(surname)) return false;
  return bits.some((bit) => bit === first || first.startsWith(bit) || bit.startsWith(first));
}

/** The page is this person's own page: the title or the URL slug is their name, not a team page. */
export function personPage(person: string, row: { title?: string; url: string }): boolean {
  if (tokens(person).length < 2) return false;
  const title = row.title ?? '';
  if (TEAM_PAGE.test(title) || TEAM_PAGE.test(row.url)) return false;
  const head = headOf(title);
  if (otherPersonIn(person, head)) return false;
  const own = tokens(person);
  const surname = own[own.length - 1]!;
  const first = own[0]!;
  const headTokens = tokens(head);
  const firstHit = headTokens.some((part) => part === first || (part.length >= 3 && first.startsWith(part)));
  if (headTokens.includes(surname) && firstHit) return true;
  return slugHasName(person, row.url);
}

/** First Last, not a model number. "Raj Bakhru" and "Eiffel Tower" count. "iPhone 17" does not. */
function looksLikePersonName(entity: string): boolean {
  const parts = entity.trim().split(/\s+/);
  return parts.length >= 2 && parts.length <= 4 && parts.every((part) => /^\p{L}[\p{L}'’-]*$/u.test(part));
}

/** A named person or named thing does not take a Flickr file or other stock art. */
export function namedPictureOk(_entity: string, img: { title?: string; url?: string; thumb?: string; source?: string }): boolean {
  const refs = [img.thumb, img.url, img.source].filter((item): item is string => !!item);
  return !refs.some((item) => isStockArt(item));
}

/** A page image for a named person has to be that person's own page, and not stock art. */
export function pagePortraitOk(entity: string, page: { title?: string; url: string }, src?: string): boolean {
  if (src && (isStockArt(src) || !portraitSrcOk(src))) return false;
  if (!looksLikePersonName(entity)) return !src || !isStockArt(src);
  return personPage(entity, page);
}

/** A https picture of a person, not a logo, icon, team graphic, or stock file. */
export function portraitSrcOk(src: string): boolean {
  return /^https:\/\//i.test(src) && !isGenericPreview(src) && !NOT_PORTRAIT.test(src) && !isStockArt(src);
}

/**
 * The portrait on a page that is about this person. Logos, team graphics, and other
 * people's photos are left out. Undefined when the page has no usable portrait.
 */
const ROLE_GENERIC = new Set(['senior', 'lead', 'staff', 'principal', 'chief', 'head', 'manager', 'director', 'associate', 'assistant', 'vice', 'officer', 'current', 'former']);

/** Company words, or the role words when the card names no company. These say which person the portrait is. */
export function portraitMarks(role?: string, org?: string): string[] {
  const orgToks = tokens(org ?? '').filter((t) => t.length >= 3 && !STOP.has(t) && !ORG_GENERIC.has(t));
  const roleToks = tokens(role ?? '').filter((t) => t.length >= 4 && !STOP.has(t) && !ROLE_GENERIC.has(t) && !ORG_GENERIC.has(t));
  return [...new Set(orgToks.length ? orgToks : roleToks)];
}

const ORG_FACT = /company|employer|organi[sz]ation|experience|workplace|previously|prior|former|also at/i;

/** Companies and roles written on the profile. A prior employer does not hide the company the page names. */
function profileOrgs(node: { subtitle?: string; facts?: { label: string; value: string }[] }): string[] {
  const orgs = (node.facts ?? []).filter((f) => ORG_FACT.test(f.label)).map((f) => f.value);
  const at = node.subtitle ? /\bat\s+(.+)$/i.exec(node.subtitle) : undefined;
  if (at?.[1]) orgs.push(at[1]);
  return orgs;
}

/** The company or role written on a profile, used to keep another namesake's photo off it. */
export function profilePortraitMarks(node: { subtitle?: string; facts?: { label: string; value: string }[] }): string[] {
  const orgs = profileOrgs(node);
  const role = node.facts?.find((f) => /^(role|title|position|occupation)$/i.test(f.label))?.value;
  const fromOrgs = orgs.flatMap((org) => portraitMarks(undefined, org));
  const fromRole = portraitMarks(role || (orgs.length ? undefined : node.subtitle), undefined);
  return [...new Set([...fromOrgs, ...fromRole])];
}

/**
 * The company or role the portrait search should name. The workplace in the ask wins when the
 * first employer on the card is a previous one ("Eco-Enterprise" on a BlueFlame page).
 */
export function portraitWorkplace(org?: string, role?: string, asked: readonly string[] = []): string | undefined {
  const place = asked.flatMap((item) => tokens(item)).filter((t) => t.length >= 4 && !ORG_GENERIC.has(t) && !ROLE_GENERIC.has(t) && !STOP.has(t));
  const orgToks = tokens(org ?? '');
  if (org && place.some((t) => orgToks.includes(t) || orgToks.some((word) => word.includes(t)))) return org;
  if (place.length) return place.join(' ');
  const fallback = org || role;
  return fallback || undefined;
}

/** Search again for this resolved person: their name plus the company or role that picks them. */
export function portraitSearchQuery(name: string, org?: string, role?: string, asked: readonly string[] = []): string {
  return [name, portraitWorkplace(org, role, asked)].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}

/** The portrait search for a profile: name plus a company or role that appears on the card. */
export function profilePortraitQuery(node: { name: string; subtitle?: string; facts?: { label: string; value: string }[] }, asked: readonly string[] = []): string {
  const orgs = profileOrgs(node);
  const role = node.facts?.find((f) => /^(role|title|position|occupation)$/i.test(f.label))?.value;
  if (asked.length) {
    const aligned = orgs.find((org) => portraitWorkplace(org, undefined, asked) === org);
    return portraitSearchQuery(node.name, aligned, role, asked);
  }
  return portraitSearchQuery(node.name, orgs.join(' ') || undefined, role || node.subtitle, []);
}

/** Hint context words that tell this person from a namesake. */
export function contextMarks(context?: string[]): string[] {
  return [...new Set((context ?? []).flatMap((c) => tokens(c)).filter((t) => t.length >= 3 && !STOP.has(t) && !ORG_GENERIC.has(t)))];
}

/** The picture's page carries a word of the resolved company or role. */
export function portraitMatches(marks: readonly string[], img: { title?: string; url?: string; thumb?: string; source?: string; snippet?: string }): boolean {
  if (!marks.length) return true;
  const words = tokens(`${img.title ?? ''} ${img.snippet ?? ''} ${img.url ?? ''} ${img.thumb ?? ''} ${img.source ?? ''}`);
  return marks.some((mark) => words.includes(mark) || (mark.length >= 5 && words.some((word) => word.includes(mark))));
}

export function personPortrait(
  person: string,
  pages: readonly { title?: string; url: string; image?: string; snippet?: string; source?: string }[],
  marks: readonly string[] = [],
): { src: string; url: string } | undefined {
  const hits = pages.flatMap((page) => {
    const src = page.image;
    if (!src || !portraitSrcOk(src) || isComposite({ title: page.title ?? '', thumb: src })) return [];
    if (!personPage(person, page)) return [];
    if (marks.length && !portraitMatches(marks, { ...page, thumb: src })) return [];
    return [{ src, url: page.url, rank: slugHasName(person, page.url) ? 1 : 0 }];
  });
  hits.sort((a, b) => b.rank - a.rank);
  const best = hits[0];
  return best ? { src: best.src, url: best.url } : undefined;
}

/** Card-level pictures (T436 boost, gallery/image refs): at least one of the subject's significant words (4+ letters) is in the picture. */
export function mentionsAny(subject: string, img: Pick<ImageResult, 'title' | 'url' | 'thumb'> & { source?: string }): boolean {
  if (!/^https:\/\//i.test(img.thumb)) return false;
  const words = hay(img);
  return nameTokens(subject).concat(tokens(subject).filter((t) => t.length >= 4 && !STOP.has(t))).some((t) => t.length >= 3 && hit(t, words));
}
