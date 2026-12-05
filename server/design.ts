import { withoutRepeatedLead, type AnswerCard, type CardNode, type FollowupContext, type ImageCredit, type LayoutPlan } from '../shared/card';
import { cleanSideName } from '../shared/objects';
import { fitNode } from '../shared/fitChart';
import { knowledgeMatches } from '../shared/relevance';
import type { SearchResponse } from '../shared/types';
import { hasLlm, llmLines } from './llm';
import { calculationAnswer, isCalculationAsk } from './calculate';
import { candidates, extractStats, extractTimeline } from './extract';
import { bindClaims, claimSources, type ClaimSource } from './claims';
import { Grounding, groundNodes } from './ground';
import { constrainNode } from './refine';
import { PictureResolver, type RowImagePlan } from './pictures';
import { Polisher } from './polish';
import { keyLines, type PageText } from './pages';
import { comparisonNodes, comparisonTitle } from './compareAnswer';
import { compareSides, patternById, patternSkeleton } from './patterns';
import { asksLocalConditions } from './readings';
import { sanitizeCard, sanitizeNodes, type PriceSource } from './sanitize';
import { clip, type Env } from './util';
import { VerdictSession } from './verdict';
import { accepts, mentionsAny, targetFor } from './imageGate';
import { profileFallback, type ProfilePerson } from './profileFallback';
import { nameWithWorkplace, personCardTitle, personSubject } from './entity';
import { isVideoUrl, wantsVideo } from './videoSearch';
import { guessFreshness, stricter } from './freshness';
import { isQuoteRow } from './liveQuote';
import { BRIEF_ROWS, rejectedSources, type SourceBrief } from './brief';
import { CHART_TALK, withoutCharts } from '../shared/tickerNotes';
import { brandPriceProbe } from './brandPrice';
import { softwarePriceAsk } from './vendorCatalog';
import { diagramRegionIndex, diagramSlotAt, diagramsOn, dropModelDiagram, explicitDiagram, layoutWithDiagram } from '../shared/diagram';
import { requestDiagram } from './diagramAsk';
import { teamLogos } from './liveScore';
import { askedFigureLines } from './hops';
import { howToFallback, howToHeading, isHowToAsk } from './howTo';

const GRAMMAR = `Each node is a JSON object with a "type" field.
LAYOUT
- stack {direction:"row"|"col", gap:"sm"|"md"|"lg", align:"start"|"center"|"end"|"between", wrap:boolean, children:[nodes]}
- grid {cols:2|3|4, children:[nodes]}  (collapses to fewer columns on phones)
- section {title, icon, tone, children:[nodes]}  (a titled sub-panel)
- tabs {tabs:[{label, children:[nodes]}]}
- scroller {children:[nodes]}  (horizontal swipe row, great for a series of tiles)
- divider {}
DISPLAY
- hero {value, unit, label, caption, icon, tone}  (the single most important value, rendered huge)
- heading {text, eyebrow, level:1|2|3}
- text {text, tone, size:"sm"|"md"|"lg"}  (supports **bold** and [n] source citations)
- stat {label, value, unit, icon, delta, trend:"up"|"down"|"flat"}
- tile {label, value, sub, icon, imageQuery, imageRef, active:boolean, source}  (compact cell for scrollers and grids; with a picture it becomes a picture tile, great for products, places, dishes, people)
- keyvalue {items:[{label, value, icon}]}
- list {style:"bullet"|"check"|"number"|"icon"|"media", items:[{text, icon, meta, imageQuery, imageRef, source}]}  ("media" shows each item as a row with its own thumbnail; meta is a short badge like a price or score)
- links {items:[{source, label, note}]}  (pages, videos, channels, tools or official sites to open — each is a SOURCES number; label is a short name for it, note says what it is: "Official site", "Video · 12 min", "Live coverage")
- video {source, caption}  (a VIDEO source, playable in place; use it when watching beats reading — tutorials, highlights, trailers, talks)
LINKS: anything the person will want to open (an article, video, product page, booking or official site) carries "source": its SOURCES number, on a tile, list item or links item. Never write raw URLs.
- chart {kind:"bar"|"hbar"|"line"|"area"|"pie", title, unit, data:[{label, value:number}]}  (bar: compare a magnitude across short categories; hbar: the same with long names; line/area: change over time; pie: shares of a whole. Put the unit in "unit" only, not again in the title. A schedule, tip-off time, or a slate of game scores is a table, never a chart.)
- progress {label, value:0-100, caption}
- rating {value, max, label}
- table {columns:[string], rows:[[string]], highlight:column index}
- timeline {items:[{when, title, text, source}]}
- steps {items:[{title, detail}]}
- proscons {pros:[string], cons:[string]}
- badges {items:[string]}
- quote {text, source}
- callout {tone, title, text, icon}
- draft {label, text}  (a finished piece of writing the person asked for — email, message, post, letter, bio, cover letter — shown as a document with a copy button; label names it, e.g. "Email to landlord"; use \\n for line breaks)
- code {lang, code}  (a complete, runnable code snippet with a copy button; lang like "python", "sql", "bash")
- image {query | ref, caption, aspect:"wide"|"square"|"tall"}
- gallery {query | refs}  (several real photos of one subject)
- profile {name, subtitle, imageQuery | imageRef, facts:[{label, value}]}  (2-4 short facts, each value a few words; anything a stat or tile on the same card shows is left out of facts and subtitle, and vice versa — never show one number twice)
PICTURES: imageQuery / query is the exact name of what the picture must show ("Nike Downshifter 13", "Eiffel Tower at night", "Taylor Swift"); a real photo of that exact item is found for it. imageRef / ref is an IMAGES index — use it only when that image's description clearly shows the same item. Never use an IMAGES index for an item when the image's description names another item or says vs/compare; give each item its own imageQuery instead.
- actions {items:[{label, icon, query, kind:"search"|"ask"|"refine"}]}  (next-step buttons, each opens a NEW card below: "refine" = this card with a change, query is the instruction; "ask" = answers a follow-up question; "search" = new web search, query is a complete search query. Every query must stand alone and name the subject: "Gluten-free apple pie crust", never "gluten-free" or "apples". The query asks for what the label says: "Preseason highlights" searches that player's highlights, not his stats. "Watch on YouTube" is "Watch {subject} on YouTube". Never wrap a query in Explain, and never append the other buttons' words.)
- citations {refs:[source numbers]}
INTERACTIVE (make the card something to play with, not just read)
- choices {label, options:[{label, prompt, selected}]}  (segmented control; picking an option opens a new card adjusted by its prompt, e.g. time range, focus, audience. The prompt names the subject: "Show the apple pie recipe for a vegan diet")
- slider {label, min, max, step, value, unit, prompt}  (prompt must contain {value} and name the subject; releasing the slider opens a new adjusted card, e.g. "Plan the Tokyo trip for {value} people")
- scaler {label, base, value, min, max, step, unit, items:[{name, amount:number, unit}]}  (live, instant rescaling of quantities such as ingredients or costs; base is the amount the sources describe, value is where the control starts, e.g. the amount the person asked for)
- pricing {label, seats, billing:"monthly"|"annual", plans:[{name, prices:[{amount, currency:"USD", unit:"seat"|"flat", period:"month"|"year", billing:"monthly"|"annual", minSeats, includedSeats, source}]}]}  (plan or subscription prices. amount is the published figure only — per seat, or a flat tier — never a team total. source is the SOURCES number of the page that states that exact price. billing is "annual" when that page says billed annually or yearly, even if the figure is quoted per month; "monthly" only for month-to-month. Give both prices when both are published. seats is the team size asked about. The card multiplies seats × price locally and toggles billing with no new search. Do not repeat any dollar amount outside this node.)
- accordion {items:[{title, text}]}  (tap to expand details)
- reveal {items:[{front, back}]}  (tap-to-flip cards for quizzes, myths vs facts, terms)
icon: any lucide icon name in kebab-case, e.g. "thermometer", "map-pin", "clock", "trending-up".
tone: "default"|"muted"|"primary"|"positive"|"negative"|"warning".`;

const DEPTH_HINT = {
  brief: 'Keep it to a glance: 3-4 top-level nodes, almost no prose.',
  standard: 'Aim for 4-6 top-level nodes.',
  detailed: 'Be thorough but tidy: up to 8 top-level nodes, grouping extra detail into tabs or accordions.',
} as const;

const isVideo = isVideoUrl;

/** A watch ask with a playable source opens on that video, placed without a model call so it can't be left out. */
function videoLead(req: DesignRequest): CardNode | undefined {
  if (!wantsVideo(req.followup?.question ?? req.query)) return undefined;
  const at = req.search.results.slice(0, 12).findIndex((r) => isVideo(r.url));
  return at >= 0 ? { type: 'video', source: at + 1 } : undefined;
}

/** The sentences a complete answer most likely needs, listed so the writer does not skip them. */
function keyLinesBlock(req: DesignRequest): string {
  const lines = keyLines(req.followup?.question ?? req.query, req.pages);
  console.log(JSON.stringify({ zo: 'key-lines', pages: req.pages.map((p) => [p.n, p.text.length]), lines: lines.map((l) => `[${l.n}] ${l.line.slice(0, 90)}`) }));
  if (!lines.length) return '';
  return `\n\nKEY LINES (sentences from the page text that state a figure or a rule this question turns on; include each one the answer needs, with its citation)\n${lines.map(({ n, line }) => `[${n}] ${clip(line, 240)}`).join('\n')}`;
}

/**
 * The figure the question turns on ("the fee" of a renewal, "income limits" in an IRA table), as the search snippets
 * state it. A how-to card without the $130 fee, or a Roth table without the married-filing-jointly range, misses what
 * was asked even when a source states it.
 */
function askedFigureBlock(req: DesignRequest): string {
  const found = askedFigureLines(req.followup?.question ?? req.query, req.search.results);
  if (!found) return '';
  return `\n\nASKED FIGURE (the question needs the ${found.item}. These source lines state it: put the ${found.item} on the card, in the lead or the table, with its citation)\n${found.lines.map(({ n, line }) => `[${n}] ${clip(line, 260)}`).join('\n')}`;
}

function sourcesBlock(search: SearchResponse, pages: PageText[], pageChars = 2800): string {
  const results = search.results.slice(0, 12).map((r, i) => `[${i + 1}] ${isVideo(r.url) ? 'VIDEO ' : ''}${r.title} (${r.domain}${r.date ? `, ${r.date}` : ''}): ${clip(r.snippet, 420)}`);
  const pageBlock = pages.length ? `\n\nPAGE TEXT (readable content of some sources, cite with the same number)\n${pages.map((p) => `[${p.n}] ${clip(p.text, pageChars)}`).join('\n\n')}` : '';
  const knowledge = search.knowledge ? `\nEncyclopedia (${search.knowledge.url}): ${search.knowledge.title} — ${clip(search.knowledge.extract, 900)}` : '';
  const images = search.images.slice(0, 12).map((img, i) => `${i}: ${img.title || img.source}`);
  return `SOURCES\n${results.join('\n')}${knowledge}${pageBlock}\n\nIMAGES (use by index)\n${images.join('\n') || 'none'}`;
}

export interface DesignRequest {
  query: string;
  pattern: string;
  depth: LayoutPlan['depth'];
  search: SearchResponse;
  pages: PageText[];
  simple?: boolean;
  followup?: FollowupContext;
  /** A follow-up search. Its design call stays short. */
  fromFollowup?: boolean;
  /** Compact summary of earlier turns, for resolving references in follow-ups. */
  context?: string;
  /** Reason step by step before designing (slower, for hard questions). */
  think?: boolean;
  /** What the person actually wants, read from the query before searching. */
  intent?: string;
  /** T442: fill pictures on tiles and media rows the designer left blank. */
  rowImages?: RowImagePlan;
  /** The one person a profile card is about. */
  person?: ProfilePerson;
  /** Which sources answer the goal as of today, judged before designing. */
  brief?: SourceBrief;
  /** A figure the sources already imply (an age, a quotient, the newest score, a year, a century). */
  facts?: { lead: string; note: string; hint?: boolean };
  /** Server-built lead (live price and chart) the card opens with; the model designs what follows. */
  ticker?: CardNode;
  /** Stop the model once a lead price is already on the card. */
  deadlineMs?: number;
  /** Products already compared. A follow-up that adds one keeps their price and picture. */
  priorBody?: CardNode[];
  priorImages?: { thumb: string }[];
}

export interface DesignEvents {
  /** The model started reasoning (only when `think` is set). */
  thinking?: () => void;
  /** Placeholder regions that indexed nodes will fill (parallel design only). */
  layout: (regions: CardNode[]) => void;
  head: (head: Omit<AnswerCard, 'body'>) => void;
  /** `index` is the node's position in the card; parallel regions may arrive out of order. */
  node: (node: CardNode, index: number) => void;
  followups: (items: string[]) => void;
  /** Attribution for a picture placed on the card. */
  credit: (credit: ImageCredit) => void;
  /**
   * The card text is written. Starts the answer review so it runs while pictures resolve.
   * The caller applies the review after pictures, so a picture patch cannot overwrite a fix.
   */
  beginReview?: () => void;
}

export interface DesignSummary {
  /** 'reasoning' marks answers built from thinking and general knowledge rather than sources. */
  engine: 'composed' | 'reasoning' | 'extractive';
  removed: number;
  via?: string;
}

function followupRules(f: FollowupContext | undefined, originalQuery: string): string {
  if (!f) return '';
  switch (f.mode) {
    case 'refine':
      return `\n\nTHIS IS AN ADJUSTED VERSION of CURRENT CARD (below), which answered "${originalQuery}". The person asked: "${f.question}". Output a complete new card that applies the change: keep the same subject and everything that still applies, restructure freely if the change calls for a different layout, and make the change obvious in the subtitle. Mark the matching choices option as selected and move any slider or scaler to the requested value. A "keep only" change drops alternatives that do not match, and does not copy one school, employer, or team into a second role the current card did not give it. The original card stays on screen above, so do not describe what changed in prose.`;
    case 'answer':
      if (compareSides(originalQuery).length >= 2) {
        return `\n\nTHIS IS A FOLLOW-UP on the comparison "${originalQuery}". The person asked: "${f.question}". Keep one tile and one column per side. The title and every label are the side names only. Do not append the question onto a name. Answer the question for each side with the figure a source states for that side. Keep each side's own price and photo. A newly named object gets its own tile and column, and only the facts a source states for it. Do not copy another side's price, photo, spec, or citation onto it. If one side's cell already states the figure, do not say the sources lack that figure. An empty cell can say only that side's figure is missing.`;
      }
      return `\n\nTHIS IS A FOLLOW-UP. The original search was "${originalQuery}". Design a focused card that answers only the follow-up question "${f.question}". The first body node is the answer to that question. Do not repeat the previous card's lead when this question asks about a different case of the same subject. "Of those", "of these", "which of the ones you listed", "drop any", or "keep only" classifies only the items already on the card. Do not add a new item, and do not state a count of them that is not how many are still listed. Each object in the conversation has a stable id. Identify that object before a fact. A question about the same objects updates those ids. A question that names a different object, or adds one, creates a new id. Do not copy another id's price, photo, spec, or citation onto it.`;
    case 'chat':
      if (f.calculate || isCalculationAsk(f.question)) {
        return `\n\nTHIS IS A CALCULATION using only figures already on the card and in SOURCES for "${originalQuery}". The person asked: "${f.question}". The body is the arithmetic: the result first, then each figure with the unit and the label the source gave it. A clock time such as 15:07 stays whole. Do not summarize an article, and do not use a headline as the answer. The title is the subject already on screen, with that subject's capitalization.`;
      }
      return `\n\nTHIS IS A CONVERSATION TURN, NOT A SEARCH. Reply to "${f.question}" like a thoughtful expert assistant: understand what they really need given the conversation, think it through, and give a direct, confident answer first, then the reasoning or steps that support it. Use the conversation, your general knowledge and the SOURCES where relevant. You may reason, calculate, compare, plan and advise here. Do not invent current specifics (today's prices, recent events, live figures, exact specs you are unsure of); when those matter, say what to check and add a "search" action for it. Only cite [n] when a statement really comes from that source.`;
    default: {
      const unreachable: never = f.mode;
      return unreachable;
    }
  }
}

const DESIGNER = `You are the UI designer of an assistant that both searches the web and thinks. Every message gets one answer card, like a purpose-built app screen for exactly this answer: think about what a person expects to see and how a dedicated app would present it (a live reading gets a huge hero number with a swipeable series of tiles; a recipe gets time and servings tiles then numbered steps; a comparison gets a table and a verdict). Compose from the grammar below, choosing the components and arrangement that make the answer instantly readable.

${GRAMMAR}

STYLE — visual first, minimal text
- Show, don't tell: numbers, icons, pictures, charts, tables and timelines carry the answer; words only label them. The card should be understood in a 3-second glance.
- Never restate the card title as a heading; the header already shows it.
- If the sources only support a few facts, make the card shorter: drop any skeleton slot you cannot fill with new information instead of rephrasing something already shown.
- Text budget: labels 1-4 words; tile and stat values as short as possible; subtitles under 10 words; a text node is 1-2 short sentences. Never repeat the same fact in two places. No filler ("Here is", "In summary", "It is important to note"). Never end a sentence with an ellipsis: finish it, or leave the unfinished tail out.
- When the person wants to understand something (why/how/what is, or an explainer layout), explanation is the content: use clear, plain sentences in short paragraphs or an accordion, keep every step of the reasoning (don't skip what a newcomer needs), and add a one-line analogy. Still concise.
- Predict what they will want next: offer the 1-3 most likely adjustments as controls (choices, slider, scaler) or "refine" actions — e.g. a different budget, size, date range, audience or level of detail — so they never have to type a clarification.
- Pictures: every picture must show the specific item it sits next to — each product, place, dish or person gets its own imageQuery with its exact name. Use pictures where seeing the item helps (products, places, food, people, animals, landmarks, designs); skip them for abstract topics. Never add an image for a mechanism (softmax, attention, a heatmap, how something works): a page preview is not that figure. Never attach imageQuery or imageRef to a fact tile (host, co-hosts, network, new episodes, schedule, rating, genre, runtime); those stay text. Never reuse one picture for several items and never use a general stock-style photo. Never use an IMAGES index for an item when the image's description names another item or says vs/compare; give each item its own imageQuery instead.
- Charts and tables only when they add understanding: a chart needs 3+ comparable magnitudes from the sources (a trend, a ranking, shares of a whole). Never chart two numbers, clock times, or a list of game scores — those are a table, one row per game, with the full names. A table needs 2+ items compared across 2+ attributes. A stat or tile is better for a single number.

FIT THE KIND OF REQUEST
- Quick fact (who, when, how tall, what time, define a word): the answer in a hero or one sentence, a line of context, and little else — 2-3 nodes.
- How-to or recipe: time, difficulty or servings tiles, what you need, numbered steps, then one tip.
- Best X / what to buy: the verdict first, then a media list of picks — each with its own picture and a price or score badge — then what to look for.
- People, products, or other named things (who, which, standouts, sleepers): each pick is a name from the sources, with the stat or reason that source states. A checklist that restates the question is not the answer. If the sources name none, one callout says the sources named none.
- X vs Y: a table across the attributes that matter and a one-line verdict on who should pick which. When the comparison is priced plans or tools, a pricing node carries each plan's published price.
- Best tool / which plan / what it costs for a team: a pricing node, one row per plan. Do not put the team total in a hero, stat, tile or table.
- Person, place, company or product: profile with picture and key facts, then a short background. A precise bio fact (a birthplace, an ownership share, or an award) is included only when a source about that person states it. Leave it out when sources disagree or a fetched page contradicts the snippet, and do not repeat it on a later turn that did not ask for it.
- Which of a group did something (appeared in, won, played): one tile per person, value Yes or No. Yes only when a source names that person for that appearance. A credit, video, or song that does not name them is No.
- News or anything recent: the latest development first with its date; date every item; cite each one and link each story to its source.
- Wants to watch, listen or go somewhere (videos, tutorials, channels, tools, booking, official sites): put the destinations first as video or links nodes, then a short summary. If they ask for a video or tutorial and a VIDEO source fits, the card opens with one video node.
- Health, medical, legal, money or safety: give the useful answer plainly, then one short callout on when to see a professional. Never alarmist, never refuse a general question.
- Writing for them (email, message, post, letter, rewrite): one complete draft node first, ready to send — no placeholders like [Name] unless the detail is truly unknown — then choices for tone or length.
- Code: a complete, runnable code node first, then a short explanation of the key lines and how to run it.
- Plans (trip, workout, study, meals): key numbers as tiles, then the plan in tabs by day or phase.

HEADER
- title: 2-6 words naming the subject like an app screen title ("Apple Pie Recipe", "Tokyo in 3 Days") — never a question or a full sentence. A comparison names its sides ("Dybantsa vs Draft Classes") and may pass 40 characters to do that; every other title stays within 40 characters. Never title the card with an earlier question.
- subtitle: at most 8 words of useful context (what kind of answer, for whom, or how fresh), never a repeat of the title.

RULES
- Every number, value and fact must come from SOURCES or PAGE TEXT. Never estimate, never use typical or example values, never fill a slot from general knowledge. Any number not found in the sources is automatically deleted, so leave such nodes out. Cite a number only with the source that states that number. Never emit a year, count, or name as an empty slot, an em dash, or a [placeholder]: if the figure is missing, omit that clause. A number inside quotation marks is part of the quote and stays. A research question prefers papers, preprints, and official pages over news and videos. Cite a paper with the DOI, PMC ID, or arXiv ID the source states. When an authority has both a public guideline page and a training or course page, quote the public guideline. A verdict uses the strength the source states: do not soften a clear no into "weak evidence", and do not turn weak evidence into a no. A shopping pick includes its price when a source states one, and a pick with no price does not come before a priced pick that matches the ask.
- Write in the language of the question. Leave out a sentence that is in another language. A blog, slideshow, or classroom page that names a different year or number than an encyclopedia or official page is not a disagreement: use the encyclopedia or official figure, and do not add a disagreement callout.
- A score or schedule is one row per game. Never repeat a matchup. If the sources do not list the games asked for, say so in one callout instead of listing games from another day.
- A follow-up about one attribute (battery, price, storage) answers that attribute with the figures the sources state for the things being compared. Never paste an unfinished snippet, and never bring in a product the question did not name. The title answers the new question: where someone teaches or works is the institution, and a what-if price states the tax on that price.
- When the person asks for a quote, quote the sentence that answers the question, including the numbers that sentence states. A nearby sentence is not a substitute, and a sentence cut off mid-way is not the quote. When they name the document (a guideline, a law, a report), quote that document's own sentence; another page's summary of it ("According to the guidelines, adults need …") is not the quote.
- A how-to is a steps node: the ordered steps the official page states, each with its title and the sentence that page uses. A short paragraph is not the steps.
- A live price, tax, or fee leads with the figure the current official source states. Every other number on the card agrees with that figure or with a component that same page states. Do not label every component with the combined figure.
- A fee lists each other charge a source names once. The amount on that row is the one on the line that names the charge. Do not add a second row for the same charge.
- A health answer leads with the official figure or verdict and names the body that set it (USPSTF, CDC, ACOG, USDA, WHO, FDA) with its grade, classification or limit when a source states it. It then gives who it applies to, the threshold that keeps it safe (a cooking temperature, a daily limit, an acceptable daily intake), and the main risk the source names. Advice not to start a medicine says to ask a clinician and not to stop one already prescribed on your own. A line under it does not state a different figure or the opposite advice.
- A fee is the one for the route asked: renewing by mail shows the application fee. A fee for another route (in person, expedited, a facility or acceptance fee) is labeled with that route, never shown as the fee.
- A comparison stays a visual table with one column per product. Search and show each product the question named. Do not say a side has no specs, or is not in the sources, when that product was not searched. A variant the question did not name (Pro, Plus, Max, Mini, Ultra) is a different product.
- A line under a verdict has to agree with it. Do not add a claim the verdict rejects. If a page does not say whether a paper is a review or an original study, say that, and do not assert either one.
- A request for peer-reviewed papers lists the papers a source identifies, each with its title and an open link. An empty list is not an answer. Do not invent a title. A count such as "of the three" matches how many picks the card shows, a headline price is the price on that pick's row, and a pick stays inside the stated budget and spec.
- Numbered steps are 1, 2, 3 with no gaps. Keep every step a newcomer needs.
- Never compute new numbers yourself (multiplying, converting, summing), except in two cases. When the TASK says the sources already imply a lead figure, that figure is the hero. When the follow-up asks you to calculate from figures already on the card or in the sources, the body is that calculation, each number keeps the unit and label the source gave it, and a headline is not the answer. When quantities should change with an amount (servings, loaves, people, budget), use a scaler node whose base and amounts are exactly the source values; the person rescales it live.
- Plan and subscription prices always go in a pricing node, as the published per-seat or flat amount with its source number. Set billing to annual when the source says billed annually, even if the number is per month. Never multiply by people or seats, and never write a dollar amount or team total anywhere else on the card. If the sources do not state a price, leave that amount out.
- If the sources don't contain what the person asked for (for example a live reading or a price), say so honestly in a short callout and point to the best sources to check.
- Leave out any source that isn't about the ask; never list one only to say it doesn't mention the subject ("mentions an NYU professor, but not Jessica Chen").
- Never describe how sources were fetched (robots.txt, blocked, paywalled, could not load), and never offer an action about it (unblocking, a crawler, an abuse email). The person only sees what the sources say.
- Put citations like [2] inside text nodes where useful. Prefer visual components (hero, tiles, stats, charts, tables, timelines) over paragraphs; keep text short.
- Nesting depth at most 4.
- Follow-up questions and action queries may only assume what this card states. Never build one on an event the sources don't date to now: a piece about "October 10" from an earlier year (an anniversary, "one year on", "will it repeat?") is not today's news, and a number from it is not today's move.`;

/** Both system prompts are identical across requests so the provider can cache them. */
const SYSTEM_WHOLE = `${DESIGNER}
- Start from the SKELETON layout given in the TASK. Replace every slot with real components; you may add, drop or rearrange nodes if it serves the answer better.
- Lead with the answer: the first body node must be small and already useful on its own (a hero or a one-sentence answer), so it appears on screen immediately.
- Every figure or item the question asks for goes in the body when a source states it. An action or a choice offers a next step; it never holds an answer the body leaves out.
- A date, "today", "now" or a store name goes next to a figure only when that figure's source states it. An undated deal is not today's price, and a month the source does not give is not added. When sources give different figures for the same thing, lead with the newest source's figure; a figure from a source years older appears only with its year, never as the answer.
- Include at least one interactive node (choices, slider, scaler, pricing, accordion or reveal) whenever the answer has something worth adjusting, exploring or testing. For plan prices, the interactive node is pricing.
- Finish with an actions node (2-4 useful next steps; prefer "refine" for changes to this card; never repeat an option the choices node already offers) and a citations node when sources were used.

OUTPUT FORMAT — JSON Lines, streamed to the screen as you write:
Line 1: {"title":string,"subtitle":string,"icon":string,"accent":tone}
Then exactly one line per top-level body node, each a complete compact JSON object (children nested inside it).
Last line: {"followups":[4 short follow-up questions a person would actually ask next, each naming the subject so it stands alone, e.g. "How long does apple pie keep?" not "How long does it keep?" A person is named, "Sergio de Larrea, Mavericks rookie", never "Who is", "What is", or "Why is" in front of the name. Never a fragment, a restatement of this card's title, a question that drops the subject (a sports follow-up still names the league or team), "Explain" in front of a title, or "one" used only to point ("the celtics one", "which one").]}
No code fences, no prose, no blank lines, no line breaks inside a JSON object.`;

const SYSTEM_REGION = `${DESIGNER}
- You are one of several designers building the same card in parallel. The TASK tells you which part is yours and what the others cover; stay in your lane and never repeat their content. If your region is a list of items (picks, options, places), it holds the whole list.
- Output only what the TASK asks for, as JSON Lines: one complete compact JSON object per line. Every node carries a \"type\" field, e.g. {\"type\":\"hero\",...}. No code fences, no prose, no blank lines, no line breaks inside a JSON object.`;

/** Today's date always; for "today"/"latest" asks, what current means and that every number stays on the subject. */
/** A product's price is what its maker charges now. A resale listing is not. */
function productPriceRule(asked: string): string {
  if (!brandPriceProbe(asked) && !/\bhow much (?:does|do|is|are) (?:a|an|the)\b/i.test(asked)) return '';
  return "- A product's price is its maker's current list price (MSRP): from the maker's own page, or a dated report of a price change (say when it changed and from what). A resale, used, refurbished or auction listing, a bid, or a trade-in offer is never the price; at most one line labeled resale.";
}

function liveQuoteRule(req: DesignRequest): string {
  const row = req.search.results[0];
  if (!isQuoteRow(row)) return '';
  return [
    `- LIVE MARKET DATA: source [1] (${row!.title}) is a quote fetched seconds ago. When the ask is about this price, its live price is THE current price: lead with it in a hero, with the day change as the delta, and cite [1].`,
    '- Every other price in SOURCES is historical. Show one only next to its own date and never call it current, latest, today\'s or an all-time high unless that source says so for that date. Leave out prices that are years old unless the ask is about history.',
    req.ticker
      ? '- The card ALREADY OPENS with a live price chart showing the current price, the change and an interactive chart with ranges. Do not add a price hero, a price stat or any price chart, and never say a chart, image or price data is missing or unavailable. Drop any chart or image slot in the skeleton. Start with the day range and 52-week range as two tiles, then why it is moving today from dated news sources [n], then anything else the ask needs.'
      : '- The daily closes in [1] make a good line chart; the day and 52-week ranges fit tiles.',
    '- Use news sources for why it is moving, not for the price.',
    /=X$/i.test(row!.url) || /\bto [A-Z]{3}\b/.test(row!.title)
      ? '- An exchange rate is shown the way it was asked: how many of the second currency one of the first buys. Do not add the inverse rate, a range of tiny inverse figures, or a converter row unless the ask is for one.'
      : '',
  ].filter(Boolean).join('\n');
}

function briefRules(req: DesignRequest): string {
  const b = req.brief;
  if (!b) return '';
  const refs = (ns: number[]) => ns.map((n) => `[${n}]`).join(' ');
  return [
    `- GOAL — a right answer gives: ${b.goal} Check every node against it; leave out anything that doesn't serve it.`,
    b.use.length ? (b.partial ? `- ${refs(b.use)} were checked as on-goal and current; other results may also serve the goal.` : `- Answer from ${refs(b.use)} (checked: on-goal and current).`) : '',
    b.stale.length ? `- ${refs(b.stale)} are outdated for this ask: never present their facts or numbers as current; leave them out.` : '',
    b.offTopic.length ? `- ${refs(b.offTopic)} are about something else (another person, product, place or period): never use them.` : '',
    b.conflicts.length ? `- Sources disagree: ${b.conflicts.join(' ')} Trust the live or newest authoritative source and date the figure you show.` : '',
    b.missing && !(req.ticker && (CHART_TALK.test(b.missing) || /\b(?:price|quote|market data|trading)\b/i.test(b.missing))) ? `- The sources don't answer: ${b.missing} Say that in one short warning callout. The title still names what was asked. Do not lead with a hero whose only point is that the sources were the wrong subject.` : '',
  ].filter(Boolean).join('\n');
}

function seasonStatRule(req: DesignRequest): string {
  const asked = `${req.query} ${req.followup?.question ?? ''}`;
  if (!/\bpre-?season\b/i.test(asked)) return '';
  return '- PRESEASON: the person asked for preseason stats. A regular-season average, a career line, or a projection is not the preseason line. When PAGE TEXT or SOURCES state a preseason game, lead with that line (points, rebounds, assists, the opponent and the date). Never label a season average as preseason.';
}

function timeRules(req: DesignRequest): string {
  const today = `- Today is ${new Date().toISOString().slice(0, 10)} (UTC).`;
  const askedQuery = req.followup?.question ?? req.query;
  const newest = /\b(?:most recent|latest|current|this year|this season)\b/i.test(askedQuery)
    ? '- The ask wants the newest instance. When the sources name several seasons, years, or editions, answer with the highest one that has the figure. An earlier season or year is not the most recent, latest, or current.'
    : '';
  const asked = stricter(guessFreshness(req.query), guessFreshness(req.followup?.question ?? ''));
  if (asked !== 'day' && asked !== 'week') return [today, newest].filter(Boolean).join('\n');
  const span = asked === 'day' ? 'today or the past 24 hours' : 'the past 7 days';
  return [
    today,
    newest,
    `- This ask is time-sensitive: lead with items dated ${span} (use the source dates) and say when each happened. Leave older items out, or put them last under an "Earlier" label; never present them as today's.`,
    '- Every stat, number and item must be about what was asked: no market indices, stock prices or app rankings unless the ask is about markets, stocks or rankings.',
  ].filter(Boolean).join('\n');
}

function taskBlock(req: DesignRequest): string {
  const pattern = patternById(req.pattern);
  const asked = req.followup?.question ?? req.query;
  const querySides = compareSides(req.query).map((side) => cleanSideName(side));
  const askedSides = compareSides(asked).map((side) => cleanSideName(side));
  const sides = (req.pattern === 'compare' ? (querySides.length >= 2 ? querySides : askedSides) : [])
    .filter((side, index, all) => all.findIndex((item) => item.toLowerCase() === side.toLowerCase()) === index);
  const followFact = req.followup && sides.length >= 2 ? ` The follow-up asks "${req.followup.question}". Answer that for each side. A label is the side's name only.` : '';
  return [
    `- Pre-selected layout: "${pattern.label}" (${pattern.description}).`,
    sides.length >= 2 ? `- Compare exactly these sides, not an earlier topic: ${sides.join(' | ')}. The title names the sides. Identify each side before writing its facts. Use a table, or one section per side, with only facts from the sources. A biography of one side does not answer. If the sources never line the sides up, say so in one callout and still show what each side's sources do say. A different model number is a different product: never copy specs, a price, a photo, or a citation from one model onto another. A VIDEO source can show that a review exists; state a spec or a price only when that source's text states it. Never end a sentence with an ellipsis.${followFact}` : '',
    asksLocalConditions(asked) ? '- Local reading: when a National Weather Service forecast is in the sources, its high, low and sky for today are the readings, cited to it. The title is the place (city and region), never the word Weather or Forecast. The hero is the current temperature and the sky only — do not repeat the place as a hero label. Every other reading (humidity, wind, pressure, a later hour) appears once. A series is later periods, never another copy of right now.' : '',
    `- ${DEPTH_HINT[req.depth]}`,
    req.intent ? `- What the person wants: ${req.intent} Answer that; sources that only match their words but not this are background at most.` : '',
    req.simple ? '- Write for a 10-year-old: plain words and a friendly analogy.' : '',
    req.facts ? (req.facts.hint ? `- The sources imply part of the answer: ${req.facts.lead}. ${req.facts.note}` : `- The sources already imply the answer. Lead with ${req.facts.lead}. ${req.facts.note}`) : '',
    timeRules(req),
    productPriceRule(asked),
    softwarePriceAsk(asked) ? '- Software prices come only from the vendor pricing pages in the sources. A comparison site, a review, or a blog is not the price. Cite each price to that vendor page. A plan is free only when that page says so, including a user limit it states. A plan with a price on that page is paid. Show the per-user price, not a team total.' : '',
    liveQuoteRule(req),
    seasonStatRule(req),
    briefRules(req),
    followupRules(req.followup, req.search.query).trim().replace(/^/, '- '),
    req.search.results.length && nameWithWorkplace(asked)
      ? '- This ask is one person at a workplace. If the sources name that person, title the card with their name and use only their roles, portrait, and pages. If the sources do not name that person, say so in one sentence. Do not retitle the question, and do not use another person\'s role, photo, or bio.'
      : '',
    req.search.results.length ? '' : nameWithWorkplace(asked)
      ? '- No page names a person by that given name at that workplace. Say that no matching person was found. Do not guess a job, a handle, or a public role.'
      : '- No web sources were found for this; answer from general knowledge, say it may be out of date, and do not cite sources. Do not state prices or other figures that change over time, and never say what sources show or agree on.',
    req.context ? `- Conversation so far (use it to resolve references like "it" or "the cheaper one"; don't repeat it):\n${req.context}` : '',
  ]
    .filter((l) => l && l !== '- ')
    .join('\n');
}

/** Numbers the card may show: never from a source the brief found outdated or about something else. */
/** The source links, where a paper's DOI or arXiv number usually is. */
function linksOf(req: DesignRequest): string {
  return req.search.results.map((row) => row.url).join(' ');
}

export function corpusOf(req: DesignRequest): string {
  const rejected = rejectedSources(req.brief, Math.min(req.search.results.length, BRIEF_ROWS));
  return [
    req.query,
    // A figure worked out from the sources' own facts (an age, the years since a start date) is grounded by them.
    req.facts?.lead ?? '',
    req.followup?.question ?? '',
    req.followup?.baseCard ? JSON.stringify(req.followup.baseCard) : '',
    ...req.search.results.filter((_, i) => !rejected.has(i + 1)).map((r) => `${r.title} ${r.snippet} ${r.date ?? ''}`),
    req.search.knowledge?.extract ?? '',
    ...req.pages.filter((p) => !rejected.has(p.n)).map((p) => p.text),
  ].join(' ');
}

type Parsed = { kind: 'head'; head: Omit<AnswerCard, 'body'> } | { kind: 'node'; node: CardNode } | { kind: 'followups'; items: string[] } | { kind: 'dropped' };

/** Parses one streamed output line into a sanitized, grounded piece of the card. */
function priceSources(req: DesignRequest): PriceSource[] {
  return req.search.results.slice(0, 30).map((r) => ({ url: r.url, date: r.date }));
}

/** Drops citation markers and citation nodes when there is nothing to cite. */
function uncite(node: CardNode): CardNode | undefined {
  if (node.type === 'citations' || node.type === 'code') return node.type === 'code' ? node : undefined;
  const strip = (value: unknown): unknown => {
    if (typeof value === 'string') return value.replace(/\s*\[\d+\]/g, '').replace(/ {2,}/g, ' ').trim();
    if (Array.isArray(value)) return value.map(strip).filter((item) => item !== undefined);
    if (value && typeof value === 'object') {
      const src = value as Record<string, unknown>;
      if (src.type === 'code') return src;
      if (src.type === 'citations') return undefined;
      const out: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(src)) {
        const next = strip(item);
        if (next !== undefined) out[key] = next;
      }
      return out;
    }
    return value;
  };
  const next = strip(node);
  if (!next || typeof next !== 'object') return undefined;
  const card = next as CardNode;
  if (card.type === 'text' && !card.text) return undefined;
  if ('children' in card && card.children.length === 0) return undefined;
  return card;
}

function emitReady(node: CardNode | undefined, bare: boolean): CardNode | undefined {
  if (!node) return undefined;
  return bare ? uncite(node) : node;
}

function parseLine(line: string, g: Grounding, imageCount: number, query: string, sources?: PriceSource[], seatQuery?: string, claims?: ClaimSource[], corpus = ''): Parsed | undefined {
  const json = line.replace(/^```(?:json)?|```$/g, '').replace(/^\s*(?:\d+[.)]|[-*•])\s*/, '').replace(/,$/, '').trim();
  if (!json.startsWith('{')) return undefined;
  let obj: Record<string, unknown>;
  try {
    obj = JSON.parse(json) as Record<string, unknown>;
  } catch {
    return undefined;
  }
  if (Array.isArray(obj.followups)) return { kind: 'followups', items: obj.followups.filter((f): f is string => typeof f === 'string').slice(0, 4) };
  // Models sometimes key a node by its type ({"actions": {...}}) instead of using a "type" field.
  const keys = Object.keys(obj);
  if (!('type' in obj) && keys.length === 1 && NODE_TYPES.has(keys[0]) && obj[keys[0]] && typeof obj[keys[0]] === 'object') {
    obj = { type: keys[0], ...(obj[keys[0]] as Record<string, unknown>) };
  }
  // The header line: no node type, or an unknown type that still carries a title ({"type":"header","title":...}).
  if (!('type' in obj) || (!NODE_TYPES.has(String(obj.type)) && typeof obj.title === 'string')) {
    const head = sanitizeCard({ ...obj, type: undefined, body: [] }, imageCount, query);
    return { kind: 'head', head: { title: head.title, subtitle: head.subtitle && g.ok(head.subtitle) ? head.subtitle : undefined, icon: head.icon, accent: head.accent } };
  }
  const [clean] = sanitizeNodes([obj], imageCount, 0, { sources, query: seatQuery ?? query });
  const [grounded] = clean ? groundNodes([clean], g) : [];
  const fitted = grounded ? fitNode(grounded, seatQuery ?? query) : undefined;
  const asked = seatQuery ?? query;
  const bound = fitted && claims?.length ? bindClaims(fitted, claims, asked) : fitted;
  const constrained = bound ? constrainNode(bound, asked, corpus) : undefined;
  const shown = constrained ? dropModelDiagram(constrained) : undefined;
  if (!shown) {
    // Which check dropped a component the model wrote: the place to look when a region never shows up.
    const stage = !clean ? 'sanitize' : !grounded ? 'ground' : !fitted ? 'fit' : !bound ? 'claims' : !constrained ? 'constrain' : 'diagram';
    console.log(JSON.stringify({ zo: 'dropped', stage, type: String(obj.type), raw: json.slice(0, 400) }));
  }
  return shown ? { kind: 'node', node: shown } : { kind: 'dropped' };
}

/** A node written outside the design stream (the answer review) passes the same sanitize and grounding gates. */
export function gateNode(raw: unknown, req: DesignRequest): CardNode | undefined {
  const chat = req.followup?.mode === 'chat';
  const g = new Grounding(chat ? `${corpusOf(req)} ${req.context ?? ''}` : corpusOf(req), chat, linksOf(req), !req.search.results.length);
  const claims = chat ? [] : claimSources(req.search.results, req.pages);
  const parsed = parseLine(JSON.stringify(raw), g, Math.min(req.search.images.length, 12), req.query, priceSources(req), req.followup?.question ?? req.query, claims, corpusOf(req));
  const node = parsed?.kind === 'node' ? emitReady(parsed.node, req.search.results.length === 0) : undefined;
  return req.ticker ? withoutCharts(node) : node;
}

const NODE_TYPES = new Set<string>(['stack', 'grid', 'section', 'tabs', 'scroller', 'divider', 'hero', 'heading', 'text', 'stat', 'tile', 'keyvalue', 'list', 'chart', 'progress', 'rating', 'table', 'timeline', 'steps', 'diagram', 'proscons', 'badges', 'quote', 'callout', 'draft', 'code', 'links', 'video', 'image', 'gallery', 'profile', 'actions', 'choices', 'slider', 'scaler', 'pricing', 'accordion', 'reveal', 'citations'] satisfies CardNode['type'][]);

/** Explanations and conversation turns may run longer; everything else stays glanceable. */
function textCap(req: DesignRequest): number {
  return req.followup?.mode === 'chat' || req.pattern === 'explainer' || req.simple ? 700 : 320;
}

const MAX_CONTENT_NODES = 8;

const isContent = (n: CardNode) => n.type !== 'actions' && n.type !== 'citations';

/** Runs the verdict gate on every node before it is shown. Picture updates pass through the same function, so a later patch keeps the corrected tile. */
function bindVerdict(req: DesignRequest, emit: (node: CardNode, index: number) => void): (node: CardNode, index: number) => void {
  const session = new VerdictSession({ query: req.followup?.question ?? req.query, results: req.search.results, pages: req.pages });
  return (node, index) => {
    const { node: next, revisions } = session.offer(node, index);
    for (const rev of revisions) emit(rev.node, rev.index);
    emit(next, index);
  };
}

/** Streams a designed card from a single call: header first, then each grounded top-level node as soon as it is written. */
export async function designStream(req: DesignRequest, env: Env, on: DesignEvents): Promise<DesignSummary> {
  const imageCount = Math.min(req.search.images.length, 12);
  if (!hasLlm(env)) return extractive(req, on);

  const chat = req.followup?.mode === 'chat';
  const corpus = corpusOf(req);
  const claims = chat ? [] : claimSources(req.search.results, req.pages);
  const g = new Grounding(chat ? `${corpus} ${req.context ?? ''}` : corpus, chat, linksOf(req), !req.search.results.length);
  const polish = new Polisher(textCap(req));
  const pictures = new PictureResolver(env, req.search.images, on.credit, req.query, undefined, req.rowImages && { ...req.rowImages, results: req.search.results });
  pictures.useLogos(teamLogos(req.search.results));
  const emitNode = bindVerdict(req, on.node);
  const base = req.followup?.mode === 'refine' && req.followup.baseCard ? `CURRENT CARD\n${JSON.stringify(req.followup.baseCard).slice(0, 12000)}\n\n` : '';
  const asked = req.followup?.question ?? req.query;
  const diagramTask = diagramsOn(env.ZO_DIAGRAMS, asked) ? requestDiagram(env, asked, corpusOf(req)) : Promise.resolve(undefined);
  const user = `${sourcesBlock(req.search, req.pages)}${keyLinesBlock(req)}${askedFigureBlock(req)}\n\n${base}SKELETON\n${JSON.stringify(patternSkeleton(req.pattern, asked))}\n\nTASK\n${taskBlock(req)}\n\nQUERY: ${asked}`;

  let headSent = false;
  let index = 0;
  let contentNodes = 0;
  if (req.ticker) {
    on.node(req.ticker, index++);
    contentNodes++;
  }
  let removed = 0;
  let via: string | undefined;
  let lines = 0;
  let unparsed = 0;
  let failure: string | undefined;
  try {
    const sources = priceSources(req);
    via = await llmLines(env, SYSTEM_WHOLE, user, 2800, (line) => {
      lines++;
      const parsed = parseLine(line, g, imageCount, req.query, sources, req.followup?.question ?? req.query, claims, corpus);
      if (!parsed) {
        unparsed++;
        return;
      }
      switch (parsed.kind) {
        case 'followups':
          return on.followups(parsed.items);
        case 'head':
          if (headSent) return;
          headSent = true;
          return on.head(parsed.head);
        case 'node': {
          const ready = emitReady(polish.apply(parsed.node), req.search.results.length === 0);
          const node = req.ticker ? withoutCharts(ready) : ready;
          if (!node) return;
          if (isContent(node)) {
            if (contentNodes >= MAX_CONTENT_NODES) return;
            contentNodes++;
          }
          return pictures.emit(node, index++, emitNode);
        }
        case 'dropped':
          removed++;
          return;
        default: {
          const unreachable: never = parsed;
          return unreachable;
        }
      }
    }, { think: req.think, onThinking: on.thinking, ...(req.followup || req.fromFollowup ? { deadlineMs: 12_000 } : {}) });
  } catch (err) {
    console.error('Design stream failed', err);
    failure = err instanceof Error ? err.message : String(err);
  }
  const diagram = await diagramTask;
  if (diagram && contentNodes < MAX_CONTENT_NODES) {
    contentNodes++;
    pictures.emit(diagram, index++, emitNode);
  }
  if (!contentNodes) {
    await pictures.flush();
    // One line per fallback so `wrangler pages deployment tail` shows why the model gave no card.
    console.warn('design fallback', JSON.stringify({ via: via ?? null, lines, unparsed, removed, head: headSent, failure: failure?.slice(0, 200) ?? null }));
    return extractive(req, on);
  }
  if (!chat) on.beginReview?.();
  await pictures.flush();
  return { engine: chat ? 'reasoning' : 'composed', removed, via };
}

const SMALL_WORDS = new Set(['a', 'an', 'and', 'as', 'at', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'vs', 'with']);

/** "symptoms of vitamin d deficiency" → "Symptoms of Vitamin D Deficiency", for when the model sends no title. */
function titleCase(q: string): string {
  const cased = q
    .trim()
    .replace(/[?.!]+$/, '')
    .split(/\s+/)
    .map((w, i) => (i > 0 && SMALL_WORDS.has(w.toLowerCase()) ? w.toLowerCase() : w === w.toLowerCase() ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
  return withoutRepeatedLead(cased);
}

/** Plain-language summary of what a skeleton region is for, from its slot hints. */
function regionPurpose(node: CardNode): string {
  const hints: string[] = [];
  const walk = (n: CardNode) => {
    if (n.type === 'slot') hints.push(n.hint);
    if ('children' in n) n.children.forEach(walk);
  };
  walk(node);
  return [...new Set(hints)].join(' + ') || node.type;
}

/** Finish-call nodes go after the regions: interactive control, then actions, then citations. */
const FINISH_ORDER: Partial<Record<CardNode['type'], number>> = { choices: 0, slider: 0, scaler: 0, pricing: 0, accordion: 0, reveal: 0, actions: 1, citations: 2 };
const FINISH_SLOTS = 3;

/**
 * Designs each top-level region of the skeleton in its own concurrent call, plus
 * one call for the header, an interactive control, actions, citations and
 * follow-ups. Regions fill their placeholders as soon as they are ready, so the
 * card completes in roughly the time of its slowest region.
 */
function modelLimit(req: DesignRequest): { deadlineMs: number } | undefined {
  if (req.deadlineMs) return { deadlineMs: req.deadlineMs };
  if (req.followup || req.fromFollowup) return { deadlineMs: 12_000 };
  return undefined;
}

export async function designParallel(req: DesignRequest, env: Env, on: DesignEvents): Promise<DesignSummary> {
  const imageCount = Math.min(req.search.images.length, 12);
  if (!hasLlm(env)) return extractive(req, on);

  const lead = videoLead(req);
  const query = req.followup?.question ?? req.query;
  const skeleton = patternSkeleton(req.pattern, query);
  const diagramOn = diagramsOn(env.ZO_DIAGRAMS, query);
  // "Visualize how a bill becomes a law": the card opens on the picture that was asked for.
  const diagramFirst = diagramOn && explicitDiagram(query);
  const baseLayout = lead ? [lead, ...skeleton] : skeleton;
  const regions = diagramOn ? layoutWithDiagram(baseLayout, !!lead, diagramFirst) : baseLayout;
  on.layout(regions);
  const sources = priceSources(req);
  const corpus = corpusOf(req);
  const claims = claimSources(req.search.results, req.pages);
  const g = new Grounding(corpus, false, linksOf(req));
  const pictures = new PictureResolver(env, req.search.images, on.credit, req.query, undefined, req.rowImages && { ...req.rowImages, results: req.search.results });
  pictures.useLogos(teamLogos(req.search.results));
  const emitNode = bindVerdict(req, on.node);
  const polish = new Polisher(textCap(req));
  const shared = `${sourcesBlock(req.search, req.pages, 2800)}${keyLinesBlock(req)}${askedFigureBlock(req)}\n\nTASK\n${taskBlock(req)}\n- Card regions, top to bottom:\n${skeleton.map((r, i) => `  R${i + 1}: ${regionPurpose(r)}`).join('\n')}${lead?.type === 'video' ? `\n  (Above R1 the card already plays VIDEO source [${lead.source}]; don't add another video node for it.)` : ''}\n  FINISH: header, interactive control, actions, citations, follow-ups`;
  let contentNodes = 0;
  let removed = 0;

  let headSentAny = false;
  const regionCall = (region: CardNode, i: number) => {
    const user = `${shared}\n- YOU DESIGN R${i + 1}: ${JSON.stringify(region)}. The person is already looking at this arrangement, so keep it: a grid stays that grid, a stack stays that stack, a section keeps its title. Replace each slot with the component its shape names: a tile stays a tile, a table becomes a table with the same number of columns, steps stay steps, proscons stays proscons, a timeline stays a timeline, a hero becomes a hero or stat, a block becomes text, keyvalue or list. A chart slot stays a chart only for a ranking or a trend; a schedule, a tip-off, or a slate of scores becomes a table.${i === 0 ? ' R1 is the lead: it must answer the question at a glance.' : ''}\n- Output exactly one line: one JSON node.\n\nQUERY: ${query}`;
    let done = false;
    return llmLines(env, SYSTEM_REGION, user, 1200, (line) => {
      if (done) return;
      const parsed = parseLine(line, g, imageCount, req.query, sources, req.followup?.question ?? req.query, claims, corpus);
      if (parsed?.kind === 'node') {
        done = true;
        const node = emitReady(polish.apply(parsed.node), req.search.results.length === 0);
        if (!node || (node.type === 'video' && lead?.type === 'video' && node.source === lead.source)) return;
        contentNodes++;
        pictures.emit(node, diagramRegionIndex(i, !!lead, diagramOn, diagramFirst), emitNode);
      } else if (parsed?.kind === 'dropped') removed++;
    }, modelLimit(req));
  };

  const finishCall = () => {
    const user = `${shared}\n- YOU DESIGN FINISH. Output these lines:\n  1. {"title":string,"subtitle":string,"icon":string,"accent":tone} for the whole card\n  2. only if the answer has something worth adjusting, exploring or testing: one interactive node such as {"type":"pricing",...}, {"type":"choices",...} or {"type":"slider",...} that the regions above don't already cover. For plan or subscription prices this must be a pricing node.\n  3. {"type":"actions","items":[...]} with 2-4 useful next steps (prefer kind "refine" for changes to this card), none repeating an option of line 2\n  4. {"type":"citations","refs":[...]} with the source numbers that matter most\n  5. {"followups":[4 short follow-up questions a person would actually ask next, each naming the subject so it stands alone. A person is named, "Sergio de Larrea, Mavericks rookie", never "Who is", "What is", or "Why is" in front of the name. Never a fragment, a restatement of this card's title, a question that drops the subject, "Explain" in front of a title, or "one" used only to point.]}\n\nQUERY: ${query}`;
    let extra = 0;
    return llmLines(env, SYSTEM_REGION, user, 1000, (line) => {
      const parsed = parseLine(line, g, imageCount, req.query, sources, req.followup?.question ?? req.query, claims, corpus);
      if (!parsed) return;
      switch (parsed.kind) {
        case 'head':
          if (!headSentAny) on.head(parsed.head);
          headSentAny = true;
          return;
        case 'followups':
          return on.followups(parsed.items);
        case 'node': {
          if (parsed.node.type === 'heading' && !headSentAny) {
            const heading = emitReady(parsed.node, req.search.results.length === 0);
            if (heading?.type !== 'heading' || !heading.text) return;
            headSentAny = true;
            return on.head({ title: heading.text, subtitle: heading.eyebrow });
          }
          const node = emitReady(parsed.node, req.search.results.length === 0);
          if (!node) return;
          const order = FINISH_ORDER[node.type];
          return pictures.emit(node, order === undefined ? regions.length + FINISH_SLOTS + extra++ : regions.length + order, emitNode);
        }
        case 'dropped':
          removed++;
          return;
        default: {
          const unreachable: never = parsed;
          return unreachable;
        }
      }
    }, modelLimit(req));
  };

  if (lead) {
    contentNodes++;
    emitNode(lead, diagramFirst ? 1 : 0);
  }
  const diagramTask = diagramOn
    ? requestDiagram(env, query, corpusOf(req)).then((node) => {
        if (!node) return;
        contentNodes++;
        return pictures.emit(node, diagramSlotAt(!!lead, skeleton.length, diagramFirst), emitNode);
      })
    : Promise.resolve();
  const results = await Promise.allSettled([...skeleton.map((region, i) => regionCall(region, i)), finishCall(), diagramTask]);
  if (!headSentAny) on.head({ title: titleCase(req.query) });
  results.filter((r) => r.status === 'rejected').forEach((r) => console.error('region failed', (r as PromiseRejectedResult).reason));
  if (!contentNodes) {
    await pictures.flush();
    if (req.deadlineMs) return { engine: 'composed', removed: 0 };
    return extractive(req, on);
  }
  on.beginReview?.();
  await pictures.flush();
  const via = [...new Set(results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : [])))].join(' + ') || undefined;
  return { engine: 'composed', removed, via };
}

/** Builds a card straight from snippet sentences when no generator is available. */
function extractive(req: DesignRequest, on: DesignEvents): DesignSummary {
  const { search, pattern: patternId, query } = req;
  const asked = req.followup?.question ?? query;
  if (req.followup && isCalculationAsk(req.followup.question)) {
    const answer = calculationAnswer({
      question: req.followup.question,
      original: query,
      priorTitle: req.followup.baseCard?.title,
      card: req.followup.baseCard,
      search,
    });
    on.head({ title: answer.title, subtitle: answer.subtitle });
    const emitNode = bindVerdict(req, on.node);
    answer.nodes.forEach((node, i) => emitNode(node, i));
    return { engine: 'reasoning', removed: 0 };
  }
  const compared = patternId === 'compare' ? comparisonNodes(asked, search) : [];
  if (compared.length) {
    on.head({ title: comparisonTitle(asked, asked), subtitle: patternById(patternId).label });
    const emitNode = bindVerdict(req, on.node);
    compared.forEach((node, i) => emitNode(node, i));
    return { engine: 'extractive', removed: 0 };
  }
  // A chosen person gets the same profile layout as any person card, never a snippet and a photo collage.
  if (patternId === 'profile' && req.person) {
    const body = profileFallback(req.person, search.results, search.images, req.rowImages?.hintFor);
    const profile = body[0]?.type === 'profile' ? body[0] : undefined;
    on.head({ title: req.person.name, subtitle: profile?.subtitle || patternById(patternId).label });
    const emitNode = bindVerdict(req, on.node);
    body.forEach((node, i) => emitNode(node, i));
    return { engine: 'extractive', removed: 0 };
  }
  if (isHowToAsk(asked)) {
    const steps = howToFallback(asked, search.results, req.pages);
    if (steps) {
      on.head({ title: titleCase(howToHeading(asked) || asked), subtitle: patternById('steps').label });
      const emitNode = bindVerdict(req, on.node);
      steps.forEach((node, i) => emitNode(node, i));
      return { engine: 'extractive', removed: 0 };
    }
  }
  const cands = candidates(search);
  const stats = extractStats(cands, 4);
  const timeline = extractTimeline(cands);
  const k = search.knowledge;
  const onTopic = !!k && knowledgeMatches(query, k.title, k.description);
  // A picked choice ("Ray Lee Raycon Founder") carries the chosen person's photo, so its header names that person.
  const subject = personSubject(query);
  const personTitle = patternId === 'profile' && req.rowImages?.hintFor && subject ? (req.rowImages.hintFor(subject)?.name ?? subject) : '';
  const imageRef = k?.image ? search.images.findIndex((img) => img.thumb === k.image) : -1;
  const body: CardNode[] = [];
  const lead = videoLead(req);
  if (lead) body.push(lead);

  if (onTopic && k && ['profile', 'visual', 'explainer', 'answer'].includes(patternId)) {
    body.push({ type: 'profile', name: k.title, subtitle: k.description, imageRef: imageRef >= 0 ? imageRef : undefined });
  } else if (patternId === 'profile' && req.rowImages?.hintFor) {
    // Single-entity person card without a knowledge panel: header with the chosen person's photo,
    // only when a pooled picture passes the same image gate (never a namesake's).
    const name = subject;
    const hint = name ? req.rowImages.hintFor(name) : undefined;
    if (name && hint) {
      const target = targetFor(hint.name ?? name, '', undefined, { hintFor: req.rowImages.hintFor });
      const ref = search.images.findIndex((img) => accepts(target, img));
      if (ref >= 0) body.push({ type: 'profile', name: hint.name ?? name, imageRef: ref });
    }
  }
  if (cands[0]) body.push({ type: 'text', text: cands[0].text, size: 'lg' });
  if (stats.length >= 2) body.push({ type: 'grid', cols: 2, children: stats.map((s) => ({ type: 'stat', label: clip(s.label, 60), value: s.value })) });
  if (timeline.length >= 3) body.push({ type: 'timeline', items: timeline.map((t) => ({ when: t.when, title: t.text })) });
  const shown = search.images.map((img, i) => (mentionsAny(subject || query, img) ? i : -1)).filter((i) => i >= 0).slice(0, 6);
  if (shown.length >= 3 && ['visual', 'profile', 'spotlight'].includes(patternId)) body.push({ type: 'gallery', refs: shown });
  if (cands.length > 1) body.push({ type: 'section', title: 'Key points', icon: 'pin', children: [{ type: 'list', style: 'check', items: cands.slice(1, 6).map((c) => ({ text: c.text, meta: c.domain })) }] });
  const refs = [1, 2, 3, 4].filter((i) => i <= search.results.length);
  if (refs.length) body.push({ type: 'citations', refs });

  const proposed = onTopic && k ? k.title : personTitle || query;
  const who = req.person?.name || personTitle || (patternId === 'profile' ? subject : '');
  on.head({ title: personCardTitle(query, proposed, who || undefined), subtitle: patternById(patternId).label });
  const emitNode = bindVerdict(req, on.node);
  body.forEach((node, i) => emitNode(node, i));
  return { engine: 'extractive', removed: 0 };
}
