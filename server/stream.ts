import { DEEP_PAGES, routeOf } from './router';
import { serperImages } from './cascade';
import { playerStatRow } from './playerLine';
import { publicEvent } from './publicPayload';
import {
  askTopic,
  askedQuestions,
  contextTerms,
  correctedPersonQuery,
  spellingQuery,
  distinguishingTerms,
  vowelSwap,
  entityContextLine,
  type Entity,
  type EntityChoice,
  type EntityDecision,
  entityHintFor,
  formalNameQueries,
  workplaceQueries,
  nameWithWorkplace,
  isDisambiguationPage,
  isPersonAsk,
  personCardTitle,
  knowledgeForKept,
  knowledgeRow,
  middleInitialPerson,
  nameIsTopic,
  hasFullPersonName,
  personSourceOk,
  personSubject,
  commaDetailQuery,
  pickSeeds,
  pickTopic,
  pickTopicQuery,
  priorEntity,
  publicChoices,
  personSubtitle,
  resolveEntity,
  mixedIdentities,
  samePersonChoices,
} from './entity';
import { fetchWikiArticle, fetchWikiDisambiguation, fetchWikiLeadImage } from './wikiSearch';
import { type EntityHint, mentionsAny, personPage, portraitMarks, portraitMatches, portraitSearchQuery, portraitWorkplace } from './imageGate';
import type { RowImagePlan } from './pictures';
import type { AnswerCard, CardNode, FollowupContext, FollowupIntent, LayoutPlan } from '../shared/card';
import { type AskRef, cardSearchQuery, plainFollowup, refContext, topicOf, usefulFollowups, withRef } from '../shared/askAbout';
import { QUOTE_MAX } from '../shared/quoteAsk';
import type { EngineStatus, Freshness, ImageResult, SearchResponse, SearchResult } from '../shared/types';
import { rewriteQuery } from './ai';
import { type DesignRequest, designParallel, designStream, gateNode } from './design';
import { BRIEF_ROWS, briefSources, remapBrief, type SourceBrief } from './brief';
import { agreeOfficialRate, claimSources, groundMembers, oneNamedCharge, presentNamedCharges, salesTax, shoppingAsk } from './claims';
import { answerTitle, fillPaperCard, keepAnswerBody, restoreKeptPapers, wantsNamedQuote } from './cardAgree';
import { dropDisputedBio, type BioSource } from './bioFacts';
import { PIPELINE } from '../shared/answerKey';
import { withoutGluedPerson } from './peopleSplit';
import { abstainComputed, alignFactProse, askedFigureLines, cardFacts, factAnswer, figureHop, figureItem, hasMemberWork, hopQueries, leadMemberRows, placeFactLead, unsupportedYear, withPageText, withRoleDates } from './hops';
import { gapQuery, onTopicCount, rescueQuery, sourcesMiss } from './rescue';
import { keepShownComponent } from '../shared/keepShown';
import { keepPictures, reviewCard, reviewComponents, type Review } from './review';
import { permitted } from './images';
import { hasLlm } from './llm';
import { BROWSER_UA, collectPages, directPageText, ogImageOf, pageText } from './pages';
import { softwarePriceAsk, vendorsNamed } from './vendorCatalog';
import { askedPrice, askedTerm, citeAskedNode, fitAskedNodes, moneyText, pickRate, ratesIn } from './askedTerm';
import { checkedLabel, ownHost, plansChangedOn } from '../shared/pricePage';
import { agreeCard } from './heroText';
import { attachPhoneSources, citePhoneNode, discontinuedCard, phoneDirect } from './phonePrice';
import { serveCardFee } from './cardAnswer';
import { annualFeeNear, attachIssuerSources, citeFeeNode, issuerDirect } from './issuerFee';
import { feeAsk } from './issuerCatalog';
import { attachVendorSources, citeVendorNode, vendorDirect, vendorPlanPatches } from './vendorPrice';
import { applyFetched, fetchCitePages, fillFromSearch, pagesFromContent, renumberPages, shiftBrief, snippetSupports, thinPlan, type FetchedPage } from './thinSource';
import { MADE_PATTERNS, compareSideQueries, compareSides, heuristicPattern, skeletonCard } from './patterns';
import { planLayout } from './plan';
import type { AskScope, CallLedger } from './budget';
import { SEARCH_CALL_CAP, extraSearchRoom, logAsk, mark, moreQueries, newLedger, queriesForAsk, searchCalls } from './budget';
import { gateResults } from './relevanceGate';
import { entityQuery, plainQuotes, relaxQuery, tickerQueries } from './queryClean';
import { type LateExtras, normalizeUrl, searchWithLate } from './search';
import type { WebHit } from './cascade';
import { domainOf } from './util';
import { choicesIn, distinctActions, subjectWords } from './chips';
import { anchoredFollowup, asksToCompare, comparisonFollow, cryptographyHint, faithfulQuery, followSearchQuery, foreignName, isWritingAsk, lockChainQuery, needsOwnSearch, ownQuestion, personQuestion, quickPlan, quoteFollowQuery, sameSubjectQuery, screenSubject, scrubLeak, sourcesCover, standsAlone, withoutLeakActions, withoutRepeatedCallouts } from './askGuard';
import { calculationAnswer, isCalculationAsk, leadTaxedTotal, rateOnAmount, splitShare } from './calculate';
import { acceptProductPhoto, appendAskedFact, comparisonRepair, comparisonTitle, dropShownDenials, keepComparedProducts, mentionsSide, missingSideNode, nameForms, placeSidePhotos, playbackHours, restoreSideTiles, stickerPrice } from './compareAnswer';
import { cardGaps, citeForGap, gapSearchQuery, isLifeLabel, makerPageToRead, makerPlaybackCite, settleGap, type PieceGap } from './gapFill';
import { howSources, shapeHowTo } from './howTo';
import { serveCachedHow } from './officialDeck';
import { serveVerifiedFact } from './factAnswer';
import { serveVerifiedPrice } from './priceAnswer';
import { isOfficialHow, officialHowCard, pickOfficialResult } from './officialSteps';
import { keepChoices, keptChoices } from './stableChoices';
import { factsElsewhere, quoteCorpus, withinSources, withoutRepeatedFacts, withoutShells, withVerbatimQuotes } from '../shared/shells';
import { fxQuote, feedPcts, liveQuoteFacts, quoteRanges, withinFx, withinQuote } from '../shared/fxCard';
import { asksForHigh, forecastHigh, withinForecast } from '../shared/weatherCard';
import { withSourcedMonths } from '../shared/monthClaims';
import { isBlankLayout } from '../shared/liveBody';
import { unblendObjects } from './objectFacts';
import { withFinishedSentences } from './polish';
import { queryWithPlace, readerPlace, settleReadings } from './readings';
import { citationRefs, isKeepOnly, keptBody } from './refine';
import { finishQuality, hasOfficialHit, hostTier, isSocialHost, isVideoHost, officialFits, officialProbe, preferSources, sinkFormatWords, topicAuthorityAsk } from './sourceQuality';
import { isOwnSite, orcidSite, pickOwnSite, probeOwnSite, RESEARCH_ASK, withOwnSite } from './ownSite';
import { quoteAsk } from '../shared/quoteAsk';
import { dropClinicPages, dropStrayDois, isPaperAsk, leadPreprints, scholarlyResults, withScholarly } from './scholarly';
import { variantChoices, variantConflict } from './productModel';
import { recallClips, wantsVideo, withProductClips, withVideos } from './videoSearch';
import { guessFreshness, preferFresh, staleComplaint, stricter } from './freshness';
import { priceText } from '../shared/ticker';
import { isQuoteRow, liveQuote, quoteRow, tickerNode } from './liveQuote';
import { noteSeenCard } from './priceWatch';
import { nwsForecastRow } from './weatherService';
import { isGameScoreRow, isLiveScoreRow, liveScoreRow, staleGameRow } from './liveScore';
import { brandPriceProbe, makerPlaybackQuery, makerSpecsUrl, phonePriceAsk, probeHost, retailPriceRow } from './brandPrice';
import { cleanSideName } from '../shared/objects';
import { cardCitesName, citedNames, nameSeekingQuery, namedListNode, wantsNamedList } from './namedList';
import { addedComparison, challengedWith, fallbackQuery, followSearchPlan, judgeSources, judgeTurn, sideNamed } from './turnJudge';
import { deniesPrice, findTicker } from '../shared/tickerNotes';
import { bareTerm, splitPeople, splitSenses } from './peopleSplit';
import { personSteer, pronounFollow, roleFollow, threadPerson, topicOnly, withoutChosen } from './personSteer';
import type { Send } from './sse';
import { extraQueries, understand } from './understand';
import { cacheBypass, testForce, validTestToken, wantsRefresh } from './token';
import { SERPER_ANON_SHARE, capBucket, testHost } from './providerCap';
import type { Env } from './util';
import { fitContext } from '../shared/contextFit';
import { cardPlainText } from '../shared/digest';

export { guessFreshness } from './freshness';

export interface CardOnScreen {
  id: number;
  title: string;
  card?: AnswerCard;
  pattern?: string;
}

export type StreamRequest =
  | { kind: 'search'; query: string; freshness: Freshness; context?: string }
  | {
      kind: 'design';
      query: string;
      pattern: string;
      depth: LayoutPlan['depth'];
      readPages: boolean;
      search: SearchResponse;
      simple?: boolean;
      followup?: FollowupContext;
      context?: string;
    }
  | {
      kind: 'followup';
      question: string;
      original: string;
      search: SearchResponse;
      cards: CardOnScreen[];
      context?: string;
      /** Set when the follow-up came from a control or button on card `from` rather than being typed. */
      intent?: FollowupIntent;
      from?: number;
      /** The card box the follow-up is about (a tapped tile/row/profile), when it came from one. */
      ref?: AskRef;
    };

interface DesignArgs {
  query: string;
  pattern: string;
  depth: LayoutPlan['depth'];
  readPages: boolean;
  search: SearchResponse;
  simple?: boolean;
  followup?: FollowupContext;
  /** A follow-up search. A precise bio fact the new question does not ask for is not copied onto the card. */
  fromFollowup?: boolean;
  context?: string;
  think?: boolean;
  intent?: string;
  /** Deep route: read 3–5 pages (~4s each) and ground on them. */
  deep?: boolean;
  /** Pictures from the one extra Serper /images call, when this picture card had none. */
  boost?: Promise<ImageResult[]>;
  /** T444: disambiguated person/org for the T443 image gate (never loosens it). */
  entityHint?: (entity: string) => EntityHint | undefined;
  /** The one person a profile card is about: its pictures and its snippet-only fallback are about them alone. */
  person?: { name: string; role?: string; org?: string };
  /** A price card's lead: the live price and chart, built from the quote feed. */
  ticker?: CardNode;
  /** The source check, started on the literal search's rows while the rewrites were still searching. */
  earlyBrief?: Promise<EarlyBrief | undefined>;
  /** A search that just ran. A wrong result set gets one different search before the card says nothing was found. */
  allowRescue?: boolean;
  /** Rows a fact hop just added. A replacing rescue must not drop them before they are read. */
  hopUrls?: string[];
  /** Source number of the person's own website, linked from the profile. */
  website?: number;
  /** Products already compared. A follow-up that adds one keeps their price and picture. */
  priorBody?: CardNode[];
  priorImages?: ImageResult[];
}

interface EarlyBrief {
  brief: SourceBrief;
  judged: SearchResult[];
}

const TICKER_SHOWN = 'a live price chart with the current price, today\'s intraday line and 1W to 5Y history from the quote feed';

const webRow = (h: WebHit): SearchResult => ({ title: h.title, url: h.url, snippet: h.snippet, domain: domainOf(h.url), engines: ['web'], date: h.date, content: h.content });

/**
 * T442: pictures for tiles and media rows the designer left blank. The card's one picture search is the
 * T436 boost when it already ran, else one Serper /images call on the card subject — only when Serper
 * served this search (a capped day means og:image or nothing). og:image reads take ~2s at most.
 */
function rowImagePlan(req: DesignArgs, env: Env, scope: AskScope): RowImagePlan {
  let once: Promise<ImageResult[]> | undefined;
  const serperServed = req.search.engines.some((e) => e.name === 'serper' && e.ok);
  return {
    cardImages: () =>
      (once ??= req.boost
        ? req.boost
        : serperServed && !scope.ledger.force
          ? serperImages(req.query, env, capBucket(scope), () => { scope.ledger.imageCalls = 1; })
          : Promise.resolve([])),
    og: (url) => ogImageOf(url, 2000),
    onFilled: ({ filled, og }) => { if (filled || og) scope.ledger.rowPics = { filled, og }; },
    // T444: the chosen entity plugs into the existing T443 image gate; never a separate filter.
    hintFor: req.entityHint,
    person: req.person?.name,
  };
}

/** Card types that show pictures. Only these may spend the extra Serper /images call. */
const PICTURE_PATTERNS = new Set(['visual', 'profile', 'spotlight', 'ranked', 'briefing']);

function imageBoost(pattern: string, search: SearchResponse, env: Env, scope: AskScope, query: string, again = false): Promise<ImageResult[]> | undefined {
  if (!PICTURE_PATTERNS.has(pattern) || scope.ledger.force) return undefined;
  if (!search.results.length) return undefined;
  // A resolved person gets a new portrait search. Pictures already on the original results are not that search.
  if (!again && search.images.some((i) => i.license === 'source')) return undefined;
  // Only when Serper served this search. Cap reached (or Serper skipped/dead): no /images call and no other image provider; og:image or nothing.
  if (!search.engines.some((e) => e.name === 'serper' && e.ok)) return undefined;
  // T443: card-level pictures must mention the subject; a wrong picture is worse than none.
  return serperImages(query, env, capBucket(scope), () => { scope.ledger.imageCalls = 1; }).then((imgs) => imgs.filter((i) => mentionsAny(query, i)));
}

/** Real-time rows: a live quote or a live scoreboard. They beat every other result on the current value. */
const isLiveRow = (row: SearchResult | undefined) => isQuoteRow(row) || isLiveScoreRow(row);

/** How many pages to read and how long to wait for them before designing. At most five pages per ask. */
const pageBudget = (readPages: boolean) => (readPages ? { count: 5, need: 3, budgetMs: 2200 } : { count: 3, need: 2, budgetMs: 1500 });

/**
 * How long to keep waiting for the picture search after pages are in. That search started when the
 * results were sent, so it has already overlapped the source check and the page reads. A short grace
 * lets a straggler into the prompt; pictures that land later still fill blank rows from the same promise.
 */
const BOOST_GRACE_MS = 200;

/** The model is scored against the person's question, including hits a looser retry brought back. */
function applyRelevance(query: string, response: SearchResponse, ledger: CallLedger): SearchResponse {
  const gated = gateResults(query, response.results);
  ledger.relevanceDropped = (ledger.relevanceDropped ?? 0) + gated.dropped;
  const ranked = preferSources(query, gated.kept);
  const changed = ranked.length !== response.results.length || ranked.some((row, i) => row !== response.results[i]);
  return changed ? { ...response, results: ranked } : response;
}

/**
 * EN4 pick gate: an ask that names an org/role ("Ray Lee BlueFlame AI", "David Kim C2 founder")
 * keeps only rows about that very person, so a namesake's page can never seed the card or a
 * choice label. When everything drops, the empty-results recovery runs instead.
 */
function applyPickGate(query: string, response: SearchResponse): SearchResponse {
  if (!isPersonAsk(query) || !distinguishingTerms(query).length || nameIsTopic(query, response.results)) return response;
  // A given name plus a workplace is not one person yet. The full-name gate would drop
  // every row, and the ask could never choose between the people the sources name.
  const name = personSubject(query);
  if (name && !/\s/.test(name)) return response;
  const kept = response.results.filter((row) => personSourceOk(query, row));
  if (kept.length === response.results.length) return response;
  console.log(JSON.stringify({ zo: 'entity', pickGate: true, kept: kept.length, dropped: response.results.length - kept.length }));
  return { ...response, results: kept };
}

/** What the ask adds to the person's name: "Ed Chu Bf ai" -> "Bf ai". */
function askDetail(query: string, subject: string): string {
  const names = new Set(subject.toLowerCase().split(/\s+/));
  return query.replace(/^\s*(who\s+is|who\s+was|who's)\s+/i, '').replace(/[?]+\s*$/, '').split(/\s+/).filter((w) => !names.has(w.toLowerCase().replace(/[^a-z'-]/g, ''))).join(' ').replace(/^[,\s-]+/, '').trim();
}

const QUOTE_EXTRAS_MS = 700;
const PEEK_ROWS = 8;

const WHO_ASK = /^\s*(who\s+is|who\s+was|who's)\b/i;

/**
 * When the question names an agency or asks a place for a count or a rule, and that
 * site is missing from the results, one more search looks for it. Ranking cannot
 * lead with a page the engines never returned.
 */
/** The pages already spell a mistyped word. The card keeps the results; the label says so. */
function noteSpelling(send: Send, typed: string, rows: readonly { title?: string; snippet?: string; url?: string }[]): void {
  const fixed = spellingQuery(typed, rows);
  if (fixed) send('rewrite', { query: fixed, spelling: true });
}

/** Words already on the card that tell this person from someone else with the same name. */
function personCue(card: AnswerCard | undefined): string {
  if (!card) return '';
  if (card.subtitle?.trim()) return card.subtitle.replace(/\s+/g, ' ').trim().slice(0, 80);
  const walk = (nodes: readonly CardNode[]): string => {
    for (const node of nodes) {
      if (node.type === 'profile' && node.subtitle?.trim()) return node.subtitle.replace(/\s+/g, ' ').trim().slice(0, 80);
      if ('children' in node && Array.isArray(node.children)) {
        const nested = walk(node.children);
        if (nested) return nested;
      }
    }
    return '';
  };
  return walk(card.body);
}

type OfficialSearch = Awaited<ReturnType<typeof searchWithLate>>;

interface EarlyOfficial {
  promise: Promise<OfficialSearch | undefined>;
  /** The probe, when it has already finished. Reading this never waits. */
  ready: () => OfficialSearch | undefined;
}

/** The agency or place search, started with the literal one so the card does not wait for it after the main search. */
function startOfficial(query: string, env: Env, scope: AskScope): EarlyOfficial | undefined {
  return startProbe(officialProbe(query), env, scope);
}

function startProbe(probe: string | undefined, env: Env, scope: AskScope): EarlyOfficial | undefined {
  if (!probe) return undefined;
  // Its own call slot, so the rewrites keep theirs.
  scope.ledger.bonus = (scope.ledger.bonus ?? 0) + 1;
  let settled = false;
  let value: OfficialSearch | undefined;
  const promise = searchWithLate({ q: probe, freshness: 'any', count: 6, lite: true }, env, scope).then(
    (found) => {
      settled = true;
      value = found;
      return found;
    },
    () => {
      settled = true;
      return undefined;
    },
  );
  return { promise, ready: () => (settled ? value : undefined) };
}

async function attachOfficial(query: string, results: SearchResponse, env: Env, scope: AskScope, early?: EarlyOfficial): Promise<SearchResponse> {
  if (!results.results.length || hasOfficialHit(query, results.results)) return results;
  const probe = officialProbe(query);
  if (!probe) return results;
  // A training page on the agency's site is already in hand. Take the public-page search only
  // when it has finished. Waiting for it after the main search is the extra pause.
  const inHand = results.results.some((row) => hostTier(row.domain || domainOf(row.url || '')) === 0);
  const folded = foldReadyOfficial(query, results, early);
  if (folded !== results) return folded;
  if (inHand) return results;
  let extra = early ? await early.promise : undefined;
  if (!extra) {
    const room = SEARCH_CALL_CAP + (scope.ledger.bonus ?? 0) - searchCalls(scope.ledger);
    if (room < 1) scope.ledger.bonus = (scope.ledger.bonus ?? 0) + 1;
    extra = await searchWithLate({ q: probe, freshness: 'any', count: 6, lite: true }, env, scope);
  }
  const add = extra.response.results.filter((row) => !results.results.some((have) => have.url === row.url) && officialFits(query, row));
  if (!add.length) return results;
  console.log(JSON.stringify({ zo: 'official', added: add.length, lead: add[0]?.domain }));
  return { ...results, results: preferSources(query, [...add, ...results.results]) };
}

/**
 * The maker's own pages for a product price ask lead the sources. The probe ran beside the main
 * search; it gets a short grace, since a resale listing is what the card leads with without it.
 */
async function foldBrandPrice(query: string, results: SearchResponse, early: (EarlyOfficial & { host: string }) | undefined): Promise<SearchResponse> {
  if (!early) {
    if (!phonePriceAsk(query)) return results;
    const lead = results.results.filter((row) => retailPriceRow(query, row));
    if (lead.length === results.results.length) return results;
    return { ...results, results: lead };
  }
  const found = early.ready() ?? await Promise.race([early.promise, new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 700))]);
  const own = (found?.response.results ?? []).filter((row) => row.domain.replace(/^www\./, '').endsWith(early.host.replace(/^store\./, '')) && retailPriceRow(query, row));
  const add = own.slice(0, 3).filter((row) => !results.results.some((have) => normalizeUrl(have.url) === normalizeUrl(row.url)));
  const rest = results.results.filter((row) => !add.some((item) => normalizeUrl(item.url) === normalizeUrl(row.url)));
  const lead = rest.filter((row) => retailPriceRow(query, row));
  const held = rest.filter((row) => !retailPriceRow(query, row));
  if (!add.length && held.length === 0) return results;
  console.log(JSON.stringify({ zo: 'brand-price', host: early.host, added: add.length, held: held.length }));
  // A resale row kept at the end is still what the card quotes. A phone ask drops it.
  return { ...results, results: phonePriceAsk(query) ? [...add, ...lead] : [...add, ...lead, ...held] };
}

/** Merges the authority search, waiting up to `ms` for it: the page that answers ("USPSTF: do not start aspirin") is often a beat behind. */
async function foldOfficialWithin(query: string, results: SearchResponse, early: EarlyOfficial | undefined, ms: number): Promise<SearchResponse> {
  if (!early || !results.results.length || hasOfficialHit(query, results.results)) return results;
  if (!early.ready()) await Promise.race([early.promise, new Promise((resolve) => setTimeout(resolve, ms))]);
  return foldReadyOfficial(query, results, early);
}

/** Merges a public-page search that has already finished. Never waits. */
function foldReadyOfficial(query: string, results: SearchResponse, early?: EarlyOfficial): SearchResponse {
  const extra = early?.ready();
  if (!extra?.response.results.length || hasOfficialHit(query, results.results)) return results;
  const add = extra.response.results.filter((row) => !results.results.some((have) => have.url === row.url) && officialFits(query, row));
  if (!add.length) return results;
  console.log(JSON.stringify({ zo: 'official', added: add.length, lead: add[0]?.domain }));
  return { ...results, results: preferSources(query, [...add, ...results.results]) };
}

/** One more search, only when its rows are actually about the goal. The old "missing" note is not reused: its source numbers belonged to the rows that were wrong. */
async function rescueSources(send: Send, env: Env, req: DesignArgs, brief: SourceBrief, scope: AskScope): Promise<{ search: SearchResponse; brief: SourceBrief } | undefined> {
  const alt = rescueQuery(req.query, brief);
  if (!alt) return undefined;
  const before = onTopicCount(req.search.results, brief);
  const room = SEARCH_CALL_CAP + (scope.ledger.bonus ?? 0) - searchCalls(scope.ledger);
  if (room < 1) scope.ledger.bonus = (scope.ledger.bonus ?? 0) + (1 - room);
  const again = await searchWithLate({ q: alt, freshness: req.search.freshness === 'any' ? guessFreshness(req.query) : req.search.freshness, count: 12, lite: true }, env, scope);
  const gated = applyRelevance(alt, { ...again.response, query: alt }, scope.ledger);
  const after = onTopicCount(gated.results, brief);
  console.log(JSON.stringify({ zo: 'rescue', alt, before, after, kept: gated.results.length }));
  if (!(after > before) || !gated.results.length) return undefined;
  send('peek', gated.results.slice(0, PEEK_ROWS).map(({ title, url, domain, date }) => ({ title, url, domain, date })));
  send('search', gated);
  const next = await briefSources({ query: req.query, intent: req.intent, context: req.context, results: gated.results, isLive: isLiveRow, shown: req.ticker ? TICKER_SHOWN : undefined }, env, 1200);
  return { search: gated, brief: next ?? { goal: brief.goal, use: [], stale: [], offTopic: [], conflicts: [] } };
}

/**
 * The encyclopedia extract already answers a person, and an official scoreboard snippet already
 * has the number. Waiting on more page reads is what held the card back.
 */
function pagesCanWait(req: DesignArgs): boolean {
  if (isPersonAsk(req.query) && (req.search.knowledge?.extract?.length ?? 0) > 180) return true;
  if (heuristicPattern(req.query) !== 'briefing' || guessFreshness(req.query) !== 'day') return false;
  return req.search.results.slice(0, 5).some((row) => hostTier(row.domain) === 0 && /\d/.test(`${row.title} ${row.snippet}`));
}

/** The labels of the tiles in a component, in order. */
function tileLabels(node: CardNode | undefined): string[] {
  if (!node) return [];
  if (node.type === 'tile') return [node.label];
  if ('children' in node && Array.isArray(node.children)) return (node.children as CardNode[]).flatMap(tileLabels);
  return [];
}

/** Numbered picks that skip a rank ("1. …, 2. …, 4. …"). */
function rankGap(labels: readonly string[]): boolean {
  const ranks = labels.map((label) => Number(label.match(/^\s*#?(\d+)[.)]/)?.[1] ?? NaN)).filter((rank) => !Number.isNaN(rank));
  return ranks.some((rank, i) => i > 0 && rank !== ranks[i - 1]! + 1);
}

/**
 * Pages read since the card was written: the early reads (DeepSeek's fetch reaches the .gov pages that turn a plain
 * fetch away, but takes longer than the writer can wait) finish while the card is written. The review reads them, so
 * the passport fee or the income limit on that page can still reach the card. Never waits more than a beat.
 */
async function latePages(results: SearchResult[], have: readonly { n: number }[], scope: AskScope, waitMs = 400): Promise<{ n: number; url: string; text: string }[]> {
  if (!scope.prefetch?.size) return [];
  const read = new Set(have.map((page) => page.n));
  const pending = results.slice(0, 12).map((row, index) => ({ row, n: index + 1 }))
    .filter(({ n }) => !read.has(n))
    .map(({ row, n }) => ({ n, url: row.url, text: scope.prefetch!.get(normalizeUrl(row.url)) }))
    .filter((item): item is { n: number; url: string; text: Promise<string> } => !!item.text);
  if (!pending.length) return [];
  const beat = () => new Promise<string>((resolve) => setTimeout(() => resolve(''), waitMs));
  const settled = await Promise.all(pending.map(async (item) => ({ n: item.n, url: item.url, text: await Promise.race([item.text.catch(() => ''), beat()]) })));
  const got = settled.filter((page) => page.text.length >= 200);
  if (got.length) console.log(JSON.stringify({ zo: 'late-pages', n: got.map((page) => page.n) }));
  return got.slice(0, 2);
}

/** Puts one component in its slot on the card. */
type Publish = (index: number, node: CardNode) => void;
/** A slot whose component was dropped. The client draws nothing for it. */
const EMPTY_STACK: CardNode = { type: 'stack', children: [] };

function vendorPriceText(query: string, results: readonly SearchResult[]): string {
  const named = vendorsNamed(query);
  const rows = named.length
    ? results.filter((row) => named.some((vendor) => ownHost(row.url, vendor.hosts)))
    : [...results];
  if (named.length && rows.length === 0) return '';
  return rows.map((row) => `${row.snippet ?? ''}\n${row.content ?? ''}`).join('\n');
}

function openingPrice(query: string, results: readonly SearchResult[]): Extract<CardNode, { type: 'hero' }> | undefined {
  if (askedPrice(query)) {
    const term = askedTerm(query);
    const text = vendorPriceText(query, results);
    if (!text || !/billed (?:monthly|annually)/i.test(text)) return undefined;
    const rates = ratesIn(text);
    const amount = pickRate(term, rates);
    if (amount === undefined) return undefined;
    const samePlan = (rate: { plan?: string }) => !term.plan || !rate.plan || rate.plan.toLowerCase() === term.plan.toLowerCase();
    const month = rates.find((rate) => rate.period === 'month' && samePlan(rate));
    const year = rates.find((rate) => rate.period === 'year' && samePlan(rate) && (month === undefined || Math.round(rate.amount * 100) !== Math.round(month.amount * 100)));
    const parts: string[] = [];
    if (month) parts.push(`billed monthly ${moneyText(month.amount)}`);
    if (year) parts.push(`billed yearly ${moneyText(year.amount)}/mo`);
    const changed = plansChangedOn(text);
    if (changed) parts.push(`plans changed ${checkedLabel(changed)}`);
    return { type: 'hero', value: moneyText(amount), label: term.plan ?? 'Price', caption: parts.length ? parts.join(' · ') : undefined };
  }
  if (phonePriceAsk(query)) {
    const row = results.find((item) => (item.snippet ?? '').startsWith('Unlocked MSRP'));
    const msrp = Number((row?.snippet ?? '').match(/Unlocked MSRP \$(\d+(?:\.\d{2})?)/)?.[1]);
    if (!Number.isFinite(msrp)) return undefined;
    return { type: 'hero', value: moneyText(msrp), label: 'Price' };
  }
  if (feeAsk(query)) {
    const row = results.find((item) => /^Annual fee /i.test(item.snippet ?? ''));
    const fee = row ? annualFeeNear(`${row.snippet ?? ''}\n${row.content ?? ''}`) : undefined;
    if (fee === undefined) return undefined;
    return { type: 'hero', value: moneyText(fee), label: 'Annual fee' };
  }
  return undefined;
}

async function design(send: Send, env: Env, req: DesignArgs, started: number, scope: AskScope, late?: Promise<LateExtras>) {
  // Follow-ups keep the sources already gated for the original question.
  if (!req.followup) {
    const before = req.search.results;
    const gated = applyRelevance(req.query, req.search, scope.ledger);
    const lead = factAnswer(req.query, before.map((row) => `${row.title} ${row.snippet ?? ''}`).join('\n'))?.lead;
    const kept = new Set(gated.results.map((row) => row.url));
    const want = new Set(req.hopUrls ?? []);
    // Hop rows, and any row that states the implied figure, stay at the front so they are read.
    const carry = before.filter((row) => !kept.has(row.url) && (want.has(row.url) || (lead ? `${row.title} ${row.snippet ?? ''}`.toLowerCase().includes(lead.toLowerCase()) : false)));
    const merged = [...carry, ...gated.results];
    const hopped = merged.filter((row) => want.has(row.url));
    const rest = merged.filter((row) => !want.has(row.url));
    req = { ...req, search: { ...gated, results: leadMemberRows(req.query, [...hopped, ...rest], [...want]) } };
  }
  // Cards already on screen point into this search's image list by index, so only a new search may reorder it.
  const newSearch = !req.followup;
  // Writing and code are made for the person, not looked up, so they are composed like a conversation turn.
  if (!req.followup && MADE_PATTERNS.has(req.pattern)) req = { ...req, followup: { mode: 'chat', question: req.query } };
  // Conversation turns reason from what is already known; everything else reads pages first.
  const chat = req.followup?.mode === 'chat';
  const skipReads = !chat && !req.followup && !req.deep && pagesCanWait(req);
  const budget = chat
    ? { count: 3, need: 0, budgetMs: 0 }
    : skipReads
      ? { count: 0, need: 0, budgetMs: 0 }
      : req.deep
        ? DEEP_PAGES
        : pageBudget(req.readPages);
  // Usually it already ran on the literal search's rows while the rewrites were searching.
  const briefing = !newSearch || chat || isPaperAsk(req.query) ? undefined
    : req.earlyBrief ? req.earlyBrief.then((early) => early ? remapBrief(early.brief, early.judged, req.search.results) : undefined)
    : briefSources({ query: req.query, intent: req.intent, context: req.context, results: req.search.results, isLive: isLiveRow, shown: req.ticker ? TICKER_SHOWN : undefined }, env);
  // A key fact the brief finds no result stating (a fee, a cap, a safe temperature) is searched while the card is
  // written; the review adds it from those rows. Nothing waits on it.
  const gapRows: Promise<SearchResult[]> = briefing
    ? briefing.then(async (brief) => {
      const queries = (brief?.gaps ?? []).slice(0, 2);
      if (!queries.length) return [];
      scope.ledger.bonus = (scope.ledger.bonus ?? 0) + queries.length;
      const found = await Promise.all(queries.map((q) => searchWithLate({ q, freshness: 'any', count: 6, lite: true }, env, scope).catch(() => undefined)));
      const have = new Set(req.search.results.map((row) => normalizeUrl(row.url)));
      const rows: SearchResult[] = [];
      for (const hit of found) {
        for (const row of (hit?.response.results ?? []).slice(0, 3)) {
          const key = normalizeUrl(row.url);
          if (isVideoHost(row.domain) || isSocialHost(row.domain)) continue;
          // A page already among the sources comes back with the snippet for this fact ("Passport book: $130"):
          // that text joins the source it belongs to, under the same number, instead of being dropped as a repeat.
          if (have.has(key)) {
            if (row.snippet && !rows.some((item) => normalizeUrl(item.url) === key)) rows.push(row);
            continue;
          }
          have.add(key);
          rows.push(row);
        }
      }
      console.log(JSON.stringify({ zo: 'gap-search', queries, rows: rows.length }));
      return rows;
    }).catch(() => [])
    : Promise.resolve([]);
  // A fee, tax, spec, or quote whose kept page has a thin snippet is read with DeepSeek
  // while the usual page budget runs. This does not start during the Serper fan-out.
  const asked = req.followup?.question ?? req.query;
  const thinOpts = { mode: req.followup?.mode, pattern: req.pattern, quote: isQuoteRow(req.search.results[0]) };
  const thin = thinPlan(asked, req.search.results, thinOpts);
  const skip = new Set(thin.fetches.map((url) => normalizeUrl(url)));
  if (thin.fetches.length || thin.search) console.log(JSON.stringify({ zo: 'deepseek', plan: thin.kind, fetch: thin.fetches.length, search: thin.search }));
  const citeFetch: Promise<FetchedPage[]> = thin.fetches.length && thin.kind
    ? fetchCitePages(env, scope, thin.kind, thin.fetches, undefined, asked).catch(() => [])
    : Promise.resolve([]);
  // Page reads overlap the source check. A rescue throws those pages away and reads the new rows.
  // A card that does not wait on pages must not start the reads. They came back empty and overlapped the answer.
  const waitPages = wantsNamedQuote(req.query);
  const reading = waitPages ? collectPages(req.search.results, env, { ...budget, skip }, late, scope, req.query) : Promise.resolve([]);
  const briefWait = skipReads && briefing
    ? Promise.race([briefing, new Promise<SourceBrief | undefined>((resolve) => setTimeout(() => resolve(undefined), 400))])
    : briefing;
  // Sources are already in. The layout does not wait on a source check that has not finished.
  let brief = await Promise.race([
    briefWait ?? Promise.resolve(undefined),
    new Promise<SourceBrief | undefined>((resolve) => setTimeout(() => resolve(undefined), 0)),
  ]).finally(() => mark(scope.ledger, 'brief'));
  if (brief) console.log(JSON.stringify({ zo: 'brief', use: brief.use.length, stale: brief.stale, offTopic: brief.offTopic, conflicts: brief.conflicts.length, missing: !!brief.missing }));
  let rescued = false;
  let reread = false;
  const implied = factAnswer(req.query, req.search.results.map((row) => `${row.title} ${row.snippet ?? ''}`).join('\n'));
  // A replacing rescue is for the wrong subject. It must not drop the hop page that states the missing fact.
  if (req.allowRescue && brief && !chat && !implied && !req.hopUrls?.length && !hasMemberWork(req.query, req.search.results) && sourcesMiss(brief)) {
    const again = await rescueSources(send, env, req, brief, scope);
    if (again) {
      req = { ...req, search: again.search };
      brief = again.brief;
      rescued = true;
      reread = true;
      void reading.catch(() => undefined);
    }
  }
  // A partial set still names a missing fact (the birth year, the later season). Add those rows.
  // Do not throw away the pages that already answer the other half of the question.
  if (req.allowRescue && brief && !chat && !rescued) {
    const alt = gapQuery(req.query, brief);
    if (alt) {
      const room = SEARCH_CALL_CAP + (scope.ledger.bonus ?? 0) - searchCalls(scope.ledger);
      if (room < 1) scope.ledger.bonus = (scope.ledger.bonus ?? 0) + (1 - room);
      const again = await searchWithLate({ q: alt, freshness: req.search.freshness === 'any' ? guessFreshness(req.query) : req.search.freshness, count: 8, lite: true }, env, scope);
      const gated = applyRelevance(alt, { ...again.response, query: alt }, scope.ledger);
      const add = gated.results.filter((row) => !req.search.results.some((have) => have.url === row.url)).slice(0, 4);
      if (add.length) {
        req = { ...req, search: { ...req.search, results: [...req.search.results, ...add] } };
        send('peek', add.slice(0, PEEK_ROWS).map(({ title, url, domain, date }) => ({ title, url, domain, date })));
        send('search', req.search);
        reread = true;
        void reading.catch(() => undefined);
        console.log(JSON.stringify({ zo: 'gap', alt, added: add.length }));
      }
    }
  }
  // Serper has finished, including a rescue. One DeepSeek search only if the fact is still missing
  // and no kept page was the one to read. A fetch of a page Serper already found stays a fetch.
  const serperCorpus = req.search.results.map((row) => `${row.title} ${row.snippet} ${row.content ?? ''}`).join('\n');
  const priorContent = new Set(req.search.results.flatMap((row) => (row.content ? [normalizeUrl(row.url)] : [])));
  let gapFill: ReturnType<typeof fillFromSearch> | undefined;
  let citeWait = citeFetch;
  // A fetch already started stays the only fetch. Search runs only when nothing was fetched.
  if (thin.kind && !thin.fetches.length && (rescued || reread || thin.search)) {
    const again = thinPlan(asked, req.search.results, thinOpts);
    if (again.fetches.length && again.kind) citeWait = fetchCitePages(env, scope, again.kind, again.fetches, undefined, asked).catch(() => []);
    else if (again.search && again.kind) gapFill = fillFromSearch(asked, req.search, env, scope, again.kind, again.site).catch(() => undefined);
  }
  const pageBudgetNow = { ...budget, skip };
  const pagesReady = !waitPages
    ? Promise.resolve([])
    : reread ? collectPages(req.search.results, env, pageBudgetNow, undefined, scope, req.query) : reading;
  const [pagesRaw, fetched, filled] = await Promise.all([
    pagesReady,
    citeWait,
    gapFill ?? Promise.resolve(undefined),
  ]);
  let pages = pagesRaw;
  if (filled?.search) {
    if (filled.shifted && brief) brief = shiftBrief(brief, filled.shifted.after, filled.shifted.by);
    if (filled.shifted) pages = renumberPages(pages, filled.shifted.after, filled.shifted.by);
    req = { ...req, search: filled.search };
    if (filled.added) {
      send('peek', filled.search.results.slice(0, PEEK_ROWS).map(({ title, url, domain, date }) => ({ title, url, domain, date })));
      send('search', req.search);
    }
  }
  if (fetched.length) {
    const applied = applyFetched(req.search, pages, fetched);
    req = { ...req, search: applied.search };
    pages = applied.pages;
  }
  pages = pagesFromContent(req.search.results, pages);
  const addedText = [...fetched.map((page) => page.text), ...(filled?.search ? [filled.search.results.map((row) => row.content ?? '').join('\n')] : [])].join('\n');
  if (brief?.missing && thin.kind && (snippetSupports(thin.kind, serperCorpus) || (addedText.trim() && snippetSupports(thin.kind, addedText)))) {
    brief = { ...brief, missing: undefined };
  }
  mark(scope.ledger, 'pages');
  const fresh = pages.filter((page) => !priorContent.has(normalizeUrl(page.url)));
  if (fresh.length) send('pages', fresh.map(({ n, url, text }) => ({ n, url, text })));

  // Page preview images and images from engines that answered late are often the most relevant ones.
  const lateImages = !rescued && late ? await Promise.race([late.then((l) => l.images), new Promise<ImageResult[]>((r) => setTimeout(() => r([]), 150))]) : [];
  const boosted = !rescued && req.boost ? await Promise.race([req.boost, new Promise<ImageResult[]>((r) => setTimeout(() => r([]), BOOST_GRACE_MS))]) : [];
  const pageImgs = pages.filter((p) => p.image).map((p) => {
    const source = req.search.results[p.n - 1]?.domain ?? '';
    return { url: p.url, thumb: p.image!, title: req.search.results[p.n - 1]?.title ?? '', source, license: 'source' as const, credit: source };
  });
  const seen = new Set(req.search.images.map((i) => i.thumb));
  const extra = permitted([...boosted, ...pageImgs, ...lateImages], env).filter((i) => i.thumb && !seen.has(i.thumb) && seen.add(i.thumb));
  if (extra.length) {
    const images = newSearch ? [...extra, ...req.search.images].slice(0, 16) : [...req.search.images, ...extra].slice(0, 24);
    req = { ...req, search: { ...req.search, images } };
    send('images', req.search.images);
  }

  send('designing', { pagesRead: pages.length, ms: Date.now() - started });
  // Follow-ups (small answers and redesigns) stay coherent in one call; full search cards are designed region by region in parallel.
  // A live quote is one number told one way: regions designed in parallel each repeat the price and the chart.
  const quoteCard = isQuoteRow(req.search.results[0]);
  const designer = req.followup || quoteCard || req.ticker ? designStream : designParallel;
  const rowImages = chat || quoteCard ? undefined : rowImagePlan(req, env, scope);
  const snippetCorpus = req.search.results.map((row) => `${row.title} ${row.snippet ?? ''}`).join('\n');
  const factCorpus = [
    snippetCorpus,
    ...pages.map((page) => `${req.search.results[page.n - 1]?.title ?? ''} ${page.text}`),
  ].join('\n');
  // Every header this card sends ("Chair and CEO since October 2014") keeps each role at the date its sources give.
  const sendRaw = send;
  send = (event, data) => {
    const head = data as { subtitle?: unknown } | undefined;
    if (event !== 'head' || typeof head?.subtitle !== 'string') return sendRaw(event, data);
    const subtitle = personSubtitle(withRoleDates(head.subtitle, factCorpus));
    sendRaw(event, subtitle === head.subtitle ? data : { ...head, subtitle: subtitle || undefined });
  };
  // A ratio's two lengths sit next to their names in the snippets. Page text often
  // separates them, so a ratio trusts the snippets first.
  const ratio = /\bif\b[\s\S]+?\b(?:took place|were held|was held|happened|ran) on\b/i.test(req.query);
  const facts = ratio
    ? factAnswer(req.query, snippetCorpus) ?? factAnswer(req.query, factCorpus)
    : factAnswer(req.query, factCorpus) ?? factAnswer(req.query, snippetCorpus);
  if (facts) console.log(JSON.stringify({ zo: 'facts', lead: facts.lead }));
  const phoneCard = discontinuedCard(req.query, req.search.results);
  const opening = phoneCard ? undefined : openingPrice(req.query, req.search.results);
  const priced = !!(opening || phoneCard);
  // 1600 sits under the model floor, so a resolved price does not wait on composition. The hero is already on the stream.
  const designReq: DesignRequest = { ...req, pages, brief, facts, context: fitContext(req.context, 4000) || undefined, rowImages, deadlineMs: priced ? 1600 : undefined };
  const shown = new Map<number, CardNode>();
  const subject = subjectWords(req.query, req.followup?.question);
  let head: Omit<AnswerCard, 'body'> | undefined;
  let followups: string[] = [];
  let pendingReview: Promise<Review | undefined> | undefined;
  const sentNode = new Map<number, string>();
  /** Slots in the order their first component reached the screen. */
  const arrival: number[] = [];
  let sentHead = '';
  /**
   * Every component reaches the client through here. A fix replaces only its own slot;
   * a repeat of what is already on screen is not sent again.
   */
  // An exchange-rate card keeps to the pair and direction asked, at the live quote's rate.
  // A local-weather card's high for today is the National Weather Service's when its forecast is a source.
  const forecast = forecastHigh(designReq.search.results);
  // Quotations on the card are checked against the sources' own words, built once on first use.
  let quoteText: string | undefined;
  const quotes = () => (quoteText ??= quoteCorpus(designReq.search.results, designReq.pages));
  // A follow-up ("why is it moving today?") answers under the quote already on screen, so it agrees with that one.
  const shownTicker = designReq.ticker ?? findTicker(designReq.priorBody ?? []);
  const fx = fxQuote(shownTicker);
  // A stock, crypto or index card states one price right now: its widget's.
  const liveWidget = liveQuoteFacts(shownTicker);
  const feedRow = designReq.search.results.find(isQuoteRow);
  const live = liveWidget && feedRow ? { ...liveWidget, feedPcts: feedPcts(`${feedRow.snippet ?? ''} ${feedRow.content ?? ''}`) } : liveWidget;
  /** Sources a later search appended after the ones the card was designed from; their cites run past the first list. */
  let addedSources = 0;
  let addedRows: typeof designReq.search.results = [];
  // A month written next to a figure is one its cited source states: "the revised price from May" with no month
  // on Nintendo's page was invented. The question, the conversation and today's month are the person's own.
  const monthAsked = [req.query, req.followup?.question ?? '', req.context ?? '', req.followup?.baseCard ? JSON.stringify(req.followup.baseCard) : ''].join('\n');
  const monthSources = () => [...designReq.search.results, ...addedRows].map((row, i) => {
    const page = designReq.pages.find((item) => item.n === i + 1);
    return `${row.title ?? ''} ${row.snippet ?? ''} ${row.content ?? ''} ${row.date ?? ''} ${page?.text ?? ''}`;
  });
  // The same question offers the same choices: the first ones it was offered are kept and shown again.
  const choicesFor = !designReq.followup && !chat ? designReq.query : undefined;
  let offered: CardNode | undefined;
  const offeredLoaded = choicesFor ? keptChoices(choicesFor).then((node) => { offered = node; }) : Promise.resolve();
  const publish: Publish = (index, given) => {
    const raw = given.type === 'choices' && offered ? offered : given;
    // A component whose figures were all removed is collapsed, not shown as an empty shell.
    const fitted = withinSources(raw, designReq.search.results.length + addedSources);
    const quoted0 = fx ? withinFx(fitted, fx) : live ? withinQuote(fitted, live) : fitted;
    const agreed = quoted0 && forecast ? withinForecast(quoted0, forecast, asksForHigh(`${designReq.query} ${designReq.followup?.question ?? ''}`)) : quoted0;
    const monthsChecked = agreed ? withSourcedMonths(agreed, { sources: monthSources(), asked: monthAsked, now: new Date() }) : undefined;
    const roleJson = monthsChecked ? JSON.stringify(monthsChecked) : '';
    const roleFixed = roleJson ? withRoleDates(roleJson, factCorpus) : '';
    const dated = monthsChecked && roleFixed !== roleJson ? (JSON.parse(roleFixed) as CardNode) : monthsChecked;
    const quoted = dated ? withVerbatimQuotes(dated, quotes()) : undefined;
    const tidy = withoutShells(quoted ?? { type: 'stack', children: [] }, `${designReq.query} ${designReq.followup?.question ?? ''}`);
    const drafted = (tidy && withoutRepeatedFacts(tidy, factsElsewhere(shown, index))) ?? { type: 'stack', children: [] };
    const priced = citeVendorNode(designReq.query, designReq.search.results, drafted);
    const node = citePhoneNode(designReq.query, designReq.search.results, citeAskedNode(designReq.query, designReq.search.results, citeFeeNode(designReq.query, designReq.search.results, priced)));
    // Which check emptied a component that arrived with content: the one place to look when a region goes blank.
    if (isBlankLayout(node) && !isBlankLayout(raw)) {
      const stage = !quoted0 ? (fx ? 'fx' : 'quote') : !agreed ? 'forecast' : !quoted ? 'quotes' : !tidy ? 'shells' : 'repeated';
      console.log(JSON.stringify({ zo: 'collapsed', index, stage, raw: JSON.stringify(raw).slice(0, 400) }));
    }
    // A component on screen replaced by an empty one (the hero overwritten by an empty stack): who replaced it.
    if (isBlankLayout(node) && shown.has(index) && !isBlankLayout(shown.get(index)!)) {
      console.log(JSON.stringify({ zo: 'blanked', index, was: shown.get(index)!.type, raw: JSON.stringify(raw).slice(0, 200), by: new Error().stack?.split('\n').slice(2, 6).map((line) => line.trim()) }));
    }
    // A pick that arrived and is gone after the checks ("1, 2, 4, 5"): which check took it.
    const rawPicks = tileLabels(raw);
    const lost = rawPicks.filter((label) => !tileLabels(node).includes(label));
    if (lost.length || rankGap(rawPicks)) {
      const at = (step: CardNode | undefined) => !step || lost.some((label) => !tileLabels(step).includes(label));
      const stage = at(fitted) ? 'sources' : at(quoted0) ? 'quote' : at(agreed) ? 'forecast' : at(dated) ? 'months' : at(quoted) ? 'quotes' : at(tidy) ? 'shells' : 'repeated';
      console.log(JSON.stringify({ zo: 'picks', index, lost, stage: lost.length ? stage : undefined, arrived: rawPicks }));
    }
    shown.set(index, node);
    if (!arrival.includes(index)) arrival.push(index);
    const key = JSON.stringify(node);
    if (sentNode.get(index) === key) return;
    sentNode.set(index, key);
    send('node', { index, node });
  };
  const publishAll = (patches: readonly { index: number; node: CardNode }[] | undefined) => {
    for (const patch of patches ?? []) publish(patch.index, patch.node);
  };
  /** Positions in `indexes` by when each slot was first shown; a slot not yet shown comes last. */
  const shownOrder = (indexes: readonly number[]) => {
    const rank = (index: number) => (arrival.includes(index) ? arrival.indexOf(index) : Infinity);
    return indexes.map((_, i) => i).sort((a, b) => rank(indexes[a]!) - rank(indexes[b]!));
  };
  const questionOf = () => designReq.followup?.question ?? designReq.query;
  // Regions are designed in parallel and cannot see each other, so a reading shows up
  // in every region. Publish the collapsed card, and retitle a local reading with its place.
  // A repeat is dropped from the component that arrived later, so nothing already on screen loses it.
  const publishReadings = () => {
    const indexes = [...shown.keys()].sort((a, b) => a - b);
    const order = shownOrder(indexes);
    const settled = settleReadings(indexes.map((index) => shown.get(index)), head, questionOf(), order);
    const recovered = [
      ...settled.nodes.map((node) => (node ? JSON.stringify(node) : '')),
      ...designReq.pages.map((page) => page.text),
      ...designReq.search.results.map((row) => `${row.title ?? ''} ${row.snippet ?? ''}`),
    ].join('\n');
    const question = questionOf();
    const paperSources = designReq.search.results.map((row, index) => {
      const page = designReq.pages.find((item) => item.n === index + 1);
      return { title: row.title, url: row.url, domain: row.domain, text: `${row.title ?? ''} ${row.snippet ?? ''} ${row.content ?? ''} ${page?.text ?? ''}` };
    });
    const bioSources: BioSource[] = designReq.search.results.map((row, index) => {
      const page = designReq.pages.find((item) => item.n === index + 1);
      const stated = `${row.title ?? ''} ${row.snippet ?? ''}`.trim();
      return { title: row.title, url: row.url, domain: row.domain, text: page ? `${row.title ?? ''}\n${page.text}` : `${stated} ${row.content ?? ''}`, ...(page ? { stated } : {}) };
    });
    const knowledge = designReq.search.knowledge;
    if (knowledge?.extract) bioSources.unshift({ title: knowledge.title, url: knowledge.url, domain: 'wikipedia.org', text: `${knowledge.title}\n${knowledge.extract}` });
    const finished = finishQuality(question, settled.nodes, head?.subtitle ?? '', order);
    const charged = presentNamedCharges(question, finished, claimSources(designReq.search.results, designReq.pages));
    const papers = restoreKeptPapers(question, charged, designReq.followup?.baseCard?.body, claimSources(designReq.search.results, designReq.pages));
    const answered = keepAnswerBody(question, papers, recovered);
    const filled = fillPaperCard(question, answered, paperSources);
    const agreed = dropDisputedBio(filled, bioSources, { person: designReq.person?.name, question, followup: !!designReq.followup || !!designReq.fromFollowup });
    // Which step emptied a component that was on screen: the hero overwritten by an empty stack.
    indexes.forEach((index, i) => {
      const before = shown.get(index);
      if (!before || isBlankLayout(before) || (agreed[i] && !isBlankLayout(agreed[i]!))) return;
      const steps: [string, readonly (CardNode | undefined)[]][] = [['readings', settled.nodes], ['quality', finished], ['charges', charged], ['papers', papers], ['answer', answered], ['paperCard', filled], ['bio', agreed]];
      const step = steps.find(([, nodes]) => !nodes[i] || isBlankLayout(nodes[i]!))?.[0];
      console.log(JSON.stringify({ zo: 'settle-blank', index, step, was: before.type }));
    });
    const quality = agreed;
    if (head) {
      if (settled.head) head = { ...head, title: settled.head.title, subtitle: settled.head.subtitle && withRoleDates(settled.head.subtitle, factCorpus) };
      const title = answerTitle(questionOf(), head.title, quality.map((node) => (node ? JSON.stringify(node) : '')).join('\n'));
      if (title !== head.title) head = { ...head, title };
      const key = JSON.stringify(head);
      if (key !== sentHead) {
        sentHead = key;
        send('head', head);
      }
    }
    indexes.forEach((index, i) => publish(index, quality[i] ?? EMPTY_STACK));
  };
  if (phoneCard) {
    shown.set(0, phoneCard);
    sentNode.set(0, JSON.stringify(phoneCard));
    arrival.push(0);
    sendRaw('node', { index: 0, node: phoneCard });
  } else if (opening) {
    const line: CardNode = { type: 'text', text: `${opening.value}.`, size: 'lg' };
    shown.set(0, opening);
    shown.set(1, line);
    sentNode.set(0, JSON.stringify(opening));
    sentNode.set(1, JSON.stringify(line));
    arrival.push(0, 1);
    sendRaw('node', { index: 0, node: opening });
    sendRaw('node', { index: 1, node: line });
  }
  const officialQuestion = questionOf();
  const officialRows = designReq.search.results.slice();
  const officialTask = isOfficialHow(officialQuestion)
    ? officialHowCard(officialQuestion, officialRows).catch(() => undefined)
    : Promise.resolve(undefined);
  const summary = await designer(designReq, env, {
    thinking: () => send('thinking', {}),
    layout: (regions) => send('layout', regions),
    head: (h) => {
      const question = compareSides(designReq.query).length >= 2 ? designReq.query : questionOf();
      const locked = designReq.person?.name || priorEntity(designReq.context)?.name;
      // A picked person is titled with their name even when the layout is not already a profile.
      // An ask about something of theirs ("Jensen Huang net worth") keeps that in the title.
      const aboutPerson = !!locked && (designReq.pattern === 'profile' || !!designReq.person || isPersonAsk(question));
      const title = designReq.pattern === 'compare' ? comparisonTitle(question, h.title) : personCardTitle(question, h.title, aboutPerson ? locked : undefined);
      head = title === h.title ? h : { ...h, title };
      // The live chart shows the price. A subtitle saying none came back is false.
      if (designReq.ticker && deniesPrice(head.subtitle)) head = { ...head, subtitle: undefined };
      // The chart draws a dollar sign. The card text has to carry it too, or a USD quote scores as if it had no price.
      const ticker = designReq.ticker?.type === 'ticker' ? designReq.ticker : undefined;
      if (ticker?.currency === 'USD' && ticker.kind !== 'fx' && ticker.kind !== 'index' && !/\$\s?\d/.test(`${head.title ?? ''} ${head.subtitle ?? ''}`)) {
        head = { ...head, subtitle: `$${priceText(ticker.series.price)}` };
      }
      // "Chair and CEO since October 2014": each role keeps the start date its sources give.
      if (head.subtitle) {
        const subtitle = withRoleDates(head.subtitle, factCorpus);
        if (subtitle !== head.subtitle) head = { ...head, subtitle };
      }
      publishReadings();
    },
    node: (node, index) => {
      const finished = withFinishedSentences(node);
      if (!finished) return;
      node = finished;
      if (req.website) node = withWebsite(node, req.website);
      const priorNodes = [...shown].filter(([at]) => at !== index).map(([, n]) => n);
      const keptNode = withoutRepeatedCallouts(node, priorNodes);
      if (!keptNode) return;
      node = keptNode;
      if (designReq.priorBody?.length && compareSides(designReq.query).length >= 2) {
        const named = keepComparedProducts(designReq.priorBody, new Map([[index, node]]), designReq.query, designReq.priorImages);
        if (named?.[0]) node = named[0].node;
      }
      if (node.type === 'actions') {
        const clean = withoutLeakActions(node);
        if (!clean) return;
        const kept = distinctActions(clean, choicesIn([...shown.values()]), subject);
        if (!kept) return;
        node = kept;
      }
      shown.set(index, node);
      const denied = dropShownDenials(shown);
      if (denied) {
        for (const patch of denied) shown.set(patch.index, patch.node);
      }
      const choices = choicesIn([node]);
      if (choices.length) {
        for (const [at, prior] of shown) {
          if (prior.type !== 'actions') continue;
          const kept = distinctActions(prior, choices, subject);
          if (kept === prior) continue;
          if (kept) shown.set(at, kept);
          else shown.set(at, { type: 'actions', items: [] });
        }
      }
      publishReadings();
    },
    followups: (items) => {
      followups = usefulFollowups(items, head?.title, req.followup?.question ?? req.query);
      if (followups.length) send('followups', followups);
    },
    credit: (credit) => send('credit', credit),
    beginReview: !chat && req.followup?.mode !== 'refine' ? () => {
      pendingReview = (async () => {
        // The gap search had the whole design to finish; a late one is skipped, never waited for.
        const found = await Promise.race([gapRows, new Promise<SearchResult[]>((resolve) => setTimeout(() => resolve([]), 150))]);
        const at = new Map(designReq.search.results.map((row, index) => [normalizeUrl(row.url), index]));
        const merged = found.filter((row) => at.has(normalizeUrl(row.url)));
        if (merged.length) {
          const results = [...designReq.search.results];
          for (const row of merged) {
            const index = at.get(normalizeUrl(row.url))!;
            const prior = results[index]!;
            // First, since the review reads the start of each snippet.
            if (row.snippet && !(prior.snippet ?? '').includes(row.snippet)) results[index] = { ...prior, snippet: `${row.snippet} … ${prior.snippet ?? ''}`.trim() };
          }
          designReq.search = { ...designReq.search, results };
        }
        const have = new Set([...designReq.search.results, ...addedRows].map((row) => normalizeUrl(row.url)));
        const extra = found.filter((row) => !have.has(normalizeUrl(row.url)));
        if (extra.length || merged.length) {
          addedRows = [...addedRows, ...extra];
          addedSources = addedRows.length;
          send('search', { ...designReq.search, results: [...designReq.search.results, ...addedRows] });
        }
        return reviewCard({
          query: designReq.followup?.question ?? designReq.query,
          context: designReq.context,
          brief: designReq.brief,
          results: designReq.search.results,
          extra: addedRows,
          pages: [...designReq.pages, ...await latePages(designReq.search.results, designReq.pages, scope)],
          isLive: isLiveRow,
          head,
          nodes: shown,
          followups,
        }, env);
      })();
    } : undefined,
  });
  mark(scope.ledger, 'designed');
  // The review ran while pictures were resolving. Apply it before done when it already
  // landed; otherwise publish the card and correct it in place when the review arrives.
  const arrived = pendingReview
    ? await Promise.race([
        pendingReview.then((review) => ({ ready: true as const, review })),
        new Promise<{ ready: false; review: undefined }>((resolve) => setTimeout(() => resolve({ ready: false, review: undefined }), 1200)),
      ])
    : { ready: true as const, review: undefined };
  // A review fix may cite a row a later search added (the fee a gap search found); it is grounded against those too.
  const withAdded = (): DesignRequest => (addedRows.length
    ? { ...designReq, search: { ...designReq.search, results: [...designReq.search.results, ...addedRows] } }
    : designReq);
  const separateObjects = () => {
    publishAll(unblendObjects(shown, designReq.priorBody ?? [], designReq.search.results));
  };
  // The figure the question turns on ("the fee" of a renewal, "income limits" in an IRA table) is on the card. When a
  // source line states it and the card shows none of its amounts, that line goes under the lead, cited.
  const showAskedFigure = async () => {
    const question = designReq.followup?.question ?? designReq.query;
    if (chat || !figureItem(question)) return;
    // Gap-search rows count too: the line naming the joint range can be one the review's search brought back. So do
    // pages read by now, without waiting on the ones still loading.
    const read = [...designReq.pages, ...await latePages(designReq.search.results, designReq.pages, scope, 0)];
    const rows = withAdded().search.results;
    // A page's own lines come after the snippets': a long page names more of the question's words in passing.
    const snippets = askedFigureLines(question, rows);
    const paged = read.length ? askedFigureLines(question, withPageText(rows, read)) : undefined;
    const found = snippets || paged
      ? { item: (snippets ?? paged)!.item, lines: [...(snippets?.lines ?? []), ...(paged?.lines ?? []).filter((line) => !snippets?.lines.some((before) => line.amounts.every((amount) => before.amounts.includes(amount))))] }
      : undefined;
    if (!found) return;
    // "40 mg per kg" on the card is the "40 mg/kg" a page states.
    const plain = (raw: string) => raw.toLowerCase().replace(/(\d),(?=\d{3})/g, '$1').replace(/milligrams?/g, 'mg').replace(/kilograms?/g, 'kg').replace(/\s*per\s*/g, '/').replace(/\s+/g, '');
    const text = plain(JSON.stringify([...shown.values()]));
    const shows = (amount: string) => text.includes(plain(amount));
    // Up to two lines with an amount the card does not show: the single filer's range may be there and the joint one not.
    // A card that already gives a safe intake has the figure: a second body's limit would only crowd it.
    if (found.item === 'daily intake' && found.lines.some((line) => line.amounts.some(shows))) return;
    const missing = found.lines.filter((line) => !line.amounts.every(shows)).slice(0, 2);
    if (!missing.length) return;
    const leadIndex = [...shown.keys()].sort((a, b) => a - b).find((i) => !['citations', 'actions', 'ticker', 'choices', 'diagram'].includes(shown.get(i)!.type));
    if (leadIndex === undefined) return;
    const label = found.item.charAt(0).toUpperCase() + found.item.slice(1);
    const note: CardNode = { type: 'callout', tone: 'default', icon: found.item === 'daily intake' ? 'shield-check' : 'receipt', title: found.item === 'daily intake' ? 'Acceptable daily intake' : label, text: missing.map((line) => `${line.line.replace(/\s*\[\d+\]\s*$/, '').replace(/[.;,]?\s*$/, '.')} [${line.n}]`).join(' ') };
    console.log(JSON.stringify({ zo: 'asked-figure', item: found.item, n: missing.map((line) => line.n) }));
    publish(leadIndex, { type: 'stack', direction: 'col', gap: 'sm', children: [shown.get(leadIndex)!, note] });
  };
  const searchGaps = async () => {
    const question = designReq.followup?.question ?? designReq.query;
    // Finished cells stay on screen. A placeholder is the wait, before those cells exist.
    const gaps = cardGaps(shown).filter((gap) => gap.missing);
    if (!gaps.length) return;
    const originals = new Map<number, CardNode>();
    for (const gap of gaps) {
      const node = shown.get(gap.index);
      if (node && !originals.has(gap.index)) originals.set(gap.index, node);
    }
    // A versus card searches each side's missing figure on its own ("Sony WF-1000XM5 battery"): a search for the whole
    // question brings back versus pages, and a number there can be the other side's.
    const sides = [...new Set(gaps.map((gap) => gap.side).filter((side): side is string => !!side))];
    const versus = compareSides(question).length >= 2 && sides.length > 0;
    const life = gaps.some((gap) => isLifeLabel(gap.label));
    // The question asks for battery life and the side tiles are still empty: search the maker even though no life row was drawn.
    const askedLife = /\bbattery[\s-]+life\b|\bvideo playback\b|\bendurance\b/i.test(question);
    const seekLife = life || askedLife;
    const queries = versus || seekLife
      ? sides.slice(0, 2).map((side) => {
          const own = gaps.filter((gap) => gap.side === side);
          return seekLife ? (makerPlaybackQuery(side) ?? gapSearchQuery(side, own)) : gapSearchQuery(side, own);
        })
      : [gapSearchQuery(question, gaps)];
    try {
      if (seekLife) for (const _side of sides.slice(0, 2)) searchRoom(scope);
      const searched = await Promise.all(queries.map((query) => Promise.race([
        searchWithLate({ q: query, freshness: 'any', count: 6, lite: true }, env, scope).catch(() => null),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000)),
      ])));
      const rows = searched.flatMap((found) => found?.response.results ?? []);
      console.log(JSON.stringify({ zo: 'cell-search', queries, rows: rows.length, gaps: gaps.map((gap) => `${gap.side ?? ''}: ${gap.label}`) }));
      if (!rows.length && !seekLife) return;
      const have = new Set([...designReq.search.results, ...addedRows].map((row) => row.url));
      const add = rows.filter((row, at) => row.url && !have.has(row.url) && rows.findIndex((other) => other.url === row.url) === at).slice(0, versus ? 6 : 4);
      const base = designReq.search.results.length + addedRows.length;
      if (add.length) {
        addedRows = [...addedRows, ...add];
        addedSources = addedRows.length;
        send('search', { ...designReq.search, results: [...designReq.search.results, ...addedRows] });
        send('peek', add.slice(0, 4).map(({ title, url, domain, date }) => ({ title, url, domain, date })));
      }
      if (seekLife) {
        const pool = [...designReq.search.results, ...addedRows];
        const specs: SearchResult[] = [];
        await Promise.all(sides.slice(0, 2).map(async (side) => {
          const host = probeHost(makerPlaybackQuery(side) ?? '');
          const page = makerPageToRead(side, host, pool);
          const read = async (url: string) => {
            const text = await directPageText(url, 4000, 'video playback', 8000);
            return text && playbackHours(text) ? text : '';
          };
          try {
            if (page?.url) {
              const text = await read(page.url);
              if (text) {
                page.content = text;
                return;
              }
            }
            const url = makerSpecsUrl(side);
            if (!url || url === page?.url) return;
            const text = await read(url);
            const hours = text ? playbackHours(text) : undefined;
            if (text && hours) specs.push({ title: `${side} - Technical Specifications`, url, domain: host, snippet: hours, content: text, engines: ['web'] });
          } catch {
            // The page did not load. The cell stays as it is.
          }
        }));
        if (specs.length) {
          addedRows = [...addedRows, ...specs];
          addedSources = addedRows.length;
          send('search', { ...designReq.search, results: [...designReq.search.results, ...addedRows] });
        }
      }
      const byIndex = new Map<number, PieceGap[]>();
      for (const gap of gaps) {
        const list = byIndex.get(gap.index) ?? [];
        list.push(gap);
        byIndex.set(gap.index, list);
      }
      for (const [index, pieces] of byIndex) {
        const original = originals.get(index);
        if (!original) continue;
        let next = original;
        const pool = [...designReq.search.results, ...addedRows];
        for (const gap of pieces) {
          const host = isLifeLabel(gap.label) || (askedLife && gap.whole) ? probeHost(makerPlaybackQuery(gap.side ?? '') ?? '') : '';
          if (host) {
            const cited = makerPlaybackCite(gap.side ?? '', host, pool);
            if (cited) next = settleGap(next, gap, cited);
            continue;
          }
          const cited = add.length ? citeForGap(gap, add) : undefined;
          const text = cited?.replace(/\[(\d+)\]$/, (_match, n: string) => `[${base + Number(n)}]`);
          next = settleGap(next, gap, text);
        }
        if (JSON.stringify(next) === JSON.stringify(original)) continue;
        publish(index, next);
      }
    } catch (err) {
      console.log(JSON.stringify({ zo: 'gap-search', error: err instanceof Error ? err.message : 'failed' }));
    }
  };
  const restoreKeptProducts = () => {
    if (!designReq.priorBody?.length) return;
    const question = compareSides(designReq.query).length >= 2 ? designReq.query : (designReq.followup?.question ?? designReq.query);
    publishAll(keepComparedProducts(designReq.priorBody, shown, question, designReq.priorImages));
  };
  const settleComparison = () => {
    // A scoreboard card's teams are not products: no side tiles, side photos or spec rows for them.
    const scoreCard = designReq.search.results.some(isLiveScoreRow);
    const question = compareSides(designReq.query).length >= 2 ? designReq.query : (designReq.followup?.question ?? designReq.query);
    if (designReq.pattern === 'compare' && !scoreCard) {
      const title = comparisonTitle(question, head?.title ?? question);
      if (head && title !== head.title) {
        head = { ...head, title };
        send('head', head);
      }
      const withPages = {
        ...designReq.search,
        results: designReq.search.results.map((row, index) => {
          const page = designReq.pages.find((item) => item.n === index + 1);
          return page?.text && !row.content ? { ...row, content: page.text.slice(0, 4000) } : row;
        }),
      };
      publishAll(comparisonRepair(question, withPages, shown));
    }
    restoreKeptProducts();
    if (!scoreCard && designReq.priorBody?.length && compareSides(question).length >= 2) publishAll(restoreSideTiles(designReq.priorBody, shown, question));
    if (designReq.followup?.question && compareSides(designReq.query).length >= 2) {
      publishAll(appendAskedFact(designReq.followup.question, designReq.query, shown, designReq.search));
    }
    publishAll(dropShownDenials(shown));
    const extra = scoreCard ? undefined : missingSideNode(question, [...shown.values()], designReq.search);
    if (extra) publish(Math.max(-1, ...shown.keys()) + 1, extra);
  };
  const memberSources = () => req.search.results.map((row, i) => {
    const page = pages.find((item) => item.n === i + 1);
    return { title: row.title, url: row.url, text: `${row.snippet ?? ''} ${page?.text ?? ''} ${row.content ?? ''}` };
  });
  const settleFacts = () => {
    const indexes = [...shown.keys()].sort((a, b) => a - b);
    const nodes = indexes.map((index) => shown.get(index)!);
    // A computed figure uses the facts the card already shows. A figure from the raw pages,
    // or a hero the model wrote without those facts, changes from draw to draw.
    const grounded = cardFacts(req.query, nodes);
    // Half of a two-part answer ("who is the CEO, and how long") does not replace the hero that answers the other half:
    // when the card never states it, it goes in a row under that hero.
    if (grounded?.hint) {
      const said = [grounded.lead, ...(grounded.accept ?? [])].map((value) => value.toLowerCase());
      if (nodes.some((node) => said.some((value) => JSON.stringify(node).toLowerCase().includes(value)))) return;
      const at = nodes.findIndex((node) => JSON.stringify(node).includes('"type":"hero"'));
      if (at < 0) return;
      publish(indexes[at]!, { type: 'stack', direction: 'col', gap: 'md', children: [nodes[at]!, { type: 'keyvalue', items: [{ label: grounded.label, value: grounded.lead }] }] });
      return;
    }
    if (!grounded) {
      const abstained = abstainComputed(req.query, nodes);
      abstained?.forEach((node, i) => {
        if (node !== nodes[i]) publish(indexes[i]!, node);
      });
      for (const index of indexes) {
        const node = shown.get(index);
        if (!node || node.type !== 'hero' || !unsupportedYear(req.query, factCorpus, node.value)) continue;
        publish(index, { ...node, value: 'Not stated' });
        break;
      }
      return;
    }
    const led = placeFactLead(nodes, grounded) ?? nodes;
    const next = alignFactProse(led, grounded) ?? led;
    if (next === nodes) return;
    // A new lead goes above the first component in that same slot. Nothing below moves.
    const placed = next.length === nodes.length + 1 && nodes.length ? [{ type: 'stack' as const, direction: 'col' as const, gap: 'md' as const, children: [next[0]!, next[1]!] }, ...next.slice(2)] : next;
    if (placed.length !== nodes.length) return;
    placed.forEach((node, i) => {
      if (node !== nodes[i]) publish(indexes[i]!, node);
    });
  };
  const settleMembers = () => {
    const indexes = [...shown.keys()].sort((a, b) => a - b);
    const nodes = indexes.map((index) => shown.get(index)!);
    const next = groundMembers(req.query, nodes, memberSources());
    if (!next) return;
    let extra = Math.max(...indexes, -1);
    next.forEach((node, i) => {
      const index = indexes[i];
      if (index === undefined) publish((extra += 1), node);
      else if (node !== nodes[i]) publish(index, node);
    });
  };
  // A "what would I pay with tax" card leads with the taxed total, not the bare price beside a rate.
  const leadTotal = () => {
    const indexes = [...shown.keys()].sort((a, b) => a - b);
    const nodes = indexes.map((index) => shown.get(index)!);
    const asked = designReq.followup?.question ?? designReq.query;
    const official = salesTax(asked, claimSources(designReq.search.results, pages));
    const next = leadTaxedTotal(questionOf(), nodes, { priorNodes: designReq.priorBody, officialRate: official?.rate });
    next?.forEach((node, i) => {
      if (node !== nodes[i]) publish(indexes[i]!, node);
    });
  };
  const alignRates = () => {
    const asked = designReq.followup?.question ?? designReq.query;
    const sources = claimSources(designReq.search.results, pages);
    for (const [index, node] of [...shown.entries()]) {
      const next = agreeOfficialRate(node, asked, sources);
      if (next !== node) publish(index, next);
    }
  };
  // A review fix or a gap search sends its own node after the collapsed card. Publish the
  // fee rows again so that send is not the one left on screen.
  // A live quote card shows the day and 52-week ranges its feed states. The model is asked to, and often skips
  // them for a note instead; they go under the first component, so what is already on screen above them stays put.
  const settleQuoteRanges = () => {
    if (!live || !feedRow) return;
    const ticker = shownTicker?.type === 'ticker' ? shownTicker : undefined;
    const grid = quoteRanges(`${feedRow.snippet ?? ''}`, designReq.search.results.indexOf(feedRow) + 1, ticker?.currency);
    if (!grid || grid.type !== 'grid') return;
    const indexes = [...shown.keys()].sort((a, b) => a - b);
    // A range tile the model left without a figure ("Day range | USD") takes the feed's.
    const feedTile = (label: string) => grid.children.find((tile) => tile.type === 'tile' && tile.label.toLowerCase() === label.toLowerCase().replace(/\s+/g, ' ').trim());
    let filled = false;
    const fill = (node: CardNode): CardNode => {
      if (node.type === 'tile' && !node.value?.trim()) {
        const from = feedTile(node.label);
        if (from?.type === 'tile') {
          filled = true;
          return { ...node, value: from.value, sub: node.sub || from.sub, source: from.source };
        }
      }
      if ('children' in node && Array.isArray(node.children)) {
        const children = node.children.map(fill);
        return children.some((child, i) => child !== node.children[i]) ? ({ ...node, children } as CardNode) : node;
      }
      return node;
    };
    for (const index of indexes) {
      const node = shown.get(index)!;
      const next = fill(node);
      if (next !== node) publish(index, next);
    }
    if (filled) return;
    // Chips and citations can name a range ("Day range" as a search to try); only the answer itself counts as showing one.
    const answer = indexes.map((index) => shown.get(index)!).filter((node) => !['actions', 'citations', 'choices'].includes(node.type));
    if (/day range|52-week/i.test(answer.map((node) => JSON.stringify(node)).join(' '))) return;
    const lead = indexes.find((index) => !['citations', 'actions', 'ticker', 'choices'].includes(shown.get(index)!.type));
    // A card that is only the widget and chips takes the ranges under the widget, in its own slot.
    const at = lead ?? indexes.find((index) => shown.get(index)!.type === 'ticker');
    if (at === undefined) return;
    const node = shown.get(at)!;
    publish(at, isBlankLayout(node) ? grid : { type: 'stack', direction: 'col', gap: 'md', children: [node, grid] });
  };
  const republishFees = () => {
    const question = questionOf();
    const indexes = [...shown.keys()].sort((a, b) => a - b);
    const sources = claimSources(designReq.search.results, designReq.pages);
    const next = presentNamedCharges(question, oneNamedCharge(question, indexes.map((index) => shown.get(index))), sources);
    indexes.forEach((index, i) => publish(index, next[i] ?? EMPTY_STACK));
  };
  if (arrived.ready && arrived.review) applyReview(send, publish, withAdded(), shown, arrived.review, started);
  settleComparison();
  settleFacts();
  settleMembers();
  publishReadings();
  alignRates();
  leadTotal();
  restoreKeptProducts();
  settleQuoteRanges();
  const askedNames = designReq.followup?.question && wantsNamedList(designReq.followup.question)
    ? designReq.followup.question
    : designReq.query;
  if (wantsNamedList(askedNames) && !cardCitesName(askedNames, [...shown.values()], designReq.search.results)) {
    // The names take the lead slot. The other components stay where they are.
    const lead = [...shown.keys()].sort((a, b) => a - b).find((index) => !['citations', 'actions', 'ticker'].includes(shown.get(index)!.type));
    if (lead !== undefined) publish(lead, namedListNode(askedNames, designReq.search.results));
  }
  if (!chat && !priced && !phonePriceAsk(req.query)) await searchGaps();
  separateObjects();
  republishFees();
  await showAskedFigure();
  // A price is a price on a day: a shopping or price card says when its prices were read.
  if (head && !chat && (shoppingAsk(questionOf()) || /\b(?:price|prices|cost|costs|how much|cheaper|deals?)\b/i.test(questionOf()))
    && /\$\s?\d/.test(JSON.stringify([...shown.values()].filter((node) => node.type !== 'actions' && node.type !== 'choices')))
    && !/\bas of\b/i.test(head.subtitle ?? '')) {
    const day = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' });
    head = { ...head, subtitle: head.subtitle ? `${head.subtitle} · prices as of ${day}` : `Prices as of ${day}` };
    send('head', head);
  }
  await offeredLoaded;
  if (choicesFor && !offered) {
    const choices = [...shown.values()].find((node) => node.type === 'choices');
    if (choices) keepChoices(choicesFor, choices, scope.waitUntil);
  }
  let officialBody: CardNode[] | undefined;
  const settleHowTo = async () => {
    const question = questionOf();
    const indexes = [...shown.keys()].sort((a, b) => a - b);
    const rows = [...designReq.search.results, ...addedRows];
    const publishBody = (next: readonly CardNode[]) => {
      indexes.forEach((index, i) => publish(index, next[i] ?? EMPTY_STACK));
      let at = Math.max(-1, ...shown.keys());
      for (let i = indexes.length; i < next.length; i++) publish(++at, next[i]!);
    };
    if (isOfficialHow(question)) {
      if (officialBody === undefined) {
        const picked = pickOfficialResult(question, rows);
        const early = question === officialQuestion ? pickOfficialResult(question, officialRows) : undefined;
        const same = !!picked && !!early && rows[picked - 1]?.url === officialRows[early - 1]?.url;
        try {
          officialBody = (same ? await officialTask : await officialHowCard(question, rows)) ?? [];
        } catch {
          officialBody = [];
        }
      }
      // A step that is not on the official page is not shown.
      publishBody(officialBody);
      return;
    }
    const next = shapeHowTo(question, indexes.map((index) => shown.get(index)), howSources(rows, designReq.pages));
    if (!next) return;
    publishBody(next);
  };
  const settleCitations = () => {
    const count = designReq.search.results.length + addedSources;
    const refs = citationRefs([...shown.values()], count);
    if (!refs.length) return;
    const existing = [...shown.entries()].find(([, node]) => node.type === 'citations');
    if (existing && existing[1].type === 'citations') {
      const have = existing[1].refs.filter((n) => n >= 1 && n <= count);
      const merged = [...new Set([...have, ...refs])].sort((a, b) => a - b).slice(0, 12);
      if (merged.join() !== have.join()) publish(existing[0], { type: 'citations', refs: merged });
      return;
    }
    publish(Math.max(-1, ...shown.keys()) + 1, { type: 'citations', refs });
  };
  const settleVendor = () => {
    for (const patch of vendorPlanPatches(designReq.query, designReq.search.results, shown)) publish(patch.index, patch.node);
  };
  const settleAsked = () => {
    const indexes = [...shown.keys()].sort((a, b) => a - b);
    const next = fitAskedNodes(designReq.query, designReq.search.results, indexes.map((index) => shown.get(index)!));
    indexes.forEach((index, i) => {
      if (JSON.stringify(next[i]) !== JSON.stringify(shown.get(index))) publish(index, next[i]!);
    });
  };
  await settleHowTo();
  settleVendor();
  settleAsked();
  settleCitations();
  const settleHeroText = () => {
    const indexes = [...shown.keys()].sort((a, b) => a - b);
    const next = agreeCard(indexes.map((index) => shown.get(index)!));
    indexes.forEach((index, i) => {
      if (JSON.stringify(next[i]) !== JSON.stringify(shown.get(index))) publish(index, next[i]!);
    });
  };
  settleHeroText();
  send('done', { ...summary, pagesRead: pages.length, ms: Date.now() - started, ...(designReq.search.results.some(isLiveScoreRow) ? { live: true } : {}) });
  if (pendingReview && !arrived.ready) {
    const review = await pendingReview;
    if (review) applyReview(send, publish, withAdded(), shown, review, started);
    settleComparison();
    settleFacts();
    settleMembers();
    publishReadings();
    alignRates();
    // A late review republishes the model's own lead; the taxed total goes back on top of it.
    leadTotal();
    restoreKeptProducts();
    separateObjects();
    await showAskedFigure();
    const question = compareSides(designReq.query).length >= 2 ? designReq.query : (designReq.followup?.question ?? designReq.query);
    if (!designReq.search.results.some(isLiveScoreRow)) publishAll(placeSidePhotos(question, shown, designReq.search.images));
    republishFees();
    mark(scope.ledger, 'reviewed');
  } else if (pendingReview) {
    mark(scope.ledger, 'reviewed');
  }
  if (!chat && !priced) {
    try {
      const patch = await reviewComponents({
        query: designReq.followup?.question ?? designReq.query,
        results: designReq.search.results,
        pages: designReq.pages,
        head,
        nodes: shown,
      }, env, async (query) => {
        const found = await Promise.race([
          searchWithLate({ q: query, freshness: 'any', count: 4, lite: true }, env, scope),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000)),
        ]);
        return found?.response.results ?? [];
      });
      if (patch) publish(patch.index, patch.node);
    } catch (err) {
      console.log(JSON.stringify({ zo: 'precision-review', failed: String(err).slice(0, 120) }));
    }
  }
  await settleHowTo();
  settleVendor();
  settleAsked();
  settleCitations();
  // A later change in this price notifies watches. The card itself is already published.
  if (!chat) {
    const body = [...shown.entries()].sort((a, b) => a[0] - b[0]).map(([, node]) => node);
    scope.waitUntil?.(noteSeenCard(env, { title: head?.title ?? '', body }).catch(() => undefined));
  }
}

/** The finished card, read once against the goal: wrong nodes are corrected in place. */
function applyReview(send: Send, publish: Publish, req: DesignRequest, shown: Map<number, CardNode>, review: Review, started: number) {
  const at = Date.now();
  if (review.followups) send('followups', review.followups);
  let fixed = 0;
  for (const fix of review.fixes) {
    if (shown.get(fix.index)?.type === 'ticker') continue;
    const before = shown.get(fix.index);
    const gated = gateNode(fix.node, req);
    if (!gated) continue;
    const accepted = keepShownComponent(before, gated);
    if (before && accepted === before) continue;
    // A correction never takes a figure away: a replacement with fewer amounts than the node it replaces ("Student
    // $6.99" turned into "Not stated") lost a supported fact, so the node on screen stays.
    const amounts = (node: unknown) => (JSON.stringify(node).match(/[$€£]\s?\d|\d+(?:\.\d+)?\s?%/g) ?? []).length;
    if (before && amounts(accepted) < amounts(before)) continue;
    publish(fix.index, keepPictures(before, accepted) as CardNode);
    fixed++;
  }
  const warning = review.note ? gateNode({ type: 'callout', tone: 'warning', icon: 'triangle-alert', text: review.note }, req) : undefined;
  const leadIndex = [...shown.keys()].sort((a, b) => a - b).find((i) => !['actions', 'citations'].includes(shown.get(i)!.type));
  const lead = leadIndex === undefined ? undefined : shown.get(leadIndex);
  const isCallout = (node: CardNode | undefined) => node?.type === 'callout' || (node?.type === 'stack' && node.children.some((child) => child.type === 'callout'));
  const leadWarns = isCallout(lead);
  if (warning && leadIndex !== undefined && !leadWarns) {
    const lead = shown.get(leadIndex)!;
    const wrapped: CardNode = { type: 'stack', direction: 'col', gap: 'sm', children: [warning, lead] };
    if (keepShownComponent(lead, wrapped) !== lead) publish(leadIndex, wrapped);
  }
  console.log(JSON.stringify({ zo: 'review', ok: review.ok, problems: review.problems, fixed, followups: !!review.followups, warned: !!warning, ms: Date.now() - at, total: Date.now() - started }));
}

/**
 * The literal question is always the first search. Planner rewrites follow on the same engine,
 * inside the three-call cap (two rewrites leave no room for Wikipedia).
 * Rewritten follow-ups already say what they mean, so they skip the understanding step.
 */
async function searchAndDesign(send: Send, env: Env, query: string, freshness: Freshness, context: string | undefined, started: number, scope: AskScope, rewritten = false, seedRows?: SearchResult[], steer?: { avoid: Set<string>; rejected: string }, keepTicker?: CardNode, priorBody?: CardNode[], priorImages?: ImageResult[], fanout: string[] = [], followQuestion = '', carried: SearchResult[] = []) {
  const unglued = withoutGluedPerson(query);
  if (unglued !== query.trim()) query = unglued;
  const extra = fanout.map((item) => item.trim()).filter((item) => item && item.toLowerCase() !== query.toLowerCase());
  const sideList = compareSideQueries(query);
  const shown = [...sideList, ...extra].filter((item, index, all) => all.findIndex((q) => q.toLowerCase() === item.toLowerCase()) === index);
  // The search the card is about, shown before its sources arrive. A comparison lists each product.
  send('intent', { intent: query, queries: shown.length ? shown : [query] });
  const located = queryWithPlace(query, scope.place);
  if (located !== query) {
    send('rewrite', { query: located });
    query = located;
  }
  // A paper ask already runs the catalogs, so extras and rescue stay off; the intent read still names the card.
  const paper = isPaperAsk(query);
  const understood = rewritten ? Promise.resolve(undefined) : understand(query, env, context).finally(() => mark(scope.ledger, 'understood'));
  // The layout is chosen from the question itself, so it runs with the search instead of after the intent read.
  const planned = planLayout(query, env, {}).then((plan) => {
    send('plan', plan);
    return plan;
  });

  // A named product's price is on its own pricing page. Read that page and skip the web search.
  if (!rewritten) {
    const direct = (await Promise.all([vendorDirect(query), phoneDirect(query), issuerDirect(query)])).find((found) => found);
    if (direct) {
      mark(scope.ledger, 'found');
      send('peek', direct.results.slice(0, PEEK_ROWS).map(({ title, url, domain, date }) => ({ title, url, domain, date })));
      send('search', direct);
      const plan = await planned;
      await design(send, env, {
        query,
        pattern: plan.pattern,
        depth: plan.depth,
        readPages: false,
        search: direct,
      }, started, scope);
      return;
    }
  }

  // Keyless, in parallel with the web search: a price ask is answered from the live quote, not old articles.
  const quoting = liveQuote(query).finally(() => mark(scope.ledger, 'quote'));
  const officialEarly = paper ? undefined : startOfficial(query, env, scope);
  // A product price ask also reads the maker's own store page ("Nintendo Switch 2 price site:nintendo.com").
  const brandProbe = paper ? undefined : brandPriceProbe(query);
  const brandEarly = brandProbe ? Object.assign(startProbe(brandProbe, env, scope)!, { host: probeHost(brandProbe) }) : undefined;
  // A person named with what they do ("Jessica Hamrick DeepMind", a tapped Which-one? choice) is often too
  // little-known for the engines to surface their own website, so guess it from the name while the search runs.
  const siteLookup = !steer && isPersonAsk(query) && contextTerms(query).length ? lookupOwnSite(query) : undefined;
  // The source check needs only rows, so it starts on the literal search's and overlaps the wait for the rewrites'.
  let intentNow: string | undefined;
  void understood.then((x) => { intentNow = x?.intent; });
  let earlyBrief: Promise<EarlyBrief | undefined> | undefined;
  let sourceJudge: Promise<Awaited<ReturnType<typeof judgeSources>>> | undefined;
  const onLiteral = (hits: WebHit[]) => {
    if (earlyBrief) return;
    // A first look at what the search found, shown while the rest of the search and the layout finish.
    const kept = preferSources(query, gateResults(query, hits.map(webRow)).kept);
    send('peek', kept.slice(0, PEEK_ROWS).map(({ title, url, domain, date }) => ({ title, url, domain, date })));
    // Only a quote ask waits on page text. Other asks use the snippets, so a page read here would finish after the card and slow it.
    if (!paper && wantsNamedQuote(query)) {
      scope.prefetch ??= new Map();
      const domains = new Set<string>();
      for (const row of kept) {
        if (scope.prefetch.size >= 4) break;
        const key = normalizeUrl(row.url);
        if (scope.prefetch.has(key) || domains.has(row.domain) || isVideoHost(row.domain) || isSocialHost(row.domain)) continue;
        domains.add(row.domain);
        scope.prefetch.set(key, pageText(row.url, env, 1200, 6000, undefined, scope, query).catch(() => ''));
      }
    }
    if (!paper && !sourceJudge) {
      const snippets = kept.slice(0, 6).map((row) => `${row.title} ${row.snippet ?? ''}`).join('\n');
      sourceJudge = judgeSources(env, query, snippets);
    }
    if (paper) return;
    earlyBrief = quoting.then(async (quote) => {
      const rows = [...(quote ? [quoteRow(quote)] : []), ...kept].slice(0, BRIEF_ROWS);
      const brief = await briefSources({ query, intent: intentNow, context, results: rows, isLive: isLiveRow, shown: quote ? TICKER_SHOWN : undefined }, env);
      mark(scope.ledger, 'brief');
      return brief && { brief, judged: rows };
    });
  };
  const route = routeOf(query);
  scope.ledger.route = route;
  // Fact hops take the rewrite slots first. A two-fact question spends both, even on the quick route.
  const hopList = paper ? [] : hopQueries(query);
  // Both forms of a workplace ask ("Tim at X", "Timothy at X") have to run, or a second person
  // who only shows up under one of them never reaches the picker.
  const places = workplaceQueries(query);
  // A follow-up's extra searches are what the card lacks ("New York City sales tax rate" under a price card): cut at the
  // usual 0.8 s, the rate came in after the card was written. They wait as long as fact hops do.
  const extraWait = hopList.length || places.length || (rewritten && extra.length) ? 1800 : undefined;
  const withHops = (extras: string[]) => {
    const room = extraSearchRoom(route, hopList.length, places.length, compareSides(query).length);
    return moreQueries(query, [...hopList, ...places, ...extras], room);
  };
  const deep = route === 'deep';
  let found: Awaited<ReturnType<typeof searchWithLate>>;
  let u: Awaited<typeof understood>;
  // SPD-C4 (t457): paper/DOI asks also read OpenAlex, in parallel with the web search.
  const scholarly = scholarlyResults(query);
  // Watch asks also read YouTube (keyless), in parallel: web results rarely carry a playable video.
  const videos = recallClips(query);
  // A preseason line lives on the player page, which the web results often miss once the main engine is capped.
  const statLine = playerStatRow(query);
  // A US weather ask reads the National Weather Service forecast while the web search runs.
  const forecast = nwsForecastRow(query);
  // A game ask reads the live scoreboard the same way: a running score is never in the web results.
  const scoreRow = liveScoreRow(query);
  // Searches that need no model ("$rdw" → "RDW stock news today") lead the rewrites.
  const instant = [...tickerQueries(query), ...formalNameQueries(query), ...workplaceQueries(query)];
  const sides = sideList;
  if (!rewritten) {
    // SPD2 (t457): every ask searches its literal words at once; the understood rewrites join the same
    // engine when the intent read lands (~1 s), instead of the whole search waiting for it. A time-sensitive
    // ask takes its literal freshness from its own words; the rewrites use the intent read's.
    const literalFresh = freshness === 'any' ? guessFreshness(query) : freshness;
    const later = understood.then((x) => {
      if (x) send('intent', { intent: x.intent, queries: x.queries });
      const extras = extraQueries(query, x).filter((item) => !scope.bound || !foreignName(item, `${query}\n${scope.bound}`));
      return { more: withHops([...extra, ...sides, ...instant, ...extras]), freshness: freshness === 'any' ? x?.freshness ?? literalFresh : freshness };
    });
    // The asked figure's search ("renew US passport by mail fee") runs on its own beside the main one: as a rewrite it
    // was skipped whenever the fallback engine answered, and the card went out without the fee.
    const figure = paper ? undefined : figureHop(query);
    const figureSearch = figure ? searchWithLate({ q: figure, freshness: 'any', count: 8, lite: true }, env, scope).catch(() => undefined) : undefined;
    // A price ask is answered by the live quote; the rewrites only add the news around it.
    found = await searchWithLate({ q: queriesForAsk(query, []), more: withHops([...extra, ...sides, ...instant]), later, freshness: literalFresh, count: 20, waitExtras: deep && !paper, extrasCutMs: quoteAsk(query) ? QUOTE_EXTRAS_MS : extraWait, onLiteral }, env, scope);
    const figureRows = (await figureSearch)?.response.results.slice(0, 3) ?? [];
    if (figureRows.length) {
      // Third to fifth: the writer sees them, and the literal search's own pages still lead.
      const urls = new Set(figureRows.map((row) => normalizeUrl(row.url)));
      const rest = found.response.results.filter((row) => !urls.has(normalizeUrl(row.url)));
      console.log(JSON.stringify({ zo: 'figure-search', rows: figureRows.length }));
      found = { ...found, response: { ...found.response, results: [...rest.slice(0, 2), ...figureRows, ...rest.slice(2)] } };
    }
    mark(scope.ledger, 'found');
    u = await understood;
  } else {
    u = undefined;
    // Literal question first. Planner rewrites are the later calls, still inside the cap.
    const q = queriesForAsk(query, instant);
    const more = withHops([...extra, ...sides, ...instant]);
    // A follow-up that needs a rate ("with sales tax in New York City") is not answered without the rate's search.
    const needRate = more.some((item) => /\btax rate\b/i.test(item));
    // The rate search also runs on its own, beside the main one: an engine that answers without running extras (the
    // fallback once the main engine's share is spent) left it out, and a clothing page's "4.5% NYC sales tax" is not
    // the combined rate. Its pages lead.
    const rateQuery = needRate ? more.find((item) => /\btax rate\b/i.test(item)) : undefined;
    const rateSearch = rateQuery ? searchWithLate({ q: rateQuery, freshness: 'any', count: 8, lite: true }, env, scope).catch(() => undefined) : undefined;
    found = await searchWithLate({ q, more, freshness: freshness === 'any' ? guessFreshness(query) : freshness, count: 20, extrasCutMs: extraWait, waitExtras: needRate, keyExtras: true, onLiteral }, env, scope);
    const rate = await rateSearch;
    const lead = rate?.response.results.slice(0, 4) ?? [];
    if (lead.length) {
      const urls = new Set(lead.map((row) => normalizeUrl(row.url)));
      console.log(JSON.stringify({ zo: 'rate-search', lead: lead.length }));
      found = { ...found, response: { ...found.response, results: [...lead, ...found.response.results.filter((row) => !urls.has(normalizeUrl(row.url)))] } };
    }
  }
  let results = applyPickGate(query, applyRelevance(query, { ...found.response, query }, scope.ledger));
  // "AI news today" must not lead with last week's launch: past-window rows drop once enough current ones remain.
  const span = freshness !== 'any' ? freshness : stricter(guessFreshness(query), u?.freshness === 'day' || u?.freshness === 'week' ? u.freshness : 'any');
  results = { ...results, results: preferFresh(results.results, span) };
  if (heuristicPattern(query) === 'briefing') results = { ...results, results: sinkFormatWords(query, u?.queries ?? [], results.results) };
  // A paper ask needs the catalog. Anything else uses it only when it has already arrived.
  const scholar = isPaperAsk(query) ? await scholarly : await ifReady(scholarly, [] as Awaited<typeof scholarly>);
  if (scholar.length) results = { ...results, results: withScholarly(scholar, results.results) };
  results = { ...results, results: leadPreprints(query, results.results) };
  results = { ...results, results: dropClinicPages(query, dropStrayDois(query, results.results)) };
  results = foldReadyOfficial(query, results, officialEarly);
  results = await foldBrandPrice(query, results, brandEarly);
  const clips = await ifReady(videos, [] as Awaited<typeof videos>);
  const onModel = clips.filter((clip) => !variantConflict(query, clip));
  if (onModel.length) results = { ...results, results: wantsVideo(query) ? withVideos(onModel, results.results) : withProductClips(onModel, results.results) };
  const quote = quoteAsk(query) ? await quoting : await ifReady(quoting, undefined);
  const live = quote ? quoteRow(quote) : undefined;
  if (live) {
    results = { ...results, results: [live, ...results.results.filter((r) => !isQuoteRow(r))] };
    console.log(JSON.stringify({ zo: 'quote', symbol: quote!.symbol, source: quote!.source, ms: Date.now() - started }));
  }
  // The model says whether these snippets are enough. One more search when they are not.
  // It does not wait out a second round: the call started with the first results.
  const hopUrls: string[] = [];
  if (!paper && results.results.length && (sourceJudge || wantsNamedList(query))) {
    const judged = sourceJudge
      ? await Promise.race([
          sourceJudge,
          new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), wantsNamedList(query) ? 1200 : 400)),
        ])
      : undefined;
    const needNames = wantsNamedList(query) && citedNames(query, results.results.map((row) => `${row.title ?? ''} ${row.snippet ?? ''}`)).length === 0;
    const againQuery = needNames
      ? nameSeekingQuery(query, judged && !judged.enough ? judged.query : undefined)
      : judged && !judged.enough ? judged.query : '';
    if (againQuery && againQuery.toLowerCase() !== query.trim().toLowerCase()) {
      const room = SEARCH_CALL_CAP + (scope.ledger.bonus ?? 0) - searchCalls(scope.ledger);
      if (room < 1) scope.ledger.bonus = (scope.ledger.bonus ?? 0) + (1 - room);
      const again = await searchWithLate({ q: againQuery, freshness: guessFreshness(query), count: 8, lite: true }, env, scope);
      const gated = applyRelevance(againQuery, { ...again.response, query: againQuery }, scope.ledger);
      const add = gated.results.filter((row) => !results.results.some((have) => have.url === row.url)).slice(0, 6);
      if (add.length) {
        for (const row of add) hopUrls.push(row.url);
        results = { ...results, results: leadMemberRows(query, [...add, ...results.results], add.map((row) => row.url)) };
        send('peek', add.slice(0, PEEK_ROWS).map(({ title, url, domain, date }) => ({ title, url, domain, date })));
        send('search', results);
        console.log(JSON.stringify({ zo: 'judge-sources', query: againQuery, added: add.length, names: needNames }));
      }
    }
  }
  let late: Promise<LateExtras> | undefined = found.late;
  const nws = await forecast;
  if (nws) results = { ...results, results: [nws, ...results.results.filter((row) => row.domain !== nws.domain)] };
  const score = await scoreRow;
  if (score) results = { ...results, results: [score, ...results.results.filter((row) => normalizeUrl(row.url) !== normalizeUrl(score.url))] };
  const line = await statLine;
  if (line) {
    const key = normalizeUrl(line.url);
    results = { ...results, results: [line, ...results.results.filter((row) => normalizeUrl(row.url) !== key)] };
  }
  // EN4 part 8: set when the answer is rebuilt from the rows behind a Which-one? pick, so the
  // seed pages get re-read instead of designed from the snippets alone.
  let fromSeeds = false;

  if (!results.results.length) {
    const firstEngines = results.engines;
    const reason = noSourceReason(firstEngines);
    scope.ledger.bonus = 2;
    scope.ledger.empty = reason;
    const relaxed = relaxQuery(query);
    const tryRelaxed = relaxed.length > 0 && relaxed.toLowerCase() !== query.trim().toLowerCase();
    let triedEntity = false;
    let recovered: 'relaxed' | 'entity' | 'knowledge' | 'seeds' | 'none' = 'none';
    // A misspelling is corrected from pages the engines actually returned, including the
    // keyless backup when a keyed engine is at its daily cap. When every provider failed,
    // another search of the same words cannot reveal a spelling.
    if (canRecoverSpelling(firstEngines)) {
      let looked = found;
      let fixed = spellingQuery(query, looked.response.results);
      if (!fixed && !looked.response.results.length) {
        const room = SEARCH_CALL_CAP + (scope.ledger.bonus ?? 0) - searchCalls(scope.ledger);
        if (room < 1) scope.ledger.bonus = (scope.ledger.bonus ?? 0) + (1 - room);
        looked = await searchWithLate({ q: query, freshness: 'any', count: 8, lite: true, ungated: true }, env, scope);
        fixed = spellingQuery(query, looked.response.results);
      }
      if (fixed) {
        send('rewrite', { query: fixed, spelling: true });
        let gated = applyPickGate(fixed, applyRelevance(fixed, { ...looked.response, query: fixed }, scope.ledger));
        let lateHit = looked.late;
        if (!gated.results.length) {
          const againRoom = SEARCH_CALL_CAP + (scope.ledger.bonus ?? 0) - searchCalls(scope.ledger);
          if (againRoom < 1) scope.ledger.bonus = (scope.ledger.bonus ?? 0) + (1 - againRoom);
          const named = await searchWithLate({ q: fixed, freshness: 'any', count: 10, lite: true }, env, scope);
          gated = applyPickGate(fixed, applyRelevance(fixed, { ...named.response, query: fixed }, scope.ledger));
          lateHit = named.late;
        }
        if (gated.results.length) {
          results = gated;
          late = lateHit;
          query = fixed;
          recovered = 'entity';
          console.log(JSON.stringify({ zo: 'spelling', query: fixed, kept: gated.results.length }));
        }
      }
    }
    if (!results.results.length && tryRelaxed) {
      const again = await searchWithLate({ q: relaxed, freshness: 'any', count: 20 }, env, scope);
      const gated = applyPickGate(query, applyRelevance(query, { ...again.response, query }, scope.ledger));
      if (gated.results.length) {
        results = gated;
        late = again.late;
        recovered = 'relaxed';
      }
    }
    if (!results.results.length) {
      // Picked-choice / person+descriptor: search the bare name and gate on the name so
      // context filters never drop every source (live Which-one? taps → no-sources).
      const person = isPersonAsk(query) ? personSubject(query) : '';
      // A long company word that matched nothing is usually a misspelling ("Bleuflame").
      // The two recovery calls learn the spelling the pages use, then search the person
      // with it. The bare name would spend those calls on namesakes.
      const orgWord = person ? distinguishingTerms(query).find((t) => t.length >= 6) : undefined;
      if (orgWord) {
        triedEntity = true;
        const swapped = vowelSwap(orgWord);
        if (swapped) {
          const room = SEARCH_CALL_CAP + (scope.ledger.bonus ?? 0) - searchCalls(scope.ledger);
          if (room < 1) scope.ledger.bonus = (scope.ledger.bonus ?? 0) + (1 - room);
          const guess = `${person} ${swapped[0]!.toUpperCase()}${swapped.slice(1)}`;
          const named = await searchWithLate({ q: guess, freshness: 'any', count: 10, lite: true }, env, scope);
          const kept = applyPickGate(query, applyRelevance(query, { ...named.response, query }, scope.ledger));
          if (kept.results.length) {
            results = kept;
            late = named.late;
            recovered = 'entity';
            console.log(JSON.stringify({ zo: 'entity', spelling: guess, kept: kept.results.length }));
          }
        }
        if (!results.results.length) {
          const room = SEARCH_CALL_CAP + (scope.ledger.bonus ?? 0) - searchCalls(scope.ledger);
          if (room < 2) scope.ledger.bonus = (scope.ledger.bonus ?? 0) + (2 - room);
          const org = contextTerms(query).join(' ');
          const looked = await searchWithLate({ q: org, freshness: 'any', count: 8, lite: true, ungated: true }, env, scope);
          const spelling = correctedPersonQuery(query, looked.response.results);
          if (spelling && spelling.toLowerCase() !== `${person} ${swapped}`.toLowerCase()) {
            const named = await searchWithLate({ q: spelling, freshness: 'any', count: 10, lite: true }, env, scope);
            const kept = applyPickGate(query, applyRelevance(query, { ...named.response, query }, scope.ledger));
            if (kept.results.length) {
              results = kept;
              late = named.late;
              recovered = 'entity';
              console.log(JSON.stringify({ zo: 'entity', spelling, kept: kept.results.length }));
            }
          }
        }
      }
      const entity = (person && person.toLowerCase() !== query.trim().toLowerCase() ? person : '') || entityQuery(query);
      const lower = entity.toLowerCase();
      if (!results.results.length && entity && lower !== query.trim().toLowerCase() && lower !== relaxed.toLowerCase()) {
        triedEntity = true;
        const again = await searchWithLate({ q: entity, freshness: 'any', count: 20 }, env, scope);
        const gateQ = person || query;
        const gated = applyRelevance(gateQ, { ...again.response, query: gateQ }, scope.ledger);
        // The bare-name SERP is other people's pages about half the time: keep only rows about
        // the person the ask named (live "Ray Lee Raycon Founder" built from a funeral home).
        const pickPerson = !!person && distinguishingTerms(query).length > 0;
        const picked = pickPerson ? gated.results.filter((row) => personSourceOk(query, row)) : gated.results;
        const gatedOut = gated.results.length - picked.length;
        if (picked.length) {
          results = { ...gated, results: picked };
          late = again.late;
          recovered = 'entity';
        } else if (pickPerson && !orgWord) {
          // EN4 part 8: the tap that offered these choices is still in hand, so re-ask on the rows
          // behind the picked choice before offering the same choices again (live "Ray Lee Raycon
          // Founder" → the LinkedIn/ZoomInfo rows, never "No results for this search").
          const seeds = !results.results.length && seedRows?.length && isPersonAsk(query) ? pickSeeds(query, seedRows) : undefined;
          if (seeds?.seeds.length) {
            results = { ...results, results: seeds.seeds.map((i) => seedRows![i]!), knowledge: undefined };
            fromSeeds = true;
            recovered = 'seeds';
            console.log(JSON.stringify({ zo: 'entity', pickSeeds: seeds.seeds.length, label: seeds.label }));
          }
        }
        if (person) console.log(JSON.stringify({ zo: 'entity', nameFallback: true, kept: picked.length, gatedOut }));
      }
    }
    if (!results.results.length && seedRows?.length) {
      // A tapped chip names something the card on screen already cited: answer from those rows, not a dead end.
      // A person + detail only takes rows about that very person, never a namesake's that shares the name.
      const person = isPersonAsk(query) ? personSubject(query) : '';
      const term = (person || entityQuery(query) || query).toLowerCase();
      // A picked choice's own rows name that person in full even when they word the detail differently.
      const cited = person && distinguishingTerms(query).length
        ? seedRows.filter((row) => personSourceOk(query, row) || (person.includes(' ') && hasFullPersonName(person, row)))
        : seedRows.filter((row) => `${row.title} ${row.snippet}`.toLowerCase().includes(term));
      if (cited.length) {
        results = { ...results, results: cited, knowledge: undefined };
        fromSeeds = true;
        recovered = 'seeds';
      }
    }
    if (!results.results.length && seedRows?.length) {
      const asked = query.match(/^(?:what|who)\s+(?:is|are)\s+(.+?)\s*\??$/i)?.[1]?.replace(/[?.!]+$/, '').trim() || query.trim();
      const forms = nameForms(asked, seedRows.map((row) => `${row.title} ${row.snippet ?? ''}`).join('\n'))
        .filter((form) => form.toLowerCase() !== asked.toLowerCase())
        .slice(0, 2);
      for (const form of forms) {
        searchRoom(scope);
        const again = await searchWithLate({ q: `${form} price`, freshness: 'any', count: 8, lite: true }, env, scope);
        const kept = rowsAbout(asked, form, again.response.results);
        if (!kept.length) continue;
        results = { ...again.response, results: kept, knowledge: undefined };
        late = again.late;
        recovered = 'relaxed';
        console.log(JSON.stringify({ zo: 'product-form', form, kept: kept.length }));
        break;
      }
    }
    if (!results.results.length && hasLlm(env)) recovered = 'knowledge';
    console.log(JSON.stringify({ zo: 'empty-recovery', reason, providers: engineErrors(firstEngines), relaxed: tryRelaxed, entity: triedEntity, recovered }));
    if (!results.results.length) {
      // EN4 part 8: a person ask never ends in "No results for this search" — the person the ask
      // named is still on screen, so say plainly that nothing more turned up (never choices again).
      const subject = personSubject(query);
      // Only a tapped Which-one? choice or a person + descriptor ask ("Ray Lee BlueFlame AI"): a bare
      // name ask ("Who is Elon Musk") still gets the LLM knowledge answer instead of this one.
      if (isPersonAsk(query) && subject && (seedRows?.length || distinguishingTerms(query).length > 0)) {
        const label = pickSeeds(query, seedRows ?? []).label;
        const detail = askDetail(query, subject);
        console.log(JSON.stringify({ zo: 'entity', pickEmpty: true }));
        send('search', { ...results, results: [] });
        send('head', { title: subject, subtitle: label || detail });
        const text = detail
          ? `I couldn't find a page that connects ${subject} to “${detail}”. Try the full name of the company, school or city.`
          : `I couldn't find more about ${subject}${label ? ` (${label})` : ''} right now.`;
        send('node', { index: 0, node: { type: 'text', text, size: 'lg' } });
        send('done', { engine: 'extractive', removed: 0, pagesRead: 0, ms: Date.now() - started });
        return;
      }
      if (!hasLlm(env)) {
        throw new Error(reason === 'unavailable'
          ? 'Search is unavailable right now. Try again in a few minutes.'
          : 'No results for this search. Try rephrasing.');
      }
      send('search', results);
      send('notice', { kind: 'no-sources', reason });
      const plan = await planned;
      await design(send, env, {
        query,
        pattern: plan.pattern,
        depth: plan.depth,
        readPages: plan.readPages,
        search: results,
        context,
        intent: u?.intent,
        followup: { mode: 'chat', question: query },
      }, started, scope, late);
      return;
    }
  }

  // T444: before building a profile/person card, pick ONE entity from the top
  // results. Ambiguous names return choices instead of a mixed card.
  // The layout model is not on this path: waiting for it is what made the picker take a minute.
  const earlyPattern = heuristicPattern(query);
  // Bare person ask: the exact article and, when the SERP lacks one, the disambiguation page.
  // Both are keyless, so the same name resolves the same way when backup engines change.
  const chosenName = priorEntity(context)?.name;
  if (!live && isPersonAsk(query, earlyPattern) && !contextTerms(query).length && (!chosenName || chosenName === personSubject(query)) && !nameIsTopic(query, results.results)) {
    const name = personSubject(query);
    if (name) {
      const needArticle = !results.results.some((r) => {
        try {
          return decodeURIComponent(new URL(r.url).pathname).replace(/_/g, ' ').toLowerCase() === `/wiki/${name.toLowerCase()}`;
        } catch {
          return false;
        }
      });
      const listed = results.results.find((r) => isDisambiguationPage(r));
      const [wiki, article] = await Promise.all([
        // A search snippet often stops before the other person. The extract is the list.
        listed && middleInitialPerson(`${listed.title ?? ''} ${listed.snippet ?? ''}`, name) ? Promise.resolve(null) : fetchWikiDisambiguation(name).catch(() => null),
        needArticle ? fetchWikiArticle(name).catch(() => null) : Promise.resolve(null),
      ]);
      const extra = [article, wiki].filter((hit): hit is NonNullable<typeof hit> => !!hit);
      if (extra.length) {
        scope.ledger.search.wikipedia += extra.length;
        const rows = extra.map((hit) => ({
          title: hit.title,
          url: hit.url,
          snippet: hit.snippet,
          domain: 'en.wikipedia.org',
          engines: ['wikipedia' as const],
        }));
        const seen = new Set(rows.map((r) => r.url));
        results = { ...results, results: [...rows, ...results.results.filter((r) => !seen.has(r.url))] };
        console.log(JSON.stringify({ zo: 'entity', wikiArticle: !!article, wikiDisambiguation: !!wiki }));
      }
    }
    // EN4: the knowledge panel is a Wikipedia summary of the literal query, so put it in the row
    // list (right after any disambiguation page) and let the entity pick decide whose card it is.
    // No extra call — the panel is already on the search response.
    const panel = knowledgeRow(results.knowledge, results.results);
    if (panel) {
      const at = results.results.findIndex((r) => isDisambiguationPage(r));
      results = {
        ...results,
        results: [...results.results.slice(0, at + 1), panel as SearchResult, ...results.results.slice(at + 1)],
      };
      console.log(JSON.stringify({ zo: 'entity', knowledgeRow: true, title: panel.title }));
    }
  }
  let rejectedSplit: EntityChoice[] | undefined;
  if (steer) {
    // "Not this one": the rejected card's pages go, and the model sorts what is left into the other people.
    const others = results.results.filter((r) => !steer.avoid.has(normalizeUrl(r.url)));
    if (others.length) results = { ...results, results: others, knowledge: undefined };
    rejectedSplit = await splitPeople(personSubject(query), results.results, env, { exclude: steer.rejected, min: 1 });
    if (rejectedSplit?.length === 1) {
      results = { ...results, results: rejectedSplit[0]!.seeds!.map((i) => results.results[i]!) };
      rejectedSplit = undefined;
    }
  }
  const prior = steer ? undefined : priorEntity(context);
  const decision: EntityDecision = live ? { kind: 'skip' } : resolveEntity(query, results.results, { pattern: earlyPattern, prior });
  // Heuristic choices go out immediately. A model pass here waited out a stuck call
  // before the person could tap, which is the slow picker.
  // A given name plus a workplace that no source names is not the company's card,
  // and it is not another employee's roles. The question stays the words they typed.
  if (!steer && decision.kind === 'skip' && !prior && nameWithWorkplace(query)) {
    noteSpelling(send, query, results.results);
    scope.ledger.entity = { kind: 'skip' };
    send('search', results);
    send('head', { title: query.trim(), icon: 'user' });
    send('node', { index: 0, node: { type: 'text', text: 'No source names that person.', size: 'lg' } });
    send('done', { engine: 'extractive', removed: 0, pagesRead: 0, ms: Date.now() - started });
    return;
  }
  const citeChoices = (choices: { seeds?: number[] }[]) => {
    const refs = [...new Set(choices.flatMap((choice) => choice.seeds ?? []))].filter((i) => Number.isInteger(i) && i >= 0 && i < results.results.length).map((i) => i + 1).slice(0, 8);
    if (refs.length) send('node', { index: 0, node: { type: 'citations', refs } });
  };
  if (!steer && decision.kind === 'choices') {
    noteSpelling(send, query, results.results);
    scope.ledger.entity = { kind: 'choices', choices: decision.choices.length };
    send('search', results);
    citeChoices(decision.choices);
    send('done', { engine: 'extractive', removed: 0, pagesRead: 0, ms: Date.now() - started, choices: publicChoices(decision.choices) });
    return;
  }
  // Started before the layout plan is awaited, so a one-word ask waits for the slower of the two, not both.
  const term = !steer && !prior && !context && decision.kind === 'skip' && !results.results.some(isLiveScoreRow) ? bareTerm(query) : undefined;
  const sensesCall = term ? splitSenses(term, results.results, env) : Promise.resolve(undefined);
  const plan = await planned;
  // A bare "who is" for someone without an encyclopedia page, whose namesakes the heuristic dropped:
  // the model may still see several people worth offering ("who is Ed Chu" → oncologist, EPA official, CEO).
  const mixed = !steer && decision.kind === 'single' && !prior && !distinguishingTerms(query).length && mixedIdentities(decision.entity.name, results.results);
  const unsure = mixed || (!steer && decision.kind === 'single' && !prior && decision.dropped.length >= 2 && WHO_ASK.test(query) && !distinguishingTerms(query).length
    && !results.knowledge && !decision.kept.some((i) => /\.wikipedia\.org\//i.test(results.results[i]?.url ?? '')));
  const split = rejectedSplit ?? (unsure ? await splitPeople(decision.entity.name, results.results, env) : undefined);
  const distinct = split && (steer || !samePersonChoices(split, results.results)) ? split : undefined;
  if (distinct) console.log(JSON.stringify({ zo: 'entity', kind: 'choices', choices: distinct.length, by: 'model-over-single' }));
  if (distinct) {
    scope.ledger.entity = { kind: 'choices', choices: distinct.length };
    send('search', results);
    // Choices ride on the done event (FE readChoices() in shared/choices.ts); never cached.
    citeChoices(distinct);
    send('done', { engine: 'extractive', removed: 0, pagesRead: 0, ms: Date.now() - started, choices: publicChoices(distinct) });
    return;
  }
  // A bare word with several meanings ("Cesar": a restaurant, a dog food, a labor leader) is a pick, not one card
  // that guesses or a card that lists the meanings. People's names took the path above.
  const senses = await sensesCall;
  if (senses) {
    console.log(JSON.stringify({ zo: 'entity', kind: 'choices', choices: senses.length, by: 'senses' }));
    scope.ledger.entity = { kind: 'choices', choices: senses.length };
    send('search', results);
    citeChoices(senses);
    send('done', { engine: 'extractive', removed: 0, pagesRead: 0, ms: Date.now() - started, choices: publicChoices(senses) });
    return;
  }
  noteSpelling(send, query, results.results);
  let designContext = context;
  let entityHint: ((entity: string) => EntityHint | undefined) | undefined;
  let boostQuery = query;
  let portraitAgain = false;
  let pattern = plan.pattern;
  let website: number | undefined;
  let person: DesignArgs['person'];
  if (decision.kind === 'single') {
    scope.ledger.entity = { kind: 'single', id: decision.entity.id, dropped: decision.dropped.length };
    console.log(JSON.stringify({ zo: 'entity', kind: 'single', id: decision.entity.id, kept: decision.kept.length, dropped: decision.dropped.length }));
    results = { ...results, results: decision.kept.map((i) => results.results[i]!).filter(Boolean) };
    // EN4: the knowledge panel is the article of one of the kept rows or nothing at all — a
    // namesake's encyclopedia text/photo must never land on another person's card.
    const panel = results.knowledge;
    if (panel && !knowledgeForKept(panel, results.results)) {
      results = { ...results, knowledge: undefined, images: results.images.filter((i) => i.url !== panel.url) };
      console.log(JSON.stringify({ zo: 'entity', knowledgeDropped: true, title: panel.title }));
    }
    const site = await ownSiteFor(query, decision.entity, results.results, siteLookup);
    if (site) {
      const placed = withOwnSite(results.results, site);
      results = { ...results, results: placed.rows };
      website = placed.n;
      designContext = [entityContextLine(decision.entity), `Own website: source [${placed.n}] (${site.domain}); the profile already links it, so no action for it. Prefer it for who they are and what they do now, and cite it.`, context].filter(Boolean).join('\n');
      console.log(JSON.stringify({ zo: 'entity', ownSite: site.engines[0], n: placed.n }));
    } else {
      designContext = [entityContextLine(decision.entity), context].filter(Boolean).join('\n');
    }
    entityHint = entityHintFor(decision.entity, query);
    // Name + the asker's own context ("Ray Lee BlueFlame AI") pulls that person's photos, not a namesake's.
    const askedPlace = contextTerms(query, decision.entity.name);
    const workplace = portraitWorkplace(decision.entity.org, decision.entity.role, askedPlace);
    const marks = portraitMarks(decision.entity.role, workplace);
    portraitAgain = marks.length > 0;
    if (portraitAgain) {
      results = {
        ...results,
        images: results.images.filter((img) => personPage(decision.entity.name, img) && portraitMatches(marks, img)),
      };
    }
    boostQuery = portraitAgain
      ? portraitSearchQuery(decision.entity.name, decision.entity.org, decision.entity.role, askedPlace)
      : (contextTerms(query).length ? query : decision.entity.name);
    // Person singles must be profile cards so image boost + row pictures run (Lead GATE: David Kim / BlueFlame had 0 imgs on answer pattern),
    // unless the ask is about something of theirs ("Jaylen Brown injuries"): that keeps the planned layout.
    if (pattern !== 'profile' && !askTopic(query, decision.entity.name)) {
      pattern = 'profile';
      send('plan', { ...plan, pattern, skeleton: skeletonCard(query, pattern) });
    }
    if (pattern === 'profile') person = { name: decision.entity.name, role: decision.entity.role, org: decision.entity.org };
    // The kept Wikipedia article's own lead image (keyless, 0 Serper). It still goes through the image gate:
    // title/source carry the article title + snippet, so the chosen person's name/org must be on it.
    const wikiRow = results.results.find((r) => /^https:\/\/en\.wikipedia\.org\/wiki\//i.test(r.url) && !isDisambiguationPage(r));
    if (wikiRow && !results.images.some((i) => i.url === wikiRow.url)) {
      const lead = await Promise.race([
        fetchWikiLeadImage(wikiRow.url).catch(() => null),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 500)),
      ]);
      if (lead) {
        scope.ledger.search.wikipedia += 1;
        const pic: ImageResult = {
          url: lead.url,
          thumb: lead.thumb,
          title: lead.title,
          source: [lead.description, wikiRow.snippet].filter(Boolean).join(' — ').slice(0, 300),
          license: 'source',
          credit: 'wikipedia.org',
        };
        results = { ...results, images: [pic, ...results.images] };
        console.log(JSON.stringify({ zo: 'entity', wikiLeadImage: true, title: lead.title }));
      }
    }
  }
  if (compareSides(query).length < 2) {
    const offered = variantChoices(query, found.response.results);
    if (offered) {
      send('head', { title: query });
      send('done', { engine: 'extractive', removed: 0, pagesRead: 0, ms: Date.now() - started, choices: offered });
      return;
    }
  }
  // "Cavs vs 76ers" with that game on the scoreboard asks for the score: lead with it, no side-by-side or ticket prices.
  const gameAsk = results.results.some(isGameScoreRow);
  if (gameAsk && pattern !== 'spotlight') {
    pattern = 'spotlight';
    send('plan', { ...plan, pattern, skeleton: skeletonCard(query, pattern) });
  }
  if (!gameAsk && compareSides(query).length >= 2 && pattern !== 'compare') {
    pattern = 'compare';
    send('plan', { ...plan, pattern, skeleton: skeletonCard(query, pattern) });
  }
  // Each side's "price" and "specs" searches are for products. "Roth IRA vs traditional IRA: contribution limit, tax
  // treatment, income limits" asks about rules, and those searches added six seconds and found nothing to use.
  if (!gameAsk && compareSides(query).length >= 2 && !rulesCompare(query) && !softwarePriceAsk(query)) results = await searchNamedSides(query, results, env, scope, send);
  results = { ...results, results: leadMemberRows(query, leadPreprints(query, results.results), hopUrls) };
  const chargeAsk = /\b(?:tax|taxes|fee|fees|fine|fines|toll|tolls|duty|duties|surcharge|levy|levies)\b/i.test(query);
  const official = chargeAsk
    ? await attachOfficial(query, results, env, scope, officialEarly)
    : topicAuthorityAsk(query)
      ? await foldOfficialWithin(query, results, officialEarly, 700)
      : foldReadyOfficial(query, results, officialEarly);
  if (official !== results) results = official;
  // The pages the card on screen cited stay sources for the follow-up on the same subject: "with NYC sales tax"
  // still has the page that states the Switch 2's $499.99, after the new search found only tax pages.
  if (carried.length) {
    const have = new Set(results.results.map((row) => normalizeUrl(row.url)));
    // The pages that speak to what the follow-up asks ("battery" on "which has better battery life?") are carried
    // first: the battery figures may sit on the card's tenth source, past the first few it cites.
    const asked = threadWords(followQuestion || query);
    const speaks = (row: SearchResult) => [...threadWords(`${row.title} ${row.snippet ?? ''}`)].filter((word) => asked.has(word)).length;
    const ranked = carried.map((row, i) => ({ row, i, n: speaks(row) })).sort((a, b) => b.n - a.n || a.i - b.i).map(({ row }) => row);
    const add = ranked.filter((row) => !have.has(normalizeUrl(row.url))).slice(0, CARRIED_ROWS);
    if (add.length) results = { ...results, results: [...results.results, ...add] };
  }
  // The live scoreboard leads whatever the reranking above did: the score is the answer to a game ask.
  // A page's mid-game score ("Cavaliers 84, 3:08 left in the 3rd") is from earlier: only the scoreboard says the score now.
  const scoreRows = results.results.filter(isLiveScoreRow);
  if (scoreRows.length) {
    results = { ...results, results: [...scoreRows, ...results.results.filter((row) => !isLiveScoreRow(row) && !staleGameRow(row))] };
    designContext = [designContext, 'Scores: the LIVE ESPN scoreboard source is the only current score, clock and game status. Never show a score, quarter or clock from any other source; those are from earlier or from other games.'].filter(Boolean).join('\n');
  }
  if (softwarePriceAsk(query)) results = await attachVendorSources(query, results, env, scope);
  results = await attachIssuerSources(query, results, env, scope);
  results = await attachPhoneSources(query, results);
  send('search', results);
  const boost = imageBoost(pattern, results, env, scope, boostQuery, portraitAgain);
  const crypto = cryptographyHint(query, results.results);
  await design(send, env, { query, pattern, depth: plan.depth, readPages: plan.readPages || deep || fromSeeds, search: results, context: [designContext, crypto].filter(Boolean).join('\n') || undefined, intent: u?.intent, deep, boost, entityHint, person, ticker: quote ? tickerNode(quote) : keepTicker, earlyBrief, website, allowRescue: !isPaperAsk(query), hopUrls, fromFollowup: rewritten && !isPersonAsk(query), followup: followQuestion ? { mode: 'answer', question: followQuestion } : undefined, priorBody, priorImages }, started, scope, late);
}

/** A preview URL the browser can actually show. A blocked page image is not a photo. */
async function imageLoads(url: string): Promise<boolean> {
  const headers = { 'User-Agent': BROWSER_UA, Accept: 'image/*' };
  const picture = (res: Response) => res.ok && (res.headers.get('content-type') ?? '').toLowerCase().includes('image');
  try {
    const head = await fetch(url, { method: 'HEAD', headers, signal: AbortSignal.timeout(1200), redirect: 'follow' });
    if (picture(head)) return true;
    const type = (head.headers.get('content-type') ?? '').toLowerCase();
    if (head.ok && type && !type.includes('image')) return false;
  } catch {
    // Some image hosts reject HEAD and still serve the file.
  }
  try {
    const get = await fetch(url, { method: 'GET', headers, signal: AbortSignal.timeout(1800), redirect: 'follow' });
    const ok = picture(get);
    await get.body?.cancel().catch(() => undefined);
    return ok;
  } catch {
    return false;
  }
}

function previewOf(side: string, row: SearchResult): ImageResult | undefined {
  if (!row.url || !row.image || !/^https:\/\//i.test(row.image)) return undefined;
  if (!acceptProductPhoto(side, row.title ?? '', `${row.snippet ?? ''} ${row.domain ?? ''}`)) return undefined;
  return { url: row.url, thumb: row.image, title: row.title || side, source: row.domain || side, license: 'source' };
}

/** The preview picture on a page about this product. A promo or another product's page is skipped. */
async function productPhoto(side: string, rows: readonly SearchResult[]): Promise<ImageResult | undefined> {
  const matches = rows.filter((row) => row.url && acceptProductPhoto(side, row.title ?? '', `${row.snippet ?? ''} ${row.domain ?? ''}`)).slice(0, 5);
  const found = (await Promise.all(matches.map(async (row) => {
    const thumb = await ogImageOf(row.url, 1600);
    if (!thumb) return previewOf(side, row);
    const loaded = await imageLoads(thumb);
    return { url: row.url, thumb, title: row.title || side, source: row.domain || side, license: 'source' as const, loaded };
  }))).filter((image) => image !== undefined);
  const ready = found.find((image) => !('loaded' in image) || image.loaded);
  const pick = ready ?? found[0];
  if (!pick) return undefined;
  return { url: pick.url, thumb: pick.thumb, title: pick.title, source: pick.source, license: 'source' };
}

function searchRoom(scope: AskScope) {
  const room = SEARCH_CALL_CAP + (scope.ledger.bonus ?? 0) - searchCalls(scope.ledger);
  if (room < 1) scope.ledger.bonus = (scope.ledger.bonus ?? 0) + (1 - room);
}

/** Pages about this product, including a spaced name ("Glow Band") for a one-word side ("Glowband"). */
function rowsAbout(side: string, form: string, rows: readonly SearchResult[]): SearchResult[] {
  return rows.filter((row) => {
    const text = `${row.title} ${row.snippet ?? ''}`;
    return mentionsSide(side, text) || mentionsSide(form, text);
  });
}

/** Side price and photo lookups. Past this, the card uses the rows already in hand. */
const NAMED_SIDE_WAIT_MS = 800;

/** Each named product, including ones already on the card. A missing price is another search of that product. */
async function searchNamedSides(query: string, results: SearchResponse, env: Env, scope: AskScope, send: Send): Promise<SearchResponse> {
  const sides = compareSides(query).slice(0, 4);
  if (sides.length < 2) return results;
  const corpus = results.results.map((row) => `${row.title} ${row.snippet ?? ''}`).join('\n');
  const gathered = Promise.all(sides.map(async (side) => {
    const forms = nameForms(side, `${corpus}\n${side}`);
    let rows: SearchResult[] = [];
    let images: ImageResult[] = [];
    const havePrice = () => stickerPrice(side, { ...results, results: [...rows, ...results.results] });
    const specForm = forms[0];
    const specSearch = specForm
      ? (async () => {
        searchRoom(scope);
        const again = await searchWithLate({ q: `${specForm} specs`, freshness: 'any', count: 5, lite: true }, env, scope);
        return rowsAbout(side, specForm, again.response.results);
      })()
      : Promise.resolve([] as SearchResult[]);
    if (!havePrice()) {
      for (const form of forms) {
        searchRoom(scope);
        const again = await searchWithLate({ q: `${form} price`, freshness: 'any', count: 6, lite: true }, env, scope);
        rows = [...rows, ...rowsAbout(side, form, again.response.results)];
        images = [...(again.response.images ?? []), ...images];
        if (havePrice()) break;
      }
    }
    rows = [...rows, ...(await specSearch)];
    const ownImage = (image: ImageResult) => acceptProductPhoto(side, `${image.title} ${image.source}`);
    images = [...[...rows, ...results.results].flatMap((row) => {
      const preview = previewOf(side, row);
      return preview ? [preview] : [];
    }), ...images.filter(ownImage)];
    // A price already found does not supply this product's photo. Search the name when none is in hand.
    if (!images.some(ownImage)) {
      const form = forms[0] ?? side;
      searchRoom(scope);
      const again = await searchWithLate({ q: form, freshness: 'any', count: 5, lite: true }, env, scope);
      const about = again.response.results.filter((row) => acceptProductPhoto(side, row.title ?? '', `${row.snippet ?? ''} ${row.domain ?? ''}`));
      rows = [...rows, ...about];
      images = [
        ...about.flatMap((row) => {
          const preview = previewOf(side, row);
          return preview ? [preview] : [];
        }),
        ...(again.response.images ?? []).filter(ownImage),
        ...images,
      ];
    }
    const photo = await productPhoto(side, [...rows, ...results.results]);
    if (photo) images = [photo, ...images.filter((image) => image.thumb !== photo.thumb)];
    return { results: rows, images };
  }));
  let failed: unknown;
  const settled = gathered.catch((err: unknown) => {
    failed = err;
    return undefined;
  });
  const found = await Promise.race([
    settled,
    new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), NAMED_SIDE_WAIT_MS)),
  ]);
  if (failed) throw failed;
  if (!found) {
    console.log(JSON.stringify({ zo: 'compare-sides', late: true, sides }));
    return results;
  }
  const add = found.flatMap((item) => item.results).filter((row) => row.url && !results.results.some((have) => have.url === row.url)).slice(0, 12);
  const seen = new Set(results.images.map((image) => image.thumb));
  const images = found.flatMap((item) => item.images).filter((image) => image.thumb && !seen.has(image.thumb) && seen.add(image.thumb));
  if (!add.length && !images.length) return results;
  const next = { ...results, results: add.length ? [...add, ...results.results] : results.results, images: images.length ? [...images, ...results.images].slice(0, 24) : results.images };
  send('search', next);
  console.log(JSON.stringify({ zo: 'compare-sides', sides, added: add.length, images: images.length }));
  return next;
}

/** The value if the work has already finished, otherwise the fallback. Does not wait. */
function ifReady<T>(work: Promise<T>, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: T) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    work.then(finish, () => finish(fallback));
    queueMicrotask(() => finish(fallback));
  });
}

/** The profile on the card, wherever the layout put it, links the person's own website. */
function withWebsite(node: CardNode, website: number): CardNode {
  if (node.type === 'profile') return { ...node, website };
  if ('children' in node && Array.isArray(node.children)) return { ...node, children: node.children.map((c) => withWebsite(c, website)) } as CardNode;
  return node;
}

const SITE_WAIT_MS = 700;
const SCHOLARLY_HOST = /(^|\.)(scholar\.google|openreview|semanticscholar|researchgate|arxiv|alphaxiv|dblp|orcid)\./i;

/** Researchers list their site on ORCID; anyone else's is guessed from the name and checked against the ask. */
function lookupOwnSite(query: string): Promise<SearchResult | undefined> {
  const name = personSubject(query);
  const terms = contextTerms(query);
  if (RESEARCH_ASK.test(query)) return orcidSite(name, terms);
  return probeOwnSite(name).then((candidates) => pickOwnSite(candidates, name, terms));
}

/**
 * The person's own website: from the kept rows when the engines found it, else the lookup started with
 * the search. A bare "who is" whose rows are scholar profiles asks ORCID now, with the kept person's terms.
 */
async function ownSiteFor(query: string, entity: Entity, rows: SearchResult[], lookup: Promise<SearchResult | undefined> | undefined): Promise<SearchResult | undefined> {
  const asked = personSubject(query);
  const name = asked.split(/\s+/).length >= 2 ? asked : entity.name;
  const found = rows.find((r) => isOwnSite(name, r));
  if (found) return found;
  const late = lookup ?? (rows.some((r) => SCHOLARLY_HOST.test(domainOf(r.url))) ? orcidSite(name, entity.terms) : undefined);
  if (!late) return undefined;
  return Promise.race([late, new Promise<undefined>((r) => setTimeout(() => r(undefined), SITE_WAIT_MS))]);
}

/**
 * Payment, quota, rate, auth, and transport failures on every keyed provider mean search itself is down,
 * even when keyless Wikipedia answered empty. Only a provider that really searched and found nothing is "empty".
 */
/**
 * A capped keyed engine still leaves Wikipedia and the backup engines. A spelling can be read
 * off those pages. A total outage, where every engine failed for a real error, cannot.
 */
function canRecoverSpelling(engines: EngineStatus[]): boolean {
  if (!engines.length) return true;
  const hard = (engine: EngineStatus) => !!engine.error && engine.error !== 'empty' && engine.error !== 'cap-daily';
  return !engines.every(hard);
}

function noSourceReason(engines: EngineStatus[]): 'empty' | 'unavailable' {
  const keyed = engines.filter((engine) => engine.name !== 'wikipedia' && engine.name !== 'backup');
  const pool = keyed.length ? keyed : engines;
  if (pool.length > 0 && pool.every((engine) => !!engine.error && engine.error !== 'empty')) return 'unavailable';
  return 'empty';
}

/** Engine name and error only (no query text), e.g. "exa:payment". */
function engineErrors(engines: EngineStatus[]): string[] {
  return engines.filter((engine) => engine.error).map((engine) => `${engine.name}:${engine.error}`);
}

/** What a card settles: its subtitle and the first hero or sentence, where a verdict like "No — One WTC is still the tallest" sits. */
const RULES_WORDS = /\b(?:tax|taxes|treatment|limits?|rules?|eligibility|eligible|income|contributions?|interest|rates?|withdrawals?|penalt(?:y|ies)|requirements?|benefits|coverage|deductible|differences?|pros and cons)\b/i;
const PRODUCT_WORDS = /\b(?:price|prices|cost|costs|specs?|specifications|battery|camera|storage|display|screen|weight|size|buy|deal|review)\b/i;

/** A comparison of rules or terms (accounts, plans, policies), not of products to buy. */
export function rulesCompare(query: string): boolean {
  return RULES_WORDS.test(query) && !PRODUCT_WORDS.test(query);
}

const TOPIC_STOP = new Set(['what', 'which', 'where', 'when', 'about', 'does', 'have', 'with', 'that', 'this', 'there', 'their', 'would', 'could', 'should', 'explain', 'tell', 'more', 'like', 'much', 'many', 'instead', 'other', 'than', 'they', 'them', 'make', 'shorter', 'longer', 'simpler', 'again']);
/** "And for a visitor from Ohio?", "What about Google?", "In Boston?": a follow-up that leans on the card by its form. */
// "Which is lightest for travel?" picks from what the card lists, as surely as "which one" does.
const ELLIPTICAL = /^(?:and|but|also|so|plus|or|what about|how about|same|for|in|at|from|with|without|on|during|if|by|near|under|over|which|whichever)\b/i;
const POINTS_BACK = /\b(?:it|its|it's|they|them|their|this|that|these|those|he|she|his|her|one|ones)\b/i;

/** A follow-up about something the card and its sources never mention, with nothing pointing back at them. */
/** "What would I pay with sales tax in NYC?", "How much is that with shipping?": a cost of the thing on screen, not a new thing. */
const COST_QUALIFIER = /\b(?:with|after|including|incl\.?|plus|before|without)\s+(?:the\s+)?(?:sales\s+|state\s+|local\s+)?(?:tax|taxes|fees?|shipping|delivery|tip|vat|gst|discount)\b|\bwhat\s+(?:would|will|do|does)\s+(?:i|we|you)\s+pay\b/i;

export function newTopic(question: string, onScreen: string): boolean {
  if (POINTS_BACK.test(question) || ELLIPTICAL.test(question.trim()) || COST_QUALIFIER.test(question)) return false;
  const words = question.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length >= 4 && !TOPIC_STOP.has(word));
  if (!words.length) return false;
  const seen = onScreen.toLowerCase();
  return !words.some((word) => seen.includes(word.replace(/(?:ies|es|s)$/, '')));
}

/** How many of the card's own sources a same-subject follow-up keeps beside its new search. */
const CARRIED_ROWS = 4;

/** The rows a card cites, by its [n] markers and its citations node, in the order they are first cited. */
export function citedRows(card: AnswerCard, rows: readonly SearchResult[]): SearchResult[] {
  const json = JSON.stringify(card.body);
  const order: number[] = [];
  for (const match of json.matchAll(/\[(\d+)\]/g)) order.push(Number(match[1]));
  for (const node of card.body) if (node.type === 'citations') order.push(...node.refs);
  const seen = new Set<number>();
  return order.filter((n) => n >= 1 && n <= rows.length && !seen.has(n) && seen.add(n)).map((n) => rows[n - 1]!);
}

const THREAD_STOP = new Set(['what', 'when', 'where', 'which', 'with', 'would', 'does', 'much', 'many', 'more', 'than', 'from', 'that', 'this', 'their', 'about', 'price', 'cost', 'today', 'there', 'they', 'have', 'each', 'compare', 'versus']);
// Three letters count: "Met", "NBA" and "IRA" name the thread as surely as "Museum" does.
const threadWords = (text: string) => new Set(text.toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length >= 3 && !THREAD_STOP.has(word) && !SHORT_STOP.has(word)));
const SHORT_STOP = new Set(['the', 'and', 'for', 'how', 'who', 'why', 'are', 'was', 'can', 'did', 'does', 'you', 'its', 'our', 'out', 'new', 'now', 'per', 'any', 'all', 'one', 'get', 'buy', 'pay', 'use', 'vs']);

/** The follow-up search still names what the card on screen is about ("Nintendo Switch 2 with NYC sales tax"). */
export function sameThread(query: string, title: string): boolean {
  const asked = threadWords(query);
  return [...threadWords(title)].some((word) => asked.has(word));
}

function cardLead(card: AnswerCard): string {
  // The hero and the first sentence of text both carry the verdict ("1,454 ft" over "The Empire State Building is
  // tall, but not the tallest").
  const firstText = (nodes: readonly CardNode[]): string => {
    for (const node of nodes) {
      if (node.type === 'text') return node.text;
      if ('children' in node && Array.isArray(node.children)) {
        const inner = firstText(node.children);
        if (inner) return inner;
      }
    }
    return '';
  };
  const first = (nodes: readonly CardNode[]): string => {
    for (const node of nodes) {
      // The verdict leads ("No One World Trade Center is still No. 1"), as the card reads it, so a rejection is seen.
      if (node.type === 'hero') return `${node.value} ${node.label ?? ''} ${node.caption ?? ''}`;
      if (node.type === 'text') return node.text;
      if ('children' in node && Array.isArray(node.children)) {
        const inner = first(node.children);
        if (inner) return inner;
      }
    }
    return '';
  };
  const lead = first(card.body);
  const text = firstText(card.body);
  return [lead, text && !lead.includes(text) ? text.slice(0, 300) : '', card.subtitle ?? ''].join(' ').replace(/\s+/g, ' ').trim();
}

/** A follow-up that only reshapes what the card says: fresh sources would not change it. */
const RESHAPE = /\b(?:simpler|simply|simplify|shorter|shorten|longer|summar(?:y|ize|ise)|tl;?dr|rephrase|reword|rewrite|translate|in (?:spanish|french|german|chinese|japanese|korean|italian|portuguese|plain english)|like (?:i'?m|i am) (?:\d+|five|ten|a kid|a child)|eli5|bullet(?: points)?|as a (?:list|table)|one (?:line|sentence)|again)\b/i;
const SUPPLEMENT_ROWS = 5;
const SUPPLEMENT_MS = 3500;

/**
 * Fresh rows for a follow-up answered from the card's sources: one quick search, added after the card's own rows so
 * every [n] the card cites still points at the same page. A slow or empty search leaves the sources as they were.
 */
async function supplementSources(search: SearchResponse, query: string, env: Env, scope: AskScope): Promise<SearchResponse> {
  if (!query.trim()) return search;
  try {
    const found = await Promise.race([
      searchWithLate({ q: query, freshness: 'any', count: 6, lite: true }, env, scope),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), SUPPLEMENT_MS)),
    ]);
    const have = new Set(search.results.map((row) => normalizeUrl(row.url)));
    const add = (found?.response.results ?? []).filter((row) => row.url && !have.has(normalizeUrl(row.url))).slice(0, SUPPLEMENT_ROWS);
    console.log(JSON.stringify({ zo: 'follow-supplement', query, added: add.length }));
    return add.length ? { ...search, results: [...search.results, ...add] } : search;
  } catch {
    return search;
  }
}

async function followup(send: Send, env: Env, req: Extract<StreamRequest, { kind: 'followup' }>, started: number, scope: AskScope) {
  const cleaned = plainFollowup(req.question);
  if (cleaned !== req.question) req = { ...req, question: cleaned };
  // "Watch on YouTube" is a search for the video, even when the button was marked ask.
  if (req.intent === 'ask' && wantsVideo(req.question)) req = { ...req, intent: 'search' };
  const refLine = req.ref ? refContext(req.ref) : '';
  const context = scrubLeak([fitContext(req.context, 4000), refLine].filter(Boolean).join('\n')) || undefined;
  const from = req.cards.find((c) => c.id === req.from);

  // Writing ("draft an email") is answered directly. A planner that calls it a search, then a rewriter,
  // is what turned "Draft the unblock email" into a lookup for the paper title and a banned IP address.
  if (req.intent !== 'search' && isKeepOnly(req.question)) req = { ...req, intent: 'adjust' };
  if (req.intent !== 'search' && req.intent !== 'adjust' && isWritingAsk(req.question)) {
    const plan = quickPlan(req.question, 'chat');
    send('plan', plan);
    await design(send, env, { query: req.original, pattern: plan.pattern, depth: plan.depth, readPages: false, search: req.search, followup: { mode: 'chat', question: req.question }, context }, started, scope);
    return;
  }

  // "Keep only …" filters the list already on the card. A new design dropped its sources.
  if (req.intent === 'adjust' && isKeepOnly(req.question)) {
    const priorCard = from?.card ?? [...req.cards].reverse().find((c) => c.card)?.card;
    if (priorCard) {
      const corpus = [JSON.stringify(priorCard), ...(req.search?.results ?? []).map((row) => `${row.title} ${row.snippet} ${row.content ?? ''}`)].join('\n');
      const body = keptBody(priorCard.body, req.question, corpus);
      const plan = quickPlan(req.original, 'answer');
      send('plan', { ...plan, mode: 'refine' });
      send('head', { title: priorCard.title, subtitle: priorCard.subtitle });
      body.forEach((node, index) => send('node', { index, node }));
      send('done', { engine: 'extractive', removed: 0, pagesRead: 0, ms: Date.now() - started });
      return;
    }
  }

  // Arithmetic stays on the figures already on the card and in its sources. A new search
  // is what let an unrelated headline become the answer.
  if (req.intent !== 'search' && req.intent !== 'adjust') {
    const priorCard = from?.card ?? [...req.cards].reverse().find((c) => c.card)?.card;
    const rated = rateOnAmount({ question: req.question, original: req.original, priorTitle: priorCard?.title || from?.title, card: priorCard, search: req.search });
    if (rated) {
      const plan = quickPlan(req.original, 'chat');
      send('plan', { ...plan, mode: 'chat' });
      send('head', { title: rated.title, subtitle: rated.subtitle });
      rated.nodes.forEach((node, index) => send('node', { index, node }));
      send('done', { engine: 'reasoning', removed: 0, pagesRead: 0, ms: Date.now() - started });
      return;
    }
  }

  // "If my brother and I split it" divides the total already on the card, worked from its most precise tax rate.
  if (req.intent !== 'search' && req.intent !== 'adjust') {
    const priorCard = from?.card ?? [...req.cards].reverse().find((c) => c.card)?.card;
    const earlier = [...req.cards].reverse().map((c) => c.card).filter((card): card is AnswerCard => !!card && card !== priorCard);
    const split = splitShare({ question: req.question, card: priorCard, earlier });
    if (split) {
      const plan = quickPlan(req.original, 'chat');
      send('plan', { ...plan, mode: 'chat' });
      send('head', { title: split.title, subtitle: split.subtitle });
      split.nodes.forEach((node, index) => send('node', { index, node }));
      send('done', { engine: 'reasoning', removed: 0, pagesRead: 0, ms: Date.now() - started });
      return;
    }
  }

  if (req.intent !== 'search' && req.intent !== 'adjust' && isCalculationAsk(req.question)) {
    const priorCard = from?.card ?? [...req.cards].reverse().find((c) => c.card)?.card;
    const priorTitle = priorCard?.title || from?.title;
    const answer = calculationAnswer({ question: req.question, original: req.original, priorTitle, card: priorCard, search: req.search });
    const plan = quickPlan(req.original, 'chat');
    send('plan', { ...plan, mode: 'chat' });
    send('head', { title: answer.title, subtitle: answer.subtitle });
    answer.nodes.forEach((node, index) => send('node', { index, node }));
    send('done', { engine: 'reasoning', removed: 0, pagesRead: 0, ms: Date.now() - started });
    return;
  }

  // "Add X" stays on the comparison. Searching only X opens a page for X and drops the sides already shown.
  if (req.intent !== 'adjust') {
    const priorCard = from?.card ?? [...req.cards].reverse().find((card) => card.card)?.card;
    const added = addedComparison(req.question, [priorCard?.title ?? '', from?.title ?? '', req.original]);
    if (added) {
      const lock = `Keep every side already compared. ${added.added} is a new column. Each side keeps its own price and photo. Do not copy one side's price, photo, spec, or citation onto another.`;
      send('rewrite', { query: added.query });
      await searchAndDesign(send, env, added.query, 'any', [lock, context].filter(Boolean).join('\n') || undefined, started, scope, true, undefined, undefined, undefined, priorCard?.body, req.search?.images, added.fanout, req.question);
      return;
    }
  }

  // A follow-up about one product on a comparison searches that product. Both names are not one token.
  const compared = req.intent !== 'adjust' ? comparisonFollow(req.question, req.original) : undefined;
  if (compared) {
    send('rewrite', { query: compared });
    await searchAndDesign(send, env, compared, 'any', context, started, scope, true, req.search?.results);
    return;
  }

  // "A vs B vs C" is a new question. Answering it from the card already on screen repeats that card
  // under a "Side by side" label. Search the comparison itself; each other side gets its own query.
  if (req.intent !== 'adjust' && asksToCompare(req.question)) {
    const query = req.question.trim();
    const priorCard = from?.card ?? [...req.cards].reverse().find((card) => card.card)?.card;
    send('rewrite', { query });
    await searchAndDesign(send, env, query, 'any', context, started, scope, false, undefined, undefined, undefined, priorCard?.body, req.search?.images);
    return;
  }

  // A search button on a card: always resolve it against the conversation ("apple varieties" → "best apples for apple pie").
  if (req.intent === 'search') {
    // Card/control prompts (incl. Which-one? choice.query) are already the search string — do not LLM-rewrite.
    const picked = req.question.trim();
    // "None of these" sends "Name, detail". That detail is the new identity ("Capital One"),
    // not a fragment to mix with the company the namesake list failed to match.
    const detail = commaDetailQuery(picked);
    if (detail) {
      const chosen = `Chosen person: ${personSubject(picked)}`;
      const pickContext = [topicOnly(req.context), refLine].filter(Boolean).join('\n') || undefined;
      send('rewrite', { query: detail });
      await searchAndDesign(send, env, detail, 'any', [chosen, pickContext].filter(Boolean).join('\n'), started, scope, true);
      return;
    }
    // A Which-one? pick keeps what the ask was about ("jaylen brown injuries" → that person's injuries, not
    // their profile): search the person and the topic, with the pick locked as the thread's chosen person.
    const person = isPersonAsk(picked);
    const topic = person ? pickTopic(picked, [...askedQuestions(req.context), req.original]) : '';
    // A picked person starts clean: the cards before it were about someone else or a list of people.
    const pickContext = person ? [topicOnly(req.context), refLine].filter(Boolean).join('\n') || undefined : context;
    if (topic) {
      const query = pickTopicQuery(picked, topic);
      const label = pickSeeds(picked, req.search?.results ?? []).label;
      const chosen = `Chosen person: ${personSubject(picked)}${label ? ` — ${label}` : ''}`;
      send('rewrite', { query });
      await searchAndDesign(send, env, query, 'any', [chosen, pickContext].filter(Boolean).join('\n'), started, scope, true, req.search?.results);
      return;
    }
    // A Which-one? pick is already the person to search. The earlier question is not glued on,
    // and neither is another candidate. A short button on some other card still keeps that card's subject.
    const rawQuery = person || isPersonAsk(req.original) ? picked : cardSearchQuery(picked, askedQuestions(req.context)[0] ?? req.original);
    const query = withoutGluedPerson(rawQuery);
    // The pick is final: it locks the person so the same name never offers another picker.
    const label = person ? pickSeeds(picked, req.search?.results ?? []).label : '';
    const chosen = person && personSubject(picked) ? `Chosen person: ${personSubject(picked)}${label ? ` — ${label}` : ''}` : '';
    send('rewrite', { query });
    // EN4 part 8: the rows that produced these choices come along, so the pick never comes back empty.
    await searchAndDesign(send, env, query, 'any', [chosen, pickContext].filter(Boolean).join('\n') || undefined, started, scope, true, req.search?.results);
    return;
  }

  // A typed follow-up is one model decision: search, answer from the sources, or calculate.
  // The gates below stay for an adjust. A typed turn does not fall through them.
  if (req.intent !== 'adjust') {
    const onScreen = from?.card ?? [...req.cards].reverse().find((card) => card.card)?.card;
    const hint = screenSubject(onScreen?.title, req.original);
    const cardText = onScreen ? `${onScreen.title}\n${onScreen.subtitle ?? ''}\n${JSON.stringify(onScreen.body)}` : '';
    const sourceText = (req.search?.results ?? []).slice(0, 6).map((row) => `${row.title} ${row.snippet ?? ''}`).join('\n');
    const planPromise = planLayout(req.question, env, { original: req.original, cards: req.cards.map(({ id, title }) => ({ id, title })), context });
    const judged = await judgeTurn(env, {
      question: req.question,
      original: req.original,
      context,
      title: onScreen?.title,
      card: onScreen ? cardPlainText(onScreen, 1500) : '',
      sources: sourceText,
    });
    const judgedOrFallback = judged ?? {
      action: 'search' as const,
      queries: [fallbackQuery(req.question, hint)],
      subject: hint,
    };
    // "What is photosynthesis?" under an mRNA card names a new topic that neither the card nor its sources mention: it is
    // a search, not an answer from those sources ("these sources cover vaccines, not photosynthesis").
    // The same holds for a search: a question that shares nothing with the card is searched as asked, never with the
    // card's subject glued on ("How mRNA Vaccines Work What is photosynthesis" when the judge was late).
    const unrelated = newTopic(req.question, `${cardText}\n${sourceText}`);
    let decision = unrelated && (judgedOrFallback.action !== 'search' || !judged)
      ? { action: 'search' as const, queries: [req.question.replace(/[?!.]+$/, '')], subject: '' }
      : judgedOrFallback;
    // "What would I pay with sales tax in New York City?" under a price card needs the place's rate. When neither the card
    // nor its sources state a sales tax rate, it is a search, whatever the judge said ("answer" gave "rate not in sources").
    const askedTaxPlace = req.question.match(/\bsales tax\b[^?.]*?\bin ([A-Z][\w.'-]*(?:\s+[A-Z][\w.'-]*)*)/)?.[1];
    if (askedTaxPlace && decision.action !== 'search' && !/sales tax[^.]{0,80}?\d+(?:\.\d+)?\s*%|\d+(?:\.\d+)?\s*%[^.]{0,40}sales tax/i.test(`${cardText}\n${sourceText}`)) {
      decision = { action: 'search', queries: [`${askedTaxPlace} sales tax rate`], subject: decision.subject };
    }
    console.log(JSON.stringify({ zo: 'judge-turn', action: decision.action, subject: decision.subject, queries: decision.queries, model: !!judged }));
    let planned = decision.action !== 'search'
      ? undefined
      : unrelated
        ? { query: decision.queries[0] ?? req.question, fanout: decision.queries.slice(1) }
        : followSearchPlan({ title: onScreen?.title, question: req.question, queries: decision.queries, subject: decision.subject, lead: onScreen ? cardLead(onScreen) : '' });
    const subject = planned?.subject ?? decision.subject;
    // "That's wrong, it's the Empire State Building, right?" disputes the card: the answer checks that claim and says
    // which is right, rather than profiling the name they proposed.
    const claimed = onScreen ? challengedWith(req.question) : undefined;
    const disputed = !!(claimed && onScreen && !sideNamed(cardLead(onScreen), claimed));
    // The claim is searched against the card's own question, never as "X vs Y": a side-by-side table has no verdict,
    // and the next "When did it open?" needs the one the verdict named.
    if (disputed && planned && onScreen) {
      planned = { query: `${onScreen.title} ${claimed}`, fanout: decision.queries.filter((item) => compareSides(item).length < 2).slice(0, 2) };
    }
    const lock = disputed && claimed && onScreen
      ? `The person disputes the card on screen ("${onScreen.title}": ${cardLead(onScreen).slice(0, 200)}) and proposes ${claimed}. Check their claim against the sources. Lead with a yes or no that names which one is right, then the figure that settles it.`
      : planned?.added
      ? `${planned.added} is its own object. Use only a price, photo, spec, or citation from a source that names it. Do not copy those from another object.`
      : subject
        ? `This turn is about ${cleanSideName(subject)}. Answer the new question about that subject. A label is the object name, not the question.`
        : '';
    // The thread's own figures stand unless a newer dated source states otherwise: "visitor from Ohio" is not $25 from a
    // 2022 article when the card on screen just said $30.
    // A tax on "it" is a tax on the price the card on screen leads with, not a bundle's or an old listing's.
    const leadPrice = askedTaxPlace && onScreen ? cardLead(onScreen).match(/\$\s?\d[\d,]*(?:\.\d{2})?/)?.[0] : undefined;
    const thread = onScreen ? `The card on screen ("${onScreen.title}") says: ${cardLead(onScreen).slice(0, 300)}. Keep those figures for this subject unless a newer, dated source states a different one, and say which date it is from.${leadPrice ? ` Apply the tax to ${leadPrice}, the price that card leads with.` : ''}` : '';
    // "What would I pay with sales tax in New York City?" needs the rate as much as the price: a search for the
    // product with "sales tax" in it returns price pages, so the place's rate is always one of the searches.
    const taxPlace = req.question.match(/\bsales tax\b[^?.]*?\bin ([A-Z][\w.'-]*(?:\s+[A-Z][\w.'-]*)*)/)?.[1];
    // That search is the place and the rate only: "New York City sales tax rate 2026 Nintendo Switch 2" returns Switch
    // pages. It goes first, since a follow-up may run only one extra search.
    const topicWords = (subject || onScreen?.title || '').toLowerCase().split(/[^a-z0-9]+/).filter((word) => word.length >= 3 && !/^(?:price|prices|cost|the|and|with)$/.test(word));
    const rateOnly = (query: string) => /\btax rate\b/i.test(query) && !topicWords.some((word) => new RegExp(`\\b${word}\\b`, 'i').test(query));
    if (planned && taxPlace && !planned.fanout.some(rateOnly)) planned.fanout = [`${taxPlace} sales tax rate`, ...planned.fanout];
    if (decision.action === 'search' && planned) {
      scope.bound = `${subject}\n${req.question}`;
      send('rewrite', { query: planned.query });
      // A new topic ("What is photosynthesis?" under an mRNA card) starts clean: the earlier cards' facts, body and
      // pictures stay out, so nothing from the old subject is mixed into the new answer. Only the topic line remains,
      // marked as earlier, for a question that leans on it.
      // Only a question that shares nothing with the card starts clean; a judge's search worded apart from the title
      // ("Soundcore Space Q45 weight" under "Best Budget ANC Headphones") is still the same thread.
      const related = !onScreen || !unrelated || sameThread(planned.query, onScreen.title);
      const carried = onScreen && related ? citedRows(onScreen, req.search?.results ?? []) : [];
      const earlierTopic = topicOnly(context);
      const turnContext = related
        ? context
        : [earlierTopic ? `Earlier in this conversation — ${earlierTopic}. This question starts a new topic: answer it on its own, with no facts from the earlier cards.` : '', refLine].filter(Boolean).join('\n') || undefined;
      await searchAndDesign(send, env, planned.query, 'any', [lock, carried.length ? thread : '', turnContext].filter(Boolean).join('\n') || undefined, started, scope, true, undefined, undefined, undefined, related ? onScreen?.body : undefined, related ? req.search?.images : undefined, planned.fanout, req.question, carried);
      return;
    }
    // An answer from the card still gets fresh sources beside the card's own, unless the turn only reshapes what is on
    // the card ("simpler", "shorter"). The new rows go after the old ones, so the card's [n] citations keep their pages.
    const supplemented = decision.action === 'answer' && req.search && !RESHAPE.test(req.question)
      ? await supplementSources(req.search, decision.queries[0] || fallbackQuery(req.question, hint), env, scope)
      : req.search;
    if (supplemented && supplemented !== req.search) {
      req = { ...req, search: supplemented };
      send('search', supplemented);
    }
    const plan = await planPromise;
    const rows = (req.search?.results ?? []).slice(0, 8);
    if (rows.length) send('peek', rows.map(({ title, url, domain, date }) => ({ title, url, domain, date })));
    if (decision.action === 'calculate') {
      send('plan', { ...plan, mode: 'chat' });
      await design(send, env, {
        query: req.original,
        pattern: plan.pattern,
        depth: plan.depth,
        readPages: false,
        search: req.search,
        followup: { mode: 'chat', question: req.question, calculate: true },
        context: [lock, context].filter(Boolean).join('\n') || undefined,
      }, started, scope);
      return;
    }
    send('plan', { ...plan, mode: 'answer' });
    await design(send, env, {
      query: req.original,
      pattern: plan.pattern,
      depth: plan.depth,
      readPages: plan.readPages,
      search: req.search,
      followup: { mode: 'answer', question: req.question },
      context: [lock, context].filter(Boolean).join('\n') || undefined,
      priorBody: onScreen?.body,
      priorImages: req.search?.images,
    }, started, scope);
    return;
  }

  // A person thread steered by the asker: "not this" offers the other people with that name, and
  // "from BlueFlame AI" searches that one. The normal rewrite kept the person on screen either way.
  const steer = req.intent !== 'adjust' ? personSteer(req.question) : undefined;
  const person = steer ? threadPerson(req.original, req.context) : '';
  if (steer && person) {
    const base = topicOnly(withoutChosen(context));
    if (steer.kind === 'narrow') {
      const query = `${person}, ${steer.detail}`;
      send('rewrite', { query });
      await searchAndDesign(send, env, query, 'any', [`The person means the ${person} connected to ${steer.detail}, not anyone on the earlier cards.`, base].filter(Boolean).join('\n'), started, scope, true);
      return;
    }
    const query = `Who is ${person}`;
    const shown = from?.card ? [from.card.title, from.card.subtitle].filter(Boolean).join(' — ') : from?.title ?? '';
    send('rewrite', { query });
    await searchAndDesign(send, env, query, 'any', base, started, scope, true, undefined, {
      avoid: new Set((req.search?.results ?? []).map((r) => normalizeUrl(r.url))),
      rejected: shown || person,
    });
    return;
  }

  // A role ("the ML researcher") is a different person with that name, not another look at the card.
  // A pronoun ("what degrees does he have?") stays on the person already on screen, and does not
  // wait on a planner that can hang.
  const named = threadPerson(req.original, req.context);
  const role = req.intent !== 'adjust' ? roleFollow(req.question, named) : undefined;
  if (role) {
    send('rewrite', { query: role });
    await searchAndDesign(send, env, role, 'any', [`The follow-up names a role of ${named}. Answer about that role, not a different ${named} already on screen.`, topicOnly(context)].filter(Boolean).join('\n'), started, scope, true);
    return;
  }
  const cue = personCue(from?.card);
  const pronoun = req.intent !== 'adjust' ? pronounFollow(req.question, named, cue) : undefined;
  if (pronoun) {
    send('rewrite', { query: pronoun });
    const lock = cue
      ? `This question is about ${named} (${cue}), the person already on screen. A different ${named} is the wrong person.`
      : `This question is about ${named}, the person already on screen.`;
    const chosen = `Chosen person: ${named}`;
    await searchAndDesign(send, env, pronoun, 'any', [chosen, lock, context].filter(Boolean).join('\n'), started, scope, true);
    return;
  }

  // "That's not today's": re-run the ask the card answered on today's results only, never a reworded
  // search of the complaint (live "AI news today" → "not today's" → a stock-market card).
  if (req.intent !== 'adjust' && staleComplaint(req.question)) {
    const query = askedQuestions(req.context)[0] ?? req.original;
    const recent = 'The person said the last answer was not current: use only items from the past 24 hours, say when each happened, and if nothing that recent was found, say so plainly instead of repeating older items.';
    send('rewrite', { query });
    await searchAndDesign(send, env, query, 'day', [recent, context].filter(Boolean).join('\n'), started, scope, true);
    return;
  }

  // A person the card never names is a new search. Waiting on the planner, and its chat
  // fallback, was answering that question from the card already on screen.
  const covered = [req.original, from?.title, from?.card?.title, from?.card?.subtitle].filter(Boolean).join('\n');
  const onScreen = from?.card ?? [...req.cards].reverse().find((card) => card.card)?.card;
  const chart = findTicker(onScreen?.body ?? []);
  const subject = screenSubject(onScreen?.title, req.original);
  const cardText = [covered, onScreen ? `${onScreen.title}\n${onScreen.subtitle ?? ''}\n${JSON.stringify(onScreen.body)}` : ''].filter(Boolean).join('\n');
  const corpus = `${cardText}\n${(req.search?.results ?? []).map((row) => `${row.title} ${row.snippet ?? ''} ${row.content ?? ''}`).join('\n')}`;
  const known = req.intent === 'adjust' || sourcesCover(req.question, `${subject}\n${req.original}`, corpus);
  if (req.intent !== 'adjust' && needsOwnSearch(req.question, covered)) {
    const query = personQuestion(req.question);
    send('rewrite', { query });
    await searchAndDesign(send, env, query, 'any', context, started, scope, false);
    return;
  }

  // A follow-up that points at the card is a new search for its own words, and that search
  // keeps the subject already on screen. "Explain this move" searches the company, not the bare sentence.
  // A quote check that reads "Explain shares fell" as a company named Explain does not get to drop that subject.
  const searched = req.intent !== 'adjust'
    ? followSearchQuery(req.question, subject, cardText, [subject, onScreen?.title, req.original].filter((part): part is string => !!part))
    : undefined;
  if (searched) {
    const lock = subject
      ? `This follow-up is about ${subject}, the subject already on screen. Answer about that subject. Do not say no source identifies it.`
      : '';
    send('rewrite', { query: searched });
    await searchAndDesign(send, env, searched, 'any', [lock, context].filter(Boolean).join('\n') || undefined, started, scope, true, undefined, undefined, chart);
    return;
  }

  // A later turn that adds new words ("floors", "the viewing platform") is still about the subject
  // already on screen. A different place or business is searched on its own.
  const stayed = req.intent !== 'adjust' ? sameSubjectQuery(req.question, subject, cardText) : undefined;
  if (stayed && !known) {
    const lock = `This follow-up is about ${subject}, the subject already on screen. Search the new words about that subject. Do not switch to a different place or business.`;
    scope.bound = stayed;
    send('rewrite', { query: stayed });
    await searchAndDesign(send, env, stayed, 'any', [lock, context].filter(Boolean).join('\n') || undefined, started, scope, true, undefined, undefined, chart);
    return;
  }

  // A new question that does not point at the card is searched on its own. The previous
  // subject stays out of the query and out of the conversation the search is written from.
  // Expansion still cannot add a place or business the question did not name.
  if (req.intent !== 'adjust' && ownQuestion(req.question, covered)) {
    const query = req.question.trim();
    scope.bound = query;
    send('rewrite', { query });
    await searchAndDesign(send, env, query, 'any', undefined, started, scope, false);
    return;
  }

  // A price or stock ask still gets the live line chart, including when it is a follow-up
  // that only names the attribute ("what's the price") of the instrument already on screen.
  const quoted = req.intent !== 'adjust'
    ? quoteFollowQuery(req.question, [from?.card?.title, from?.title, req.original].filter((part): part is string => !!part))
    : undefined;
  if (quoted) {
    send('rewrite', { query: quoted });
    await searchAndDesign(send, env, quoted, 'any', context, started, scope, true, undefined, undefined, chart);
    return;
  }

  // A long question is searched as written, even when it points back with "that" or "it".
  // The previous card stays in the conversation. The words they typed are the search,
  // not a stub cut to fit a shorter check, and not an answer drawn only from the old pages.
  if (req.intent !== 'adjust' && req.question.trim().length > QUOTE_MAX) {
    const query = lockChainQuery(req.question, req.question.trim(), subject, `${onScreen?.title ?? ''}\n${req.original}`);
    scope.bound = `${subject}\n${req.question}`;
    send('rewrite', { query });
    await searchAndDesign(send, env, query, 'any', context, started, scope, true, undefined, undefined, chart);
    return;
  }

  // The pages on screen do not state this fact. Search the new words about the subject, and show that search.
  if (!known) {
    const query = (stayed || [subject, req.question.trim()].filter(Boolean).join(' ')).replace(/\s+/g, ' ').trim();
    scope.bound = `${subject}\n${req.question}`;
    send('rewrite', { query });
    await searchAndDesign(send, env, query, 'any', context, started, scope, true, undefined, undefined, chart);
    return;
  }

  // Classify and speculatively rewrite at the same time; the rewrite is only used if Jev says a new search is needed.
  const anchored = req.intent === 'adjust' ? undefined : anchoredFollowup(req.original, req.question);
  const rewritten = anchored || req.intent === 'adjust' || standsAlone(req.question)
    ? Promise.resolve(anchored ?? req.question)
    : rewriteQuery(req.original, req.question, env, context, from?.title).catch(() => req.question);
  const plan = await planLayout(req.question, env, { original: req.original, cards: req.cards.map(({ id, title }) => ({ id, title })), context });
  const mode = req.intent === 'adjust' ? 'refine' : req.intent === 'ask' && plan.mode === 'refine' ? 'answer' : plan.mode ?? 'chat';

  switch (mode) {
    case 'search': {
      send('plan', plan);
      const host = req.cards.find((c) => c.id === req.from);
      const entity = req.ref?.entity ?? topicOf(host?.card?.title) ?? topicOf(host?.title);
      const ref = req.ref ? { ...req.ref, ...(entity ? { entity } : {}) } : undefined;
      const raw = faithfulQuery(req.question, withRef(await rewritten, ref));
      const query = lockChainQuery(req.question, raw, subject, `${onScreen?.title ?? ''}\n${req.original}`);
      scope.bound = `${subject}\n${req.question}`;
      send('rewrite', { query });
      await searchAndDesign(send, env, query, 'any', context, started, scope, true, req.ref ? req.search?.results : undefined, undefined, chart);
      return;
    }
    case 'refine': {
      // Adjustments always become a new card; the card they start from stays as it was.
      const base = (req.intent === 'adjust' ? from : req.cards.find((c) => c.id === plan.target)) ?? [...req.cards].reverse().find((c) => c.card);
      const kept = findTicker(base?.card?.body ?? []) ?? chart;
      if (base?.card) {
        const pattern = base.pattern ?? plan.pattern;
        send('plan', { ...plan, mode, pattern });
        send('base', { id: base.id });
        await design(send, env, { query: req.original, pattern, depth: plan.depth, readPages: false, search: req.search, followup: { mode: 'refine', question: req.question, baseCard: base.card }, context, ...(kept ? { ticker: kept } : {}) }, started, scope);
        return;
      }
      send('plan', { ...plan, mode: 'chat' });
      await design(send, env, { query: req.original, pattern: plan.pattern, depth: plan.depth, readPages: false, search: req.search, followup: { mode: 'chat', question: req.question }, context, ...(chart ? { ticker: chart } : {}) }, started, scope);
      return;
    }
    case 'answer':
    case 'chat': {
      const rows = (req.search?.results ?? []).slice(0, 8);
      if (rows.length) send('peek', rows.map(({ title, url, domain, date }) => ({ title, url, domain, date })));
      send('plan', { ...plan, mode });
      await design(send, env, { query: req.original, pattern: plan.pattern, depth: plan.depth, readPages: plan.readPages, search: req.search, followup: { mode, question: req.question }, context, ...(chart ? { ticker: chart } : {}) }, started, scope);
      return;
    }
    default: {
      const unreachable: never = mode;
      throw new Error(`Unknown follow-up mode ${unreachable}`);
    }
  }
}

const TIMED_EVENTS = new Set(['intent', 'plan', 'search', 'designing', 'head', 'node']);

function requestCf(request: Request | undefined): { city?: unknown; region?: unknown; regionCode?: unknown } | undefined {
  if (!request || !('cf' in request)) return undefined;
  const cf = (request as { cf?: unknown }).cf;
  if (!cf || typeof cf !== 'object') return undefined;
  return cf as { city?: unknown; region?: unknown; regionCode?: unknown };
}

export interface StreamOpts {
  request?: Request;
  /** Signed-in ask (gate userId). Signed-out asks draw on at most SERPER_ANON_SHARE of the Serper prod day. */
  signedIn?: boolean;
  waitUntil?: (promise: Promise<unknown>) => void;
  /** The words they typed, when a bare local ask was aimed at their city before the search. */
  typed?: string;
}

/** The person's own words with straight quotes, so "Who’s Ricky" reads like "Who's Ricky". */
function plainRequest(req: StreamRequest): StreamRequest {
  const context = req.context === undefined ? undefined : plainQuotes(req.context);
  switch (req.kind) {
    case 'search':
    case 'design':
      return { ...req, query: plainQuotes(req.query), context };
    case 'followup':
      return { ...req, question: plainQuotes(req.question), original: plainQuotes(req.original), context };
    default: {
      const unreachable: never = req;
      return unreachable;
    }
  }
}

/**
 * Normal answers land in a few seconds. Past that, a stuck search fails in the open.
 * The bound is well under a minute beyond a normal answer, and a search that finishes is not delayed.
 */
export const ASK_BOUND_MS = 40_000;

export function failOpen<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('The search took too long')), ms);
  });
  // The work keeps running after the bound. A later rejection must not surface as unhandled.
  work.catch(() => undefined);
  return Promise.race([work, timeout]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

export async function runStream(raw: StreamRequest, env: Env, rawSend: Send, opts?: StreamOpts): Promise<void> {
  const started = Date.now();
  const req = plainRequest(raw);
  const ledger = newLedger();
  // Provider and model names never reach the client (t432); the model goes to the server log.
  ledger.stages = { at: started, ms: {} };
  const send: Send = (event, data) => {
    if (TIMED_EVENTS.has(event)) mark(ledger, event);
    if (event === 'done' && data && typeof data === 'object') data = { ...data, t: ledger.stages?.ms, v: PIPELINE };
    const out = publicEvent(event, data);
    if (out.via) ledger.via = out.via;
    rawSend(event, out.data);
  };
  ledger.force = opts?.request ? testForce(opts.request, env) : undefined;
  if (opts && !opts.signedIn) ledger.serperShare = SERPER_ANON_SHARE;
  const scope: AskScope = {
    ledger,
    bypass: opts?.request ? cacheBypass(opts.request, env) : false,
    refresh: opts?.request ? wantsRefresh(opts.request) : false,
    waitUntil: opts?.waitUntil,
    eval: opts?.request ? validTestToken(opts.request.headers.get('x-zo-test-token'), env.ZO_TEST_TOKEN) : false,
    test: testHost(opts?.request?.url),
    place: readerPlace(requestCf(opts?.request)),
  };
  try {
    await failOpen((async () => {
      switch (req.kind) {
        case 'search':
          if (opts?.typed && opts.typed !== req.query) send('rewrite', { query: req.query });
          if (await serveCachedHow(send, req.query, started)) return;
          if (await serveVerifiedFact(send, req.query, started)) return;
          if (await serveVerifiedPrice(send, env, req.query, started, scope.waitUntil)) return;
          if (await serveCardFee(send, env, req.query, started)) return;
          await searchAndDesign(send, env, req.query, req.freshness, req.context, started, scope);
          return;
        case 'design':
          await design(send, env, req, started, scope);
          return;
        case 'followup':
          await followup(send, env, req, started, scope);
          return;
        default: {
          const unreachable: never = req;
          throw new Error(`Unknown stream request ${JSON.stringify(unreachable)}`);
        }
      }
    })(), ASK_BOUND_MS);
  } finally {
    logAsk(scope.ledger, scope.served);
  }
}
