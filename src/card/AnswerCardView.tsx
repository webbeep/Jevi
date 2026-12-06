import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ChevronRight, Copy, Loader2, MoreHorizontal, RefreshCw, RotateCw, Share2 } from 'lucide-react';
import { withoutRepeatedLead, type AnswerCard, type CardPattern } from '../../shared/card';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cardPlainText } from '../../shared/cardText';
import { cardShareHref } from '../../shared/publicUrl';
import { fitNode } from '../../shared/fitChart';
import { deniesPrice, findTicker, tickerRows } from '../../shared/tickerNotes';
import { citedRefs } from '../library';
import { LogoMark } from '../Logo';
import { FaviconStack } from '../Sources';
import { useCard } from './context';
import { Icon } from './Icon';
import { hasVideo, Nodes } from './render';
import { CardTitle } from './primitives';
import { WatchPrice } from './WatchPrice';
import { citedBuyingLink } from '../../shared/vendorLink';
import { track } from '../auth/events';

export function AnswerCardView({ card, keys, ask = '', version, filling, streaming, status, pattern, alternatives, onPattern, simple, onSimple, onRegenerate, onRetry, toolbar, provisional = false, trail, gapTrail, sharePath }: {
  card: AnswerCard;
  /** Each body node's identity on screen (its slot on the streamed card), aligned with `card.body`. */
  keys?: readonly string[];
  /** The question this card answers, so a saved chart can be refit without a new search. */
  ask?: string;
  /** Changes whenever a fresh design starts, replaying the entrance animation. */
  version: string;
  filling: boolean;
  /** True while nodes are still arriving. */
  streaming: boolean;
  /** Shown while an existing card is being redesigned. */
  status?: string;
  pattern?: string;
  alternatives: CardPattern[];
  onPattern: (id: string) => void;
  simple: boolean;
  onSimple: (v: boolean) => void;
  onRegenerate: () => void;
  onRetry: () => void;
  toolbar?: ReactNode;
  /** The title is still the question / plan skeleton, so the header keeps a stable height. */
  provisional?: boolean;
  /** Shown in place of the body while the searches and their results are still arriving. */
  trail?: ReactNode;
  /** A search for one missing piece, shown under the components that already have data. */
  gapTrail?: ReactNode;
  /** This card's own share page ("/a/…"); without it the share link is the page's address. */
  sharePath?: string;
}) {
  const { results, onSources } = useCard();
  const [toast, setToast] = useState<string | null>(null);
  const [watchLine, setWatchLine] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 1600);
    return () => clearTimeout(timer);
  }, [toast]);
  // Cards saved before the server dropped them can still carry a "no chart" note beside the live chart.
  const rows = useMemo(
    () => tickerRows(card.body.map((node, i) => ({ node, key: keys?.[i] ?? `n${i}` }))).map((row) => ({ ...row, node: fitNode(row.node, ask) })),
    [card.body, keys, ask],
  );
  const body = useMemo(() => rows.map((row) => row.node), [rows]);
  const bodyKeys = useMemo(() => (keys ? rows.map((row) => row.key) : undefined), [rows, keys]);
  // Beside the live chart, a subtitle saying no price came back is false.
  const subtitle = card.subtitle && deniesPrice(card.subtitle) && findTicker(card.body) ? undefined : card.subtitle;
  // A rounded overflow clip on an ancestor snapshots a cross-origin player, so its frames arrive late.
  const embed = body.some(hasVideo);
  const cited = useMemo(() => (filling ? [] : citedRefs(card).flatMap((n) => (results[n - 1] ? [results[n - 1]] : []))), [filling, card, results]);
  const vendor = useMemo(() => (filling ? undefined : citedBuyingLink(card, results)), [filling, card, results]);
  const copyAnswer = () => {
    navigator.clipboard.writeText(cardPlainText(card, results)).then(() => setToast('Copied'), () => setToast("Couldn't copy"));
  };
  const shareHref = !filling && typeof window !== 'undefined' ? cardShareHref(ask, sharePath, window.location.href) : undefined;
  // Native share sheet where there is one; otherwise (or if it fails) the link is copied. Cancelling the sheet is silent.
  const share = async (url: string) => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'zo', url });
        track('share_click', { path: '/' });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      track('share_click', { path: '/' });
      setToast('Link copied');
    } catch {
      setToast("Couldn't copy link");
    }
  };
  return (
    <div className="relative isolate rounded-2xl">
    <div className="zo-aura" data-on={filling} />
    <div role="status" aria-live="polite" className="pointer-events-none absolute right-3 top-3 z-20">
      {toast && <span className="block rounded-lg bg-foreground px-3 py-1.5 text-xs font-medium text-background shadow-float animate-in fade-in">{toast}</span>}
    </div>
    <Card className={cn('relative min-w-0 max-w-full gap-0 rounded-2xl py-0 shadow-card', embed ? 'overflow-visible' : 'overflow-hidden')}>
      <div className="pb-1 pl-4 pr-1 pt-1.5 sm:flex sm:items-start sm:gap-3 sm:pl-6 sm:pr-3 sm:pt-5">
        <div className="flex shrink-0 justify-end sm:order-2 sm:pt-0.5">
          {shareHref && (
            <a
              href={shareHref}
              aria-label="Share"
              onClick={(event) => {
                event.preventDefault();
                void share(shareHref);
              }}
              className="inline-flex size-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <Share2 className="size-4" />
            </a>
          )}
          {!filling && <WatchPrice card={card} query={ask} vendor={cited.find((item) => item.url.startsWith('http'))?.url} onNote={setWatchLine} />}
          {toolbar}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-lg" className="size-10 text-muted-foreground" aria-label="Card options">
<MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem className="min-h-11" disabled={filling} onSelect={copyAnswer}><Copy className="size-4" />Copy answer</DropdownMenuItem>
            <DropdownMenuItem className="min-h-11" disabled={filling} onSelect={onRetry}><RotateCw className="size-4" />Retry</DropdownMenuItem>
            <DropdownMenuSeparator />
            {alternatives.length > 0 && (
              <>
                <DropdownMenuLabel className="text-xs text-muted-foreground">Layout</DropdownMenuLabel>
                <DropdownMenuRadioGroup value={pattern} onValueChange={(v) => v !== pattern && onPattern(v)}>
                  {alternatives.map((a) => (
                    <DropdownMenuRadioItem key={a.id} className="min-h-11" value={a.id} disabled={filling}>{a.label}</DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem className="min-h-11" checked={simple} disabled={filling} onCheckedChange={(v) => onSimple(!!v)}>Explain simpler</DropdownMenuCheckboxItem>
              </>
            )}
            <DropdownMenuItem className="min-h-11" disabled={filling} onSelect={onRegenerate}><RefreshCw className="size-4" />Redesign</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        </div>
        <div className="flex min-w-0 flex-1 items-start gap-2.5 pr-1 sm:pr-0">
          <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border bg-background sm:size-9">
            {filling && !card.icon ? <LogoMark className="size-4 animate-pulse" /> : <Icon name={card.icon} fallback="layout-grid" className="size-4 text-foreground/80 sm:size-[18px]" />}
          </div>
          <div className="min-w-0 flex-1 self-center">
            <h2 className={cn('text-pretty text-[16.5px] font-semibold leading-[1.3] tracking-[-0.02em] sm:text-[17px]', provisional && 'line-clamp-1')}>{withoutRepeatedLead(card.title)}</h2>
            {subtitle && (
              <p className={cn('mt-0.5 text-pretty text-[13px] leading-snug text-muted-foreground', provisional && 'line-clamp-1')}>{subtitle}</p>
            )}
          </div>
        </div>
      </div>

      {watchLine && (
        <p data-testid="watch-note" className="px-4 pb-1 text-xs text-muted-foreground sm:px-6">{watchLine}</p>
      )}

      {status && (
        <div className="mx-4 mt-2 flex items-center gap-2 text-[13px] text-muted-foreground animate-in fade-in sm:mx-6">
          <Loader2 className="size-3.5 animate-spin" />
          <span className="truncate">{status}</span>
        </div>
      )}

      <div className={cn('min-w-0 px-4 pb-5 pt-3.5 transition-[opacity] duration-500 sm:px-6 sm:pb-6 sm:pt-4', status && !streaming && 'pointer-events-none opacity-50', cited.length && 'pb-4 sm:pb-5')}>
        <CardTitle.Provider value={card.title}>
          {trail ?? <Nodes key={version} nodes={body} keys={bodyKeys} className="gap-5" stagger={!streaming} />}
          {gapTrail && <div className="mt-4">{gapTrail}</div>}
        </CardTitle.Provider>
      </div>

      {vendor && (
        <p className="px-4 pb-3 text-[12px] text-muted-foreground sm:px-6">
          <a
            href={vendor.url}
            target="_blank"
            rel="nofollow noopener"
            data-testid="go-vendor"
            className="text-muted-foreground/80 hover:text-foreground"
            onClick={() => track('vendor_click', { slug: vendor.vendor, vendor: vendor.vendor, where: 'card' }, true)}
          >
            Go to vendor
          </a>
        </p>
      )}

      {cited.length > 0 && (
        <button onClick={onSources} className={cn('flex h-11 w-full items-center gap-2.5 border-t px-4 text-left text-[13px] text-muted-foreground transition-colors animate-in fade-in hover:bg-foreground/[0.03] hover:text-foreground sm:px-6', embed && 'rounded-b-2xl')}>
          <FaviconStack domains={cited.map((r) => r.domain)} />
          <span className="min-w-0 flex-1 truncate">
            {cited.length} {cited.length === 1 ? 'source' : 'sources'}
            <span className="text-muted-foreground/70"> · {[...new Set(cited.map((r) => r.domain.replace(/^(www|en|m)\./, '')))].slice(0, 3).join(', ')}</span>
          </span>
          <ChevronRight className="size-4 shrink-0" />
        </button>
      )}
    </Card>
    </div>
  );
}
