import { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import type { AnswerCard } from '../../shared/card';
import { dropWatch, hostOf, readWatches, upsertWatch, WATCH_STORE, watchKey, watchNote, type DeviceWatch } from '../../shared/deviceWatch';
import { formatWatchPrice, watchTarget } from '../../shared/priceWatch';
import { track } from '../auth/events';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useAuth } from '../auth/store';

type Channel = 'email' | 'push';

const canPush = () => typeof Notification !== 'undefined'
  && 'serviceWorker' in navigator
  && 'PushManager' in window
  && window.isSecureContext;

function decodeKey(value: string): Uint8Array {
  const pad = value.length % 4 === 0 ? '' : '='.repeat(4 - (value.length % 4));
  const bin = atob(value.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function savedWatch(url: string, plan: string): DeviceWatch | undefined {
  try {
    return readWatches(localStorage.getItem(WATCH_STORE)).find((row) => watchKey(row.url, row.plan) === watchKey(url, plan));
  } catch {
    return undefined;
  }
}

function writeStore(next: string) {
  try {
    localStorage.setItem(WATCH_STORE, next);
  } catch {
    /* private mode */
  }
}

/** One control on a price card or a stock card. Signed out, one tap saves the vendor page. Does not ask a question. */
export function WatchPrice({ card, query, vendor, onNote }: { card: AnswerCard; query: string; vendor?: string; onNote?: (line: string | null) => void }) {
  const target = watchTarget(card);
  const auth = useAuth();
  const [open, setOpen] = useState(false);
  const [channel, setChannel] = useState<Channel>(canPush() ? 'push' : 'email');
  const [email, setEmail] = useState('');
  const [watching, setWatching] = useState(false);
  const [publicKey, setPublicKey] = useState('');
  const [emailOk, setEmailOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const pushOk = canPush();
  const page = vendor && hostOf(vendor) ? vendor : undefined;
  const noteRef = useRef(onNote);
  noteRef.current = onNote;

  useEffect(() => {
    noteRef.current?.(note);
  }, [note]);

  useEffect(() => {
    if (!auth.signedIn || !auth.user?.email) return;
    const next = auth.user.email;
    setEmail((current) => current || next);
  }, [auth.signedIn, auth.user?.email]);

  useEffect(() => {
    if (!target) return;
    const ac = new AbortController();
    void fetch(`/api/watch?key=${encodeURIComponent(target.key)}`, { credentials: 'same-origin', signal: ac.signal })
      .then((res) => res.ok ? res.json() : null)
      .then((data: { watching?: boolean; channel?: Channel | 'local'; publicKey?: string; email?: boolean; latest?: { price: number; at: string } | null } | null) => {
        if (!data) return;
        setEmailOk(data.email === true);
        if (data.email !== true) setChannel('push');
        if (data.publicKey) setPublicKey(data.publicKey);
        if (data.watching) {
          setWatching(true);
          if (data.channel === 'email' || data.channel === 'push') setChannel(data.channel);
        }
        if (page && target) {
          const saved = savedWatch(page, target.label);
          if (saved) {
            setNote(watchNote(saved, data.latest));
            const fresh = data.latest?.at && Date.now() - Date.parse(data.latest.at) < 20 * 60 * 60 * 1000;
            if (saved.on < today() && !fresh) {
              void fetch('/api/watch', {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({
                  channel: 'local',
                  refresh: true,
                  vendor: page,
                  label: target.label,
                  price: target.price,
                  currency: target.currency,
                }),
              })
                .then((res) => res.ok ? res.json() : null)
                .then((next: { latest?: { price: number; at: string } | null } | null) => {
                  if (next?.latest) setNote(watchNote(saved, next.latest));
                })
                .catch(() => undefined);
            }
          }
        }
      })
      .catch(() => undefined);
    return () => ac.abort();
  }, [target?.key, page, target?.label]);

  useEffect(() => {
    if (!page || !target) return;
    const saved = savedWatch(page, target.label);
    if (saved) {
      setWatching(true);
      setNote(watchNote(saved, null));
    }
  }, [page, target?.label]);

  if (!target) return null;
  const price = formatWatchPrice(target.price, target.currency);
  const shown = target;

  const localTap = async () => {
    if (!page || !target || busy) return;
    setBusy(true);
    const plan = target.label;
    try {
      const raw = localStorage.getItem(WATCH_STORE);
      if (savedWatch(page, plan)) {
        writeStore(dropWatch(raw, page, plan));
        setWatching(false);
        setNote(null);
        await fetch('/api/watch', {
          method: 'DELETE',
          credentials: 'same-origin',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ label: plan, price: target.price, currency: target.currency, quote: target.quote }),
        });
        return;
      }
      const saved: DeviceWatch = { url: page, host: hostOf(page) ?? '', plan, price: target.price, currency: target.currency, on: today() };
      writeStore(upsertWatch(raw, saved));
      setWatching(true);
      setNote(watchNote(saved, null));
      track('watch_price', { path: '/' });
      await fetch('/api/watch', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          channel: 'local',
          vendor: page,
          label: plan,
          price: target.price,
          currency: target.currency,
          quote: target.quote,
        }),
      });
    } catch {
      /* the device copy still stands when the network does not */
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      let push: { endpoint?: string; keys?: { p256dh?: string; auth?: string } } | undefined;
      let next = channel;
      if (!emailOk) next = 'push';
      if (!pushOk && emailOk) next = 'email';
      if (next === 'email' && !emailOk) {
        setError("Couldn't watch.");
        return;
      }
      if (next === 'push' && !pushOk) {
        setError('Notifications are blocked.');
        return;
      }
      if (next === 'push') {
        const perm = await Notification.requestPermission();
        if (perm !== 'granted') {
          setError('Notifications are blocked.');
          return;
        }
        const key = publicKey || await fetch('/api/watch', { credentials: 'same-origin' }).then((res) => res.json()).then((data: { publicKey?: string }) => data.publicKey ?? '');
        if (!key) {
          setError("Couldn't watch.");
          return;
        }
        setPublicKey(key);
        await navigator.serviceWorker.register('/sw.js');
        const ready = await navigator.serviceWorker.ready;
        const sub = await ready.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeKey(key) as BufferSource });
        push = sub.toJSON();
      }
      const res = await fetch('/api/watch', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          label: shown.label,
          price: shown.price,
          currency: shown.currency,
          quote: shown.quote,
          query,
          channel: next,
          email: next === 'email' ? email.trim() : undefined,
          push,
        }),
      });
      if (!res.ok) {
        setError("Couldn't watch.");
        return;
      }
      setWatching(true);
      setChannel(next);
      setOpen(false);
      track('watch_price', { path: '/' });
    } catch {
      setError("Couldn't watch.");
    } finally {
      setBusy(false);
    }
  };

  const stop = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/watch', {
        method: 'DELETE',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ label: shown.label, price: shown.price, currency: shown.currency, quote: shown.quote }),
      });
      if (!res.ok) {
        setError("Couldn't watch.");
        return;
      }
      setWatching(false);
      setOpen(false);
    } catch {
      setError("Couldn't watch.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        data-testid="watch-price"
        aria-pressed={watching}
        aria-label={watching ? `Watching ${shown.label}` : `Watch ${shown.label}, ${price}`}
        onClick={() => {
          if (!auth.signedIn && page) {
            void localTap();
            return;
          }
          setError('');
          setOpen(true);
        }}
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <Bell className="size-4" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogTitle className="pr-6 text-balance">{shown.label}</DialogTitle>
          <DialogDescription className="text-3xl font-semibold tabular-nums tracking-tight text-foreground">{price}</DialogDescription>
          {pushOk && emailOk && (
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="How to notify">
              {(['email', 'push'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={channel === item}
                  onClick={() => setChannel(item)}
                  className={`h-11 rounded-lg border text-sm font-medium ${channel === item ? 'border-foreground bg-foreground text-background' : 'text-muted-foreground'}`}
                >
                  {item === 'email' ? 'Email' : 'Browser'}
                </button>
              ))}
            </div>
          )}
          {(channel === 'email' && emailOk) || (!pushOk && emailOk) ? (
            <form
              className="flex flex-col gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                void save();
              }}
            >
              <Input
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                placeholder="Email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="h-11"
                aria-label="Email"
              />
              <button type="submit" disabled={busy} className="h-11 rounded-lg bg-foreground text-sm font-medium text-background disabled:opacity-50">
                {watching ? 'Update' : 'Watch'}
              </button>
            </form>
          ) : (
            <button type="button" disabled={busy} onClick={() => void save()} className="h-11 rounded-lg bg-foreground text-sm font-medium text-background disabled:opacity-50">
              {watching ? 'Update' : 'Watch'}
            </button>
          )}
          {watching && (
            <button type="button" disabled={busy} onClick={() => void stop()} className="h-11 text-sm text-muted-foreground hover:text-foreground">
              Stop
            </button>
          )}
          {error && <p className="text-xs text-muted-foreground" role="alert">{error}</p>}
        </DialogContent>
      </Dialog>
    </>
  );
}
