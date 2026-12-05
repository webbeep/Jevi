import { answerSlug } from './publicPage';

/** The public host. Facebook replaces a shared link with og:url, so this is the only one. */
export const PUBLIC_ORIGIN = 'https://zo.fyi';

/**
 * A link someone can send. Path, query and hash stay; the host is always the public app,
 * so a share does not canonicalize to another domain.
 */
export function publicShareUrl(href: string): string {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return `${PUBLIC_ORIGIN}/`;
  }
  const next = new URL(`${url.pathname}${url.search}${url.hash}`, `${PUBLIC_ORIGIN}/`);
  if (next.pathname === '/' && !next.search && !next.hash) return `${PUBLIC_ORIGIN}/`;
  return next.toString();
}

/** The card's own page, without the conversation's `?q=`. */
export function cardShareUrl(href: string): string {
  const next = new URL(publicShareUrl(href));
  if (next.pathname.startsWith('/a/')) {
    next.search = '';
    next.hash = '';
  }
  return next.toString();
}

/**
 * The link for this card. A follow-up uses its own page. A first answer uses the
 * address when that address is already its page. Otherwise there is nothing to share yet.
 */
export function cardShareHref(ask: string, sharePath: string | undefined, pageHref: string): string | undefined {
  let page: URL;
  try {
    page = new URL(pageHref);
  } catch {
    return undefined;
  }
  if (sharePath?.startsWith('/a/')) return cardShareUrl(new URL(sharePath, page.origin).href);
  if (!ask.trim()) return undefined;
  const own = `/a/${answerSlug(ask)}`;
  // A follow-up sits on the conversation's first page. That address is a different card.
  if (page.pathname.startsWith('/a/') && page.pathname !== own) return undefined;
  return cardShareUrl(new URL(own, page.origin).href);
}
