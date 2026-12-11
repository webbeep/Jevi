import { type FormEvent, type RefObject, memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getAuthQuery, skipInitialQuery } from './auth/boot';
import { registerSnapshot } from './auth/bridge';
import { AuthHeader, AuthRoot } from './auth/chrome';
import { getAuth, useAuth } from './auth/store';
import { lsGet, lsSet } from './auth/storage';
import { OnboardingCard } from './OnboardingCard';
import { ONBOARD_DEVICE_KEY, ONBOARD_USERS_KEY, completeOnboarding, readOnboardedUsers, shouldShowOnboarding } from './onboarding';
import { THEME_KEY, parseThemeChoice, resolvedDark, type ThemeChoice } from './theme';
import { SaveButton } from './auth/SaveButton';
import { UsageLine } from './auth/UsageLine';
import { bootAuthOnce, claimBoot } from './auth/resume';
import { flushPendingSave } from './auth/saves';
import { clearSyncedHistory, noteDeviceAsk } from './auth/sync';
import { ArrowUp, CornerDownRight, CornerLeftUp, History, Plus, RotateCw, Search, WifiOff, X } from 'lucide-react';
import type { AnswerCard, CardNode } from '../shared/card';
import { packHistorySources, type HistorySource } from '../shared/historyCard';
import { topicOf, usefulFollowups, type AskRef } from '../shared/askAbout';
import { blankChip } from '../shared/blankChip';
import { visibleSpelling } from '../shared/followupLabel';
import { boundAsk } from '../shared/queryBound';
import type { SearchResponse } from '../shared/types';
import { api } from './api';
import { AnswerCardView } from './card/AnswerCardView';
import { ResearchTrail } from './card/ResearchTrail';
import { hasGap } from '../shared/gap';
import { CardContext, type CardContextValue } from './card/context';
import { Icon } from './card/Icon';
import { WhichOne } from './card/WhichOne';
import { LogoMark, Wordmark } from './Logo';
import { buildLibrary } from './library';
import { FaviconStack, SourcesRail, SourcesSheet } from './Sources';
import { liveBody, liveNode, liveSlots } from '../shared/liveBody';
import { type SessionActions, type Turn, scrollToTurn, useSession } from './useSession';
import { readChoices } from '../shared/choices';
import { RetentionView } from './Retention';
import { loadSnapshot, normalizeAnswerQuery, purgeDegradedSnapshots, saveSnapshot } from '../shared/answerKey';
import { answerSlug } from '../shared/publicPage';
import { cacheTtlS } from '../shared/cacheTtl';
import { turnDegraded, turnsDegraded } from '../shared/degraded';
import { MANUAL_RETRY_AFTER, OFFLINE_MESSAGE, clearPending, loadPending, savePending } from '../shared/offline';
import { clearHistory, readHistory, recordAsk, rememberFollowups, touchHistory } from '../shared/personal';
import { placeholderExamples } from '../shared/starters';
import { HomeShelf } from './HomeShelf';
import type { OpenedSave } from './auth/SavedPanel';
import { clearTypeaheadClientCache, useTypeahead } from './useTypeahead';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

const LOADING: CardNode[] = [{ type: 'slot', hint: 'answer', shape: 'hero' }, { type: 'slot', hint: 'details', shape: 'block' }];
/** A streamed component's identity on screen: its slot on the card, not its position or type. */
const slotKey = (slot: number) => `s${slot}`;

/** What to do with highlighted text. */
const QUOTE_MODES = [
  { id: 'explain', label: 'Explain', icon: 'lightbulb' },
  { id: 'expand', label: 'Expand', icon: 'list-plus' },
  { id: 'search', label: 'Search', icon: 'search' },
  { id: 'save', label: 'Save', icon: 'pin' },
] as const;
type QuoteMode = (typeof QUOTE_MODES)[number]['id'];

interface Quote {
  text: string;
  turnId: number;
}


const TAGLINE = 'Ask anything. Get one page that answers it, with its sources.';

/** One automatic regenerate per normalized query for this page load. */
const regenerated = new Set<string>();

function regenOnce(q: string): boolean {
  const key = normalizeAnswerQuery(q);
  if (regenerated.has(key)) return false;
  regenerated.add(key);
  return true;
}

function readAnswerCache(query: string): Turn[] | undefined {
  const maxAge = cacheTtlS(query);
  try {
    const hit = loadSnapshot<Turn[]>(sessionStorage, query, Date.now(), maxAge);
    if (hit) return hit;
  } catch {
    /* private mode */
  }
  try {
    return loadSnapshot<Turn[]>(localStorage, query, Date.now(), maxAge);
  } catch {
    return undefined;
  }
}

function writeAnswerCache(query: string, turns: Turn[]) {
  const saved = turns.map((t) => (t.fromCache ? { ...t, fromCache: undefined } : t));
  try {
    saveSnapshot(sessionStorage, query, saved);
  } catch {
    /* private mode */
  }
  try {
    saveSnapshot(localStorage, query, saved);
  } catch {
    /* quota or private mode */
  }
}

const SHARE_PATH = /^\/a\/([a-z0-9-]{4,80})\/?$/;

function shareSlugFrom(path: string): string | undefined {
  return path.match(SHARE_PATH)?.[1]?.toLowerCase();
}

interface SharePayload {
  query: string;
  card: AnswerCard;
  results?: HistorySource[];
  followups?: string[];
}

/** The published card. This request is not an ask. */
async function loadShare(slug: string): Promise<SharePayload | undefined> {
  const res = await fetch(`/api/share/${slug}`, { credentials: 'same-origin', headers: { accept: 'application/json' } });
  if (!res.ok) return undefined;
  const data = (await res.json()) as SharePayload;
  if (!data || typeof data.query !== 'string' || !data.card || typeof data.card.title !== 'string' || !Array.isArray(data.card.body) || data.card.body.length === 0) return undefined;
  return data;
}

async function loadShareSoon(slug: string): Promise<SharePayload | undefined> {
  const first = await loadShare(slug);
  if (first) return first;
  await new Promise((resolve) => setTimeout(resolve, 400));
  return loadShare(slug);
}

/** A history card plus the sources its video and citations point at. */
function turnFromHistory(query: string, card: AnswerCard, sources: HistorySource[] | undefined, followups?: string[]): Turn {
  const results = (sources ?? []).map((r) => ({
    title: r.title,
    url: r.url,
    snippet: r.snippet || '',
    domain: r.domain || '',
    engines: ['web'],
    ...(r.image ? { image: r.image } : {}),
    ...(r.date ? { date: r.date } : {}),
  }));
  return {
    id: 1,
    kind: 'search',
    question: query,
    searchId: 1,
    ...(results.length ? { search: { query, freshness: 'any' as const, results, images: [], discussions: [], engines: [] } } : {}),
    result: { card, followups: followups ?? [], engine: 'composed', pagesRead: 0, removed: 0, ms: 0 },
    variants: {},
    version: 1,
    filling: false,
    simple: false,
    pins: [],
  };
}

function systemDark() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
}

function useTheme() {
  const [choice, setChoice] = useState<ThemeChoice>(() => {
    const next = parseThemeChoice(localStorage.getItem(THEME_KEY));
    document.documentElement.classList.toggle('dark', resolvedDark(next, systemDark()));
    return next;
  });
  const [system, setSystem] = useState(systemDark);
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystem(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const dark = resolvedDark(choice, system);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);
  const choose = (next: ThemeChoice) => {
    setChoice(next);
    if (next === 'system') localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, next);
  };
  return { choice, choose };
}

/** The sources sheet gets a history entry so the back button closes it instead of leaving the chat. */
const overlayOpen = () => (history.state as { overlay?: boolean } | null)?.overlay === true;
const pushOverlay = () => {
  if (!overlayOpen()) history.pushState({ overlay: true }, '');
};
const popOverlay = () => {
  if (overlayOpen()) history.back();
};

export default function App() {
  const initial = useMemo(() => new URLSearchParams(location.search), []);
  const { choice, choose } = useTheme();
  const { turns, actions: session } = useSession();
  // t447 + T455: item taps send right away; a tap while any answer in the thread is still streaming is queued and fires when it finishes.
  const threadBusy = turns.some((t) => t.filling);
  const [queued, setQueued] = useState<{ q: string; ref?: AskRef; from: number; item?: string } | null>(null);
  const [histRev, setHistRev] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const [phExamples] = useState(() => placeholderExamples());
  const [phIndex, setPhIndex] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setPhIndex((i) => (i + 1) % phExamples.length), 4000);
    return () => window.clearInterval(id);
  }, [phExamples.length]);
  const [input, setInput] = useState(initial.get('q') ?? '');
  const [chat, setChat] = useState(0);
  const mainRef = useRef<HTMLDivElement>(null);
  const [sharePending, setSharePending] = useState(() => Boolean(shareSlugFrom(location.pathname)));
  const home = turns.length === 0 && !sharePending;
  const startSearchRef = useRef<(q: string) => void>(() => undefined);
  const openHistoryRef = useRef<(q: string) => void>(() => undefined);
  const openGen = useRef(0);
  // A history row reopens that answer. Anything else searches.
  const fillFromTypeahead = useCallback((text: string, source?: 'history' | 'web' | 'fallback') => {
    setInput(text);
    inputRef.current?.blur();
    if (source === 'history') openHistoryRef.current(text);
    else startSearchRef.current(text);
  }, []);
  const typeahead = useTypeahead(home ? input : '', fillFromTypeahead, histRev);
  const historyItems = useMemo(() => {
    try {
      return readHistory(localStorage);
    } catch {
      return [];
    }
  }, [histRev]);
  // History already on this device at load means it is not new. Asking during this visit must not hide the steps.
  const [usedBefore] = useState(historyItems.length > 0);
  const auth = useAuth();
  const [onboardRev, setOnboardRev] = useState(0);
  const showOnboarding = useMemo(() => shouldShowOnboarding({
    deviceDone: lsGet(ONBOARD_DEVICE_KEY) === '1',
    userIds: readOnboardedUsers(lsGet(ONBOARD_USERS_KEY)),
    hasUsedApp: usedBefore,
    isNewUser: getAuthQuery().isNew,
    userId: auth.user?.id || null,
  }), [usedBefore, auth.user?.id, onboardRev]);
  const finishOnboarding = () => {
    const store = {
      getItem: (key: string) => lsGet(key),
      setItem: (key: string, value: string) => lsSet(key, value),
    };
    completeOnboarding(store, auth.user?.id || null);
    setOnboardRev((n) => n + 1);
    requestAnimationFrame(() => inputRef.current?.focus());
  };
  const root = turns[0];
  const last = [...turns].reverse().find((t) => t.result);
  const blank = last?.result?.engine === 'composed' ? blankChip(last.result.card) : undefined;
  const related = (last?.result ? usefulFollowups(last.result.followups, last.result.card.title, last.question) : [])
    .filter((item) => !blank || item.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() !== blank.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim());
  const busy = turns.some((t) => t.filling);
  const title = root?.result?.card.title ?? root?.question ?? '';
  const library = useMemo(() => buildLibrary(turns), [turns]);
  const [sheet, setSheet] = useState<{ open: boolean; scope?: number }>({ open: false });
  const scopeTurn = turns.find((t) => t.id === sheet.scope);
  const overlay = useRef(false);
  overlay.current = sheet.open;
  const shown = useRef(initial.get('q') ?? '');

  const openSources = useCallback((scope?: number) => {
    pushOverlay();
    setSheet({ open: true, scope });
  }, []);
  const closeOverlays = () => {
    setSheet((s) => ({ ...s, open: false }));
  };
  /** Clears what belongs to the old conversation: the open sources sheet and the composer's quote. */
  const resetUi = () => {
    closeOverlays();
    setChat((n) => n + 1);
  };

  const startSearch = (q: string, refresh = false) => {
    const query = q.trim();
    if (!query) return;
    openGen.current += 1;
    setSharePending(false);
    shown.current = query;
    savePending(localStorage, query);
    recordAsk(localStorage, query);
    noteDeviceAsk();
    setHistRev((n) => n + 1);
    typeahead.close();
    history.pushState(null, '', `/a/${answerSlug(query)}?${new URLSearchParams({ q: query })}`);
    session.search(query, { reset: true, refresh });
  };
  startSearchRef.current = startSearch;

  const touchServer = (query: string) =>
    fetch('/api/history/touch', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query }),
    });

  /** Reopen a past question. The list moves it to the front, and the card comes back with its video. */
  const openHistory = (q: string) => {
    const query = q.trim();
    if (!query) return;
    const gen = ++openGen.current;
    touchHistory(localStorage, query);
    noteDeviceAsk();
    setHistRev((n) => n + 1);
    typeahead.close();
    shown.current = query;
    history.pushState(null, '', `?${new URLSearchParams({ q: query })}`);
    const cached = readAnswerCache(query);
    if (cached?.length) {
      session.restore(cached);
      void touchServer(query).catch(() => undefined);
      return;
    }
    const authNow = getAuth();
    if (!authNow.enabled || !authNow.signedIn) {
      session.search(query, { reset: true });
      return;
    }
    void touchServer(query)
      .then(async (res) => (res.ok ? ((await res.json()) as { card?: AnswerCard | null; results?: HistorySource[] }) : null))
      .then((data) => {
        if (gen !== openGen.current) return;
        if (data?.card && Array.isArray(data.card.body)) session.restore([turnFromHistory(query, data.card, data.results)]);
        else session.search(query, { reset: true });
      })
      .catch(() => {
        if (gen !== openGen.current) return;
        session.search(query, { reset: true });
      });
  };
  openHistoryRef.current = openHistory;

  const openSaved = (saved: OpenedSave) => {
    openGen.current += 1;
    if (saved.fromHistory) {
      touchHistory(localStorage, saved.query);
      noteDeviceAsk();
      setHistRev((n) => n + 1);
    }
    const cached = saved.fromHistory ? readAnswerCache(saved.query) : undefined;
    if (cached?.length) session.restore(cached);
    else session.restore([turnFromHistory(saved.query, saved.card, saved.results)]);
    shown.current = saved.query;
    history.pushState(null, '', `?${new URLSearchParams({ q: saved.query })}`);
    window.scrollTo({ top: 0 });
  };

  const newChat = () => {
    openGen.current += 1;
    setSharePending(false);
    session.clear();
    resetUi();
    setInput('');
    shown.current = '';
    clearPending(localStorage);
    history.pushState(null, '', '/');
  };

  useEffect(() => {
    for (const t of turns) {
      const ups = t.result?.followups;
      if (ups?.length) rememberFollowups(localStorage, t.question, ups);
    }
  }, [turns]);

  // T446: report each finished card once so the account's ask history can reopen it.
  const streamed = useRef(new Set<number>());
  const reported = useRef(new Set<string>());
  useEffect(() => {
    const auth = getAuth();
    if (!auth.enabled || !auth.signedIn) return;
    for (const t of turns) {
      if (t.filling) {
        streamed.current.add(t.id);
        continue;
      }
      const card = t.result?.card;
      if (!card || !card.body.length || !streamed.current.has(t.id) || (t.result as { degraded?: boolean } | undefined)?.degraded) continue;
      const key = `${t.id}:${t.version}:${t.question}`;
      if (reported.current.has(key)) continue;
      reported.current.add(key);
      streamed.current.delete(t.id);
      const owner = turns.find((x) => x.id === t.searchId);
      void fetch('/api/history/card', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query: t.question, card, results: packHistorySources(owner?.search?.results) }),
      }).catch(() => undefined);
    }
  }, [turns]);

  const turnsRef = useRef(turns);
  turnsRef.current = turns;
  useEffect(() => {
    registerSnapshot(() => (turnsRef.current.length ? turnsRef.current : null));
    return () => registerSnapshot(null);
  }, []);
  useEffect(() => {
    const onHistory = () => setHistRev((n) => n + 1);
    window.addEventListener('zo-history', onHistory);
    return () => window.removeEventListener('zo-history', onHistory);
  }, []);

  useEffect(() => {
    if (initial.get('from') === 'vs') {
      try {
        sessionStorage.setItem('zo_from_vs', '1');
      } catch {
        /* private mode */
      }
    }
    try {
      purgeDegradedSnapshots(localStorage);
    } catch {
      /* private mode */
    }
    try {
      purgeDegradedSnapshots(sessionStorage);
    } catch {
      /* private mode */
    }
    const openShare = (slug: string, q: string) => {
      const gen = ++openGen.current;
      const cached = q ? readAnswerCache(q) : undefined;
      if (cached?.length) {
        shown.current = cached[0]?.question || q;
        session.restore(cached);
        setSharePending(false);
        return;
      }
      setSharePending(true);
      void loadShareSoon(slug)
        .then((share) => {
          if (gen !== openGen.current) return;
          setSharePending(false);
          if (!share) return;
          shown.current = share.query;
          session.restore([turnFromHistory(share.query, share.card, share.results, share.followups)]);
        })
        .catch(() => {
          if (gen !== openGen.current) return;
          setSharePending(false);
        });
    };
    const openQuery = (q: string) => {
      const slug = shareSlugFrom(location.pathname);
      if (slug) {
        openShare(slug, q);
        return;
      }
      // Degraded snapshots are removed by loadSnapshot, so a miss here is a normal search (one regenerate).
      const cached = readAnswerCache(q);
      if (cached) session.restore(cached);
      else session.search(q, { reset: true });
    };
    const slug = shareSlugFrom(location.pathname);
    if (slug) openShare(slug, initial.get('q') ?? '');
    else if (!skipInitialQuery()) {
      const q = initial.get('q');
      if (q) openQuery(q);
      else {
        const pending = loadPending(localStorage);
        if (pending) {
          shown.current = pending;
          history.pushState(null, '', `?${new URLSearchParams({ q: pending })}`);
          openQuery(pending);
        }
      }
    }
    let live = true;
    void bootAuthOnce().then((plan) => {
      if (!live || !claimBoot() || !plan) return;
      if (plan.pendingRun?.kind === 'search') {
        shown.current = plan.pendingRun.q;
        session.search(plan.pendingRun.q, { reset: true });
      } else if (isTurnList(plan.snapshot)) {
        const q = plan.snapshot[0].question;
        if (turnsDegraded(plan.snapshot) && navigator.onLine !== false && regenOnce(q)) {
          shown.current = q;
          session.search(q, { reset: true });
        } else {
          session.restore(plan.snapshot);
          shown.current = q;
        }
      }
      if (plan.pendingRestore) {
        setInput(plan.pendingRestore.q);
        window.dispatchEvent(new CustomEvent('zo-draft', { detail: plan.pendingRestore.q }));
      }
      if (plan.pendingRun?.kind === 'followup') void session.followup(plan.pendingRun.q, plan.pendingRun.fromId, plan.pendingRun.intent);
      if (plan.flushSave) void flushPendingSave();
    });
    const onPop = () => {
      if (overlay.current) return closeOverlays();
      const next = new URLSearchParams(location.search).get('q') ?? '';
      // Closing an overlay steps back onto the entry for the chat that's already showing.
      if (next === shown.current) return;
      shown.current = next;
      resetUi();
      const backSlug = shareSlugFrom(location.pathname);
      if (backSlug) openShare(backSlug, next);
      else if (next) openQuery(next);
      else {
        setSharePending(false);
        session.clear();
      }
    };
    window.addEventListener('popstate', onPop);
    return () => {
      live = false;
      window.removeEventListener('popstate', onPop);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const first = turns[0];
    if (first?.kind === 'search' && first.result) clearPending(localStorage);
    if (busy) return;
    if (!first || first.kind !== 'search' || !first.result) return;
    if (turns.some((t) => t.error || t.offline)) return;
    const query = shown.current;
    if (!query) return;
    if (normalizeAnswerQuery(first.question) !== normalizeAnswerQuery(query)) return;
    writeAnswerCache(query, turns);
  }, [turns, busy]);

  // T455: something else added or removed a turn (typed/related follow-up, choice pick, new chat), so the queued tap is no longer what they want next.
  // Runs before the fire effect below, so a new chat (fewer turns, thread free) cancels instead of sending.
  const turnCount = useRef(turns.length);
  useEffect(() => {
    if (queued && turnCount.current !== turns.length) setQueued(null);
    turnCount.current = turns.length;
  }, [turns.length, queued]);

  // T455: the queued item tap fires once the thread is free; a turn that ends in an error drops it.
  const firedRef = useRef<{ q: string; ref?: AskRef; from: number; item?: string } | null>(null);
  useEffect(() => {
    if (!queued) return;
    const last = turns[turns.length - 1];
    if (last && last.error && !last.filling) { setQueued(null); return; }
    if (threadBusy) return;
    setQueued(null);
    if (firedRef.current === queued) return;
    firedRef.current = queued;
    void session.followup(queued.q, queued.from, 'ask', queued.ref);
  }, [queued, threadBusy, turns, session]);

  // T455: typing a follow-up cancels the queued tap.
  useEffect(() => {
    const onCancel = () => setQueued(null);
    window.addEventListener('zo-queue-cancel', onCancel);
    return () => window.removeEventListener('zo-queue-cancel', onCancel);
  }, []);

  const onSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    typeahead.close();
    startSearch(input);
  };

  const wipeHistory = () => {
    clearHistory(localStorage);
    clearTypeaheadClientCache();
    void clearSyncedHistory();
    void fetch('/api/history', { method: 'DELETE', credentials: 'same-origin' }).catch(() => undefined);
    setHistRev((n) => n + 1);
    typeahead.close();
  };

  if (initial.get('retention') === '1') {
    return (
      <div className="relative min-h-dvh">
        <header className="flex h-14 items-center justify-end gap-1 px-3 sm:px-5">
          <AuthHeader theme={choice} onTheme={choose} />
        </header>
        <RetentionView />
      </div>
    );
  }

  return (
    <>
      <div className="relative min-h-dvh">
        <div className="zo-wash" data-on={busy} aria-hidden />

        {home ? (
          <>
            <header inert={showOnboarding || undefined} className="flex h-14 items-center justify-end gap-1 px-3 sm:px-5">
              <AuthHeader theme={choice} onTheme={choose} />
            </header>
            <main inert={showOnboarding || undefined} className="relative mx-auto flex w-full max-w-[640px] flex-col px-4 pb-8 pt-[6dvh] sm:pt-[12dvh]">
              <h1 className="flex justify-center">
                <Wordmark className="text-[40px] sm:text-[48px]" />
                <span className="sr-only">ZO</span>
              </h1>
              <p className="mx-auto mt-3 max-w-[22rem] text-center text-[14px] leading-snug text-muted-foreground sm:mt-4 sm:max-w-none sm:text-[15px]">
                {TAGLINE}
              </p>
              <div className="mt-6 sm:mt-8">
              <UsageLine />
              <form onSubmit={onSearchSubmit} className={cn('group relative', typeahead.open && 'z-20')}>
                <Search className="pointer-events-none absolute left-5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground" />
                <Input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={typeahead.onKeyDown}
                  onFocus={typeahead.onFocus}
                  onBlur={typeahead.onBlur}
                  placeholder={phExamples[phIndex]}
                  aria-label="Ask anything"
                  aria-autocomplete="list"
                  aria-expanded={typeahead.open}
                  aria-controls={typeahead.listId}
                  aria-activedescendant={typeahead.activeId}
                  role="combobox"
                  enterKeyHint="send"
                  autoComplete="off"
                  autoFocus={!showOnboarding}
                  className="h-14 rounded-2xl border-input bg-card pl-12 pr-14 text-base shadow-card transition-shadow focus-visible:shadow-float focus-visible:ring-0 md:text-base"
                />
                <Button type="submit" size="icon" className="absolute right-2 top-1/2 size-10 -translate-y-1/2 rounded-xl" disabled={!input.trim()} aria-label="Send">
                  <ArrowUp className="size-4" />
                </Button>
                {typeahead.open && (
                  <ul id={typeahead.listId} role="listbox" className="absolute left-0 right-0 top-full z-20 mt-2 max-w-full overflow-hidden rounded-2xl border bg-card shadow-float">
                    {typeahead.rows.map((row, i) => (
                      <li key={`${row.source}-${row.text}`} id={`${typeahead.listId}-opt-${i}`} role="option" aria-selected={i === typeahead.active}>
                        <button
                          type="button"
                          tabIndex={-1}
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => typeahead.pick(row.text, row.source)}
                          className={cn(
                            'flex min-h-11 w-full min-w-0 items-center gap-3 px-4 text-left text-[14px] leading-snug text-foreground/80 hover:bg-foreground/[0.04] hover:text-foreground',
                            i === typeahead.active && 'bg-foreground/[0.04] text-foreground',
                          )}
                        >
                          {row.source === 'history' ? <History className="size-4 shrink-0 text-muted-foreground" /> : <Search className="size-4 shrink-0 text-muted-foreground" />}
                          <span className="min-w-0 flex-1 break-words">{row.text}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </form>
              </div>
              <HomeShelf signedIn={auth.enabled && auth.signedIn} onSearch={startSearch} onOpenSaved={openSaved} />
              <footer className="mt-10 text-center text-[13px] leading-snug text-muted-foreground">
                <a href="/about">About</a>
                {' · '}
                <a href="/free-ai-search/">Free AI search</a>
                {' · '}
                <a href="/google-ai-mode-alternative/">Google AI Mode alternative</a>
                {' · '}
                <a href="/returns">Returns</a>
                {' · '}
                <a href="/how">How to</a>
                {' · '}
                <a href="/privacy">Privacy</a>
                {' · '}
                <a href="/terms">Terms</a>
              </footer>
            </main>
            {showOnboarding && <OnboardingCard onDone={finishOnboarding} />}
          </>
        ) : (
          <>
            <header className="sticky top-0 z-30 border-b bg-background/75 backdrop-blur-xl backdrop-saturate-150">
              {/* Same above the header: behind the status bar, the page does not show through. */}
              <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-full h-[50vh] bg-background" />
              <div className={cn(SHELL, 'flex min-h-14 items-center gap-2 py-2 sm:gap-3')}>
                <button onClick={newChat} className="shrink-0 rounded-full" aria-label="Home">
                  <LogoMark className="size-7" />
                </button>
                <h1 className="line-clamp-2 min-w-0 flex-1 text-pretty text-[15px] font-medium leading-snug tracking-[-0.01em] [overflow-wrap:anywhere]">{title}</h1>
                {library.length > 0 && (
                  <Button variant="ghost" size="sm" className="h-8 shrink-0 gap-2 rounded-lg px-2 text-muted-foreground hover:text-foreground lg:hidden" onClick={() => openSources()} aria-label="Sources">
                    <FaviconStack domains={library.slice(0, 3).map((e) => e.result.domain)} />
                    <span className="zo-meta">{library.length}</span>
                  </Button>
                )}
                <AuthHeader theme={choice} onTheme={choose} />
              </div>
            </header>

            <div className={cn(SHELL, GRID, 'relative pb-[50vh] pt-5 sm:pt-8')}>
              <main ref={mainRef} className="min-w-0 space-y-8 sm:space-y-10">
                {sharePending && turns.length === 0 && (
                  <AnswerCardView
                    card={{ title: '', body: LOADING }}
                    version="share"
                    filling
                    streaming={false}
                    alternatives={[]}
                    onPattern={() => undefined}
                    simple={false}
                    onSimple={() => undefined}
                    onRegenerate={() => undefined}
                    onRetry={() => undefined}
                    provisional
                  />
                )}
                {turns.map((t, i) => <TurnView key={t.id} turn={t} first={i === 0} search={session.searchOf(t)?.search} actions={session} onSources={openSources} threadBusy={threadBusy} pendingItem={queued?.item} onQueue={setQueued} onResend={(text) => startSearch(text, true)} />)}

                {(blank || related.length > 0) && !busy && (
                  <section className="-mt-2 px-4 animate-in fade-in sm:-mt-4 sm:px-6">
                    {related.length > 0 && <h3 className="zo-label mb-0.5">Related</h3>}
                    <ul className="divide-y">
                      {blank && last && (
                        <li>
                          <button type="button" onClick={() => session.followup(blank, last.id, 'ask')} className="group flex w-full items-center gap-3 py-3 text-left text-[14px] leading-snug text-foreground/80 transition-colors hover:text-foreground">
                            <CornerDownRight className="size-4 shrink-0 text-muted-foreground" />
                            <span className="flex-1">{blank}</span>
                            <Plus className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                          </button>
                        </li>
                      )}
                      {related.map((f) => (
                        <li key={f}>
                          <button onClick={() => last && session.followup(f, last.id, 'ask')} className="group flex w-full items-center gap-3 py-3 text-left text-[14px] leading-snug text-foreground/80 transition-colors hover:text-foreground">
                            <CornerDownRight className="size-4 shrink-0 text-muted-foreground" />
                            <span className="flex-1">{f}</span>
                            <Plus className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </main>

              <aside className="hidden lg:block">
                {library.length > 0 && (
                  <div className="sticky top-[calc(5.5rem-10px)] -mt-2.5 pt-2.5 max-h-[calc(100dvh-7rem+10px)] overflow-y-auto no-scrollbar">
                    <SourcesRail entries={library} onAll={() => openSources()} />
                  </div>
                )}
              </aside>
            </div>

            <SourcesSheet
              open={sheet.open}
              onOpenChange={(open) => {
                if (open) return;
                setSheet((s) => ({ ...s, open: false }));
                popOverlay();
              }}
              entries={library}
              scope={scopeTurn?.result ? { id: scopeTurn.id, title: scopeTurn.result.card.title } : undefined}
              onClearScope={() => setSheet({ open: true })}
            />
          </>
        )}

        {!home && <Composer key={chat} actions={session} topic={root?.question ?? ''} mainRef={mainRef} />}
        <AuthRoot
          onDraft={(q) => {
            setInput(q);
            window.dispatchEvent(new CustomEvent('zo-draft', { detail: q }));
          }}
          onClearHistory={wipeHistory}
          onReopenHistory={openHistory}
          onOpenSaved={openSaved}
        />
      </div>
    </>
  );
}

/** The subject of a card body: the first profile's name, looking inside layout nodes. */
function profileName(body: CardNode[]): string | undefined {
  for (const node of body) {
    if (node.type === 'profile') return node.name;
    if (node.type === 'tabs') {
      for (const tab of node.tabs) {
        const found = profileName(tab.children);
        if (found) return found;
      }
    } else if ('children' in node) {
      const found = profileName(node.children);
      if (found) return found;
    }
  }
  return undefined;
}

/** The card box a follow-up came from, above the question it asked. */
function RefChip({ askRef: ref }: { askRef: AskRef }) {
  const label = ref.label ?? '';
  const value = ref.value ?? '';
  const text = `${label}${label && value ? ' · ' : ''}${value}`;
  const inner = (
    <>
      <span aria-hidden className="h-3 w-0.5 shrink-0 rounded-full bg-foreground/25" />
      <span className="truncate" title={text}>{text}</span>
    </>
  );
  const chip = 'inline-flex max-w-[85%] min-w-0 items-center gap-1.5 rounded-md border bg-card px-2 py-0.5 text-xs leading-5 text-muted-foreground';
  return ref.sourceUrl && /^https:\/\//i.test(ref.sourceUrl)
    ? <a href={ref.sourceUrl} target="_blank" rel="noopener noreferrer" data-ref-chip="" className={cn(chip, 'transition-colors hover:text-foreground')}>{inner}</a>
    : <span data-ref-chip="" className={chip}>{inner}</span>;
}

function isTurnList(data: unknown): data is Turn[] {
  return Array.isArray(data) && data.length > 0 && data.every((item) => {
    if (!item || typeof item !== 'object') return false;
    const row = item as Turn;
    return typeof row.id === 'number' && typeof row.question === 'string' && typeof row.kind === 'string' && Array.isArray(row.pins);
  });
}

/** Shared page frame so header, feed, rail and composer line up on the same edges. */
const SHELL = 'mx-auto w-full max-w-[1120px] px-3 sm:px-6';
/** Single column; from lg a fixed-width sources rail sits beside a 720px reading column. */
const GRID = 'mx-auto max-w-[720px] lg:grid lg:max-w-[1120px] lg:grid-cols-[minmax(0,720px)_300px] lg:justify-center lg:gap-12';

/** The follow-up box. Its own component so typing doesn't re-render the conversation; remounted per chat. */
function Composer({ actions, topic, mainRef }: { actions: SessionActions; topic: string; mainRef: RefObject<HTMLDivElement | null> }) {
  const [message, setMessage] = useState('');
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteMode, setQuoteMode] = useState<QuoteMode>('explain');
  const inputRef = useRef<HTMLInputElement>(null);

  // Highlighting text inside a card turns it into a quote for the composer; it stays until sent or dismissed.
  useEffect(() => {
    const onDraft = (event: Event) => {
      const text = (event as CustomEvent<string>).detail;
      if (typeof text === 'string') setMessage(text);
    };
    window.addEventListener('zo-draft', onDraft);
    return () => window.removeEventListener('zo-draft', onDraft);
  }, []);

  // Drafts text here and focuses the box (zo-prefill). Card item taps send right away instead (t447).
  useEffect(() => {
    const onPrefill = (event: Event) => {
      const text = (event as CustomEvent<string>).detail;
      if (typeof text !== 'string') return;
      setQuote(null);
      setMessage(text);
      const input = inputRef.current;
      if (!input) return;
      // Focus inside the tap so phones open the keyboard; the box is fixed to the bottom, so it is already in view.
      input.focus({ preventScroll: true });
      requestAnimationFrame(() => input.setSelectionRange(text.length, text.length));
    };
    window.addEventListener('zo-prefill', onPrefill);
    return () => window.removeEventListener('zo-prefill', onPrefill);
  }, []);

  useEffect(() => {
    const onSelect = () => {
      const sel = window.getSelection();
      const text = sel?.toString().trim() ?? '';
      const node = sel?.anchorNode;
      const el = node instanceof Element ? node : node?.parentElement;
      const turnEl = el?.closest<HTMLElement>('[data-turn]');
      if (text.length < 3 || !turnEl || !mainRef.current?.contains(turnEl)) return;
      const next = { text: boundAsk(text), turnId: Number(turnEl.dataset.turn) };
      setQuote((q) => (q?.text === next.text && q.turnId === next.turnId ? q : next));
    };
    document.addEventListener('selectionchange', onSelect);
    return () => document.removeEventListener('selectionchange', onSelect);
  }, [mainRef]);

  const save = async ({ text, turnId }: Quote) => {
    const pinText = () => actions.pin(turnId, { type: 'list', style: 'icon', items: [{ text, icon: 'pin' }] });
    try {
      const out = await api.slot(topic, text);
      switch (out.slot) {
        case 'stat': return out.stat ? actions.pin(turnId, { type: 'stat', label: out.stat.label, value: out.stat.value, icon: 'hash' }) : pinText();
        case 'timeline': return out.timeline ? actions.pin(turnId, { type: 'timeline', items: [{ when: out.timeline.when, title: out.timeline.text }] }) : pinText();
        case 'key_point':
        case 'search':
        case 'explain':
          return pinText();
        default: {
          const unreachable: never = out.slot;
          return unreachable;
        }
      }
    } catch {
      pinText();
    }
  };

  const send = (e: FormEvent) => {
    e.preventDefault();
    const note = message.trim();
    if (quote) {
      const q = quote;
      switch (quoteMode) {
        case 'explain':
          void actions.followup(`Explain "${q.text}"${note ? ` — ${note}` : ''}`, q.turnId);
          break;
        case 'expand':
          void actions.followup(`Go deeper on "${q.text}"${note ? ` — ${note}` : ''}`, q.turnId);
          break;
        case 'search':
          void actions.followup(note ? `${q.text} — ${note}` : q.text, q.turnId, 'search');
          break;
        case 'save':
          void save(q);
          break;
        default: {
          const unreachable: never = quoteMode;
          return unreachable;
        }
      }
      window.getSelection()?.removeAllRanges();
      setQuote(null);
    } else if (note) {
      void actions.followup(note);
    } else return;
    setMessage('');
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-background via-background/85 to-transparent pb-[calc(env(safe-area-inset-bottom)+12px)] pt-10">
      {/* iOS Safari's floating toolbar sits below the fixed bottom edge; the page must not scroll by under it. */}
      <div aria-hidden className="absolute inset-x-0 top-full h-[50vh] bg-background" />
      <div className={cn(SHELL, GRID)}>
        <UsageLine />
        <form onSubmit={send} className="pointer-events-auto overflow-hidden rounded-2xl border border-input bg-popover shadow-float">
          {quote && (
            <div className="space-y-2 border-b px-3 pb-2.5 pt-3 animate-in fade-in slide-in-from-bottom-1">
              <div className="flex items-start gap-2">
                <CornerDownRight className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                <p className="line-clamp-2 flex-1 text-xs leading-relaxed text-muted-foreground">{quote.text}</p>
                <button type="button" onClick={() => { setQuote(null); window.getSelection()?.removeAllRanges(); }} className="text-muted-foreground hover:text-foreground" aria-label="Dismiss quote">
                  <X className="size-3.5" />
                </button>
              </div>
              <ToggleGroup type="single" size="sm" value={quoteMode} onValueChange={(v) => v && setQuoteMode(v as QuoteMode)} className="no-scrollbar w-full justify-start overflow-x-auto overscroll-x-contain">
                {QUOTE_MODES.map((m) => (
                  <ToggleGroupItem key={m.id} value={m.id} className="h-7 shrink-0 rounded-lg px-2.5 text-xs data-[state=on]:bg-foreground/[0.08] data-[state=on]:text-foreground">
                    <Icon name={m.icon} className="size-3.5" />
                    {m.label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
          )}
          <div className="flex items-center gap-2 p-2 pl-4">
            <input
              ref={inputRef}
              value={message}
              onChange={(e) => { const next = e.target.value; if (next) window.dispatchEvent(new Event('zo-queue-cancel')); setMessage(next); }}
              placeholder={quote ? (quoteMode === 'save' ? 'Press send to pin it' : 'Add a note (optional)') : 'Ask a follow-up'}
              aria-label="Ask a follow-up"
              enterKeyHint="send"
              className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm"
            />
            <Button type="submit" size="icon" className="size-9 shrink-0 rounded-xl" disabled={!quote && !message.trim()} aria-label="Send">
              <ArrowUp className="size-4" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function OfflineNotice({ filling, partial, reconnects, onRetry }: { filling: boolean; partial: boolean; reconnects?: number; onRetry: () => void }) {
  return (
    <div data-testid="offline-notice" role="status" aria-live="polite" className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed px-4 py-3 text-sm text-muted-foreground">
      <WifiOff className="size-4 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 leading-snug">
        {filling ? 'Reconnecting…' : OFFLINE_MESSAGE}{' '}
        <span>{partial ? "We'll pick up where it stopped when you're back online." : "We'll send it when you're back online."}</span>
      </p>
      {(reconnects ?? 0) >= MANUAL_RETRY_AFTER && (
        <button
          type="button"
          data-testid="retry"
          onClick={onRetry}
          disabled={filling}
          aria-busy={filling || undefined}
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-md px-4 text-foreground transition-colors hover:bg-foreground/5 disabled:opacity-50"
        >
          <RotateCw className="size-4" />
          Retry
        </button>
      )}
    </div>
  );
}

/** t447 double-submit guard: a second item tap within this window is ignored even before `filling` flips. */
let lastItemTap = 0;

const MESSAGE = 'max-w-[85%] rounded-2xl rounded-br-md bg-foreground/[0.06] px-4 py-2.5 text-left text-[15px] leading-snug dark:bg-foreground/[0.09]';

/** The sent query is a message. Tapping it edits that text; resend runs a fresh search, cancel leaves it. */
function QueryMessage({ question, onResend }: { question: string; onResend: (text: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(question);
  const field = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!editing) setDraft(question);
  }, [question, editing]);
  useEffect(() => {
    if (!editing) return;
    const el = field.current;
    if (!el) return;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
  }, [editing]);
  if (editing) {
    return (
      <form
        data-testid="query-editor"
        className="flex w-full max-w-[85%] flex-col items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const next = draft.trim();
          if (!next) return;
          setEditing(false);
          onResend(next);
        }}
      >
        <textarea
          ref={field}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          aria-label="Edit message"
          rows={Math.min(4, Math.max(1, draft.split('\n').length))}
          className={cn(MESSAGE, 'w-full resize-none border-0 bg-foreground/[0.06] text-base outline-none focus:ring-0')}
        />
        <div className="flex gap-1.5">
          <Button type="button" variant="ghost" size="icon" className="size-9 shrink-0 rounded-xl" aria-label="Cancel" onClick={() => { setDraft(question); setEditing(false); }}>
            <X className="size-4" />
          </Button>
          <Button type="submit" size="icon" className="size-9 shrink-0 rounded-xl" disabled={!draft.trim()} aria-label="Resend">
            <ArrowUp className="size-4" />
          </Button>
        </div>
      </form>
    );
  }
  return (
    <button type="button" data-testid="query-message" onClick={() => setEditing(true)} className={cn(MESSAGE, 'cursor-text')} aria-label="Edit message">
      {question}
    </button>
  );
}

const TurnView = memo(function TurnView({ turn, first, search, actions, onSources, threadBusy, pendingItem, onQueue, onResend }: {
  turn: Turn;
  first: boolean;
  /** Results of the search this turn builds on. */
  search?: SearchResponse;
  actions: SessionActions;
  onSources: (scope?: number) => void;
  threadBusy: boolean;
  /** T455: id of the item box whose tap is queued while the thread streams. */
  pendingItem?: string;
  /** T455: queues a tap made while the thread is busy. */
  onQueue: (queued: { q: string; ref?: AskRef; from: number; item?: string }) => void;
  onResend: (text: string) => void;
}) {
  const streaming = !!turn.live?.nodes.some(Boolean);
  // Parallel region calls finish out of order. The first real section replaces the full-card wait,
  // and each region still being designed keeps its skeleton until its own component lands.
  const answerStarted = !!turn.live && liveBody(turn.live, true).some((n) => n.type !== 'citations' && n.type !== 'slot');
  const offlinePartial = Boolean(turn.offline && (turn.live?.head || streaming));
  // The research trail stays up until a real component arrives; there is no empty layout in its place.
  // Each component is keyed by its slot, so one that lands above it never remounts or displaces it.
  const { card, keys } = useMemo((): { card: AnswerCard; keys?: string[] } => {
    const skeleton = { title: turn.question };
    const live = turn.live;
    let base: AnswerCard;
    let keys: string[] | undefined;
    if (live && (streaming || offlinePartial)) {
      const fillingNow = offlinePartial ? false : turn.filling;
      const streamed = liveSlots(live, fillingNow);
      const designing = fillingNow && streamed.length > 0;
      const slots = streamed.length ? streamed : liveSlots(live, false);
      base = { ...skeleton, ...live.head, body: slots.map((slot) => liveNode(live, slot, designing)) };
      keys = slots.map(slotKey);
    } else if (turn.result) {
      base = turn.result.card;
      keys = turn.slots?.length === base.body.length ? turn.slots.map(slotKey) : undefined;
    } else base = { ...skeleton, ...live?.head, body: [] };
    if (!turn.result && !live?.head && turn.kind !== 'search') base = { ...base, title: turn.question };
    if (!turn.pins.length) return { card: base, keys };
    return { card: { ...base, body: [...base.body, { type: 'section', title: 'Pinned by you', icon: 'pin', children: turn.pins }] }, keys: keys && [...keys, 'pins'] };
  }, [streaming, offlinePartial, turn.live, turn.result, turn.slots, turn.question, turn.kind, turn.pins, turn.filling]);

  // The header is showing the question / plan skeleton, not the final title.
  const provisional = !turn.result && !turn.live?.head;
  // Until Jev's layout can take over, a search shows its queries and then the sources.
  // Once that layout is on screen and the answer has not started, the card shows it instead.
  const searching = turn.kind === 'search' || !!turn.peek?.length || !!turn.search || !!turn.intent?.queries?.length;
  const spelling = visibleSpelling(turn.question, turn.spelling);
  const waiting = turn.filling && !turn.result && !turn.offline && !turn.error && !answerStarted;
  const keptOnScreen = (turn.live?.nodes ?? []).some((node) => !!node && node.type !== 'slot' && node.type !== 'citations' && node.type !== 'actions');
  const trail = waiting && searching && !keptOnScreen ? (
    <ResearchTrail question={turn.question} intent={turn.intent} peek={turn.peek} search={turn.search} />
  ) : undefined;
  // Only a gap the server sent is a search still running; a region's skeleton is just its component on the way.
  const searchingGap = (turn.live?.nodes ?? []).some((node) => !!node && hasGap(node));
  const gapTrail = turn.filling && answerStarted && searchingGap ? (
    <ResearchTrail question={turn.question} intent={turn.intent} peek={turn.peek} search={turn.search} />
  ) : undefined;

  const credits = useMemo(() => {
    const out: Record<string, { credit: string; link: string }> = {};
    (search?.images ?? []).forEach((i) => (out[i.thumb] = { credit: i.credit ?? i.source, link: i.url }));
    [...(turn.live?.credits ?? []), ...(card.credits ?? [])].forEach((c) => (out[c.src] = { credit: c.credit, link: c.link }));
    return out;
  }, [search?.images, turn.live?.credits, card.credits]);

  const entity = useMemo(() => profileName(card.body) ?? topicOf(card.title), [card.body, card.title]);

  const id = turn.id;
  const pendingRefine = useRef<string | null>(null);
  useEffect(() => {
    if (!turn.filling && pendingRefine.current) {
      const value = pendingRefine.current;
      pendingRefine.current = null;
      void actions.followup(value, id, 'adjust');
    }
  }, [turn.filling, actions, id]);
  const context: CardContextValue = useMemo(() => ({
    results: search?.results ?? [],
    images: search?.images ?? [],
    credits,
    entity,
    busy: offlinePartial ? false : turn.filling,
    onSearch: (q) => void actions.followup(q, id, 'search'),
    onAsk: (q) => void actions.followup(q, id, 'ask'),
    onRefine: (instruction) => {
      if (turn.filling) {
        pendingRefine.current = instruction;
        return;
      }
      void actions.followup(instruction, id, 'adjust');
    },
    onSources: () => onSources(id),
    onDraft: (text) => window.dispatchEvent(new CustomEvent('zo-prefill', { detail: text })),
    onItem: (q, ref, item) => {
      const now = Date.now();
      if (now - lastItemTap < 1500) return;
      lastItemTap = now;
      if (threadBusy) { onQueue({ q, ref, from: id, item }); return; }
      void actions.followup(q, id, 'ask', ref);
    },
    pendingItem,
  }), [search?.results, search?.images, credits, entity, turn.filling, offlinePartial, actions, id, onSources, threadBusy, pendingItem, onQueue]);

  const degraded = turn.kind === 'search' ? turnDegraded(turn) ?? undefined : undefined;
  const choices = turn.result ? readChoices(turn.result, turn.result.card) : undefined;
  // Only options came back (no card body): show the question and the list, not an empty card.
  const visibleBody = turn.result?.card.body.filter((node) => node.type !== 'citations') ?? [];
  const choicesOnly = Boolean(choices && !turn.filling && turn.result && visibleBody.length === 0);

  return (
    <section id={`turn-${turn.id}`} data-turn={turn.id} data-degraded={degraded} data-seed={(turn.live?.nodes ?? []).filter((node): node is CardNode => !!node).map((node) => node.type).join(',') || '0'} className="scroll-mt-20 space-y-3 animate-in fade-in duration-500">
      <div className="flex flex-col items-end gap-1.5">
        {!first && turn.base && (
          <button onClick={() => scrollToTurn(turn.base!.id)} className="inline-flex max-w-[85%] items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground">
            <CornerLeftUp className="size-3.5 shrink-0" />
            <span className="truncate">From “{turn.base.title}”</span>
          </button>
        )}
        {!first && turn.ref && <RefChip askRef={turn.ref} />}
        <QueryMessage question={turn.question} onResend={onResend} />
      </div>

      {(offlinePartial || !(turn.error && !turn.result)) && (
        <>
          {spelling && (
            <p data-testid="spelling-note" className="text-xs text-muted-foreground">
              Showing results for <span className="font-medium text-foreground">{spelling}</span>
            </p>
          )}
          {turn.fromCache && <p data-testid="cache-note" className="text-xs text-muted-foreground">Saved answer · you're offline</p>}
          {turn.notice?.kind === 'no-sources' && (
            <p data-testid="no-sources-note" role="note" className="text-xs text-muted-foreground">
              {turn.notice.reason === 'unavailable'
                ? 'No fresh sources found — web search is limited right now, so this is from general knowledge and may be out of date.'
                : 'No fresh sources found — answered from general knowledge, may be out of date.'}
            </p>
          )}
          {!choicesOnly && <CardContext.Provider value={context}>
            <AnswerCardView
              card={card}
              keys={keys}
              ask={turn.question}
              sharePath={turn.result?.share}
              version={`${turn.id}-${turn.version}`}
              filling={offlinePartial ? false : turn.filling}
              streaming={offlinePartial ? false : streaming}
              status={offlinePartial ? undefined : turn.status}
              pattern={turn.pattern}
              alternatives={turn.kind === 'digest' ? [] : turn.plan?.alternatives ?? []}
              onPattern={(p) => actions.setPattern(id, p)}
              simple={turn.simple}
              onSimple={(v) => actions.setSimple(id, v)}
              onRegenerate={() => actions.redesign(id)}
              onRetry={() => actions.retry(id)}
              toolbar={!turn.filling && !offlinePartial && turn.result ? <SaveButton query={turn.question} title={card.title} card={card} /> : undefined}
              provisional={provisional}
              trail={trail}
              gapTrail={gapTrail}
            />
          </CardContext.Provider>}
          {choices && !turn.filling && <WhichOne choices={choices} onPick={(text) => void actions.followup(text, id, 'search')} />}
        </>
      )}
      {turn.offline ? (
        <OfflineNotice filling={turn.filling} partial={Boolean(turn.live?.head || turn.live?.nodes.some(Boolean))} reconnects={turn.reconnects} onRetry={() => actions.retry(id)} />
      ) : turn.error && turn.result && !turn.filling ? (
        // The card above stays as it was when the stream stopped; only the missing part is retried.
        <div data-testid="stopped-note" role="status" className="flex flex-wrap items-center gap-3 px-1 text-xs text-muted-foreground">
          <span>{turn.error}</span>
          {turn.retryable && (
            <button type="button" data-testid="retry" onClick={() => actions.retry(id)} className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-foreground transition-colors hover:bg-foreground/5">
              <RotateCw className="size-3.5" />
              Retry
            </button>
          )}
        </div>
      ) : turn.error && !turn.result ? (
        <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          <p>{turn.error}</p>
          {turn.retryable && (
            <button type="button" data-testid="retry" onClick={() => actions.retry(id)} className="mx-auto mt-4 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-4 text-foreground transition-colors hover:bg-foreground/5">
              <RotateCw className="size-4" />
              Retry
            </button>
          )}
        </div>
      ) : null}
    </section>
  );
});
