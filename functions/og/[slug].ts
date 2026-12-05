import { citedFigure } from '../../shared/citedFigure';
import { loadPublicAnswer } from '../../server/publicAnswer';
import { cardPng } from '../../server/ogPng';
import type { Env } from '../../server/util';

export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  const raw = String(params.slug ?? '');
  const slug = raw.replace(/\.png$/i, '').toLowerCase();
  if (slug === 'vs') {
    const png = await cardPng('ZO vs ChatGPT', '20 of 30');
    return new Response(png, {
      headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' },
    });
  }
  const page = await loadPublicAnswer(env, slug).catch(() => undefined);
  const card = page?.share?.card;
  const figure = card
    ? citedFigure(card)
    : page
      ? citedFigure({
          title: page.title,
          body: page.body.split('\n').filter(Boolean).map((text) => ({ type: 'text' as const, text })),
        })
      : undefined;
  const png = await cardPng(card?.title || page?.title || 'zo', figure);
  return new Response(png, {
    headers: {
      'content-type': 'image/png',
      'cache-control': page ? 'public, max-age=86400' : 'public, max-age=300',
    },
  });
};
