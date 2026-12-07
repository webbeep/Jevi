import { cleanCheckProduct, saveCheckRequest } from '../../server/checkStore';
import type { Env } from '../../server/util';

function sameSite(request: Request): boolean {
  const host = new URL(request.url).host;
  const origin = request.headers.get('origin') || request.headers.get('referer');
  if (!origin) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Stores a product name. No mail is sent. */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!sameSite(request)) return new Response('Bad request', { status: 400 });
  const form = await request.formData();
  const product = cleanCheckProduct(String(form.get('product') ?? ''));
  if (!product) return new Response('Enter a product', { status: 400 });
  const saved = await saveCheckRequest(env, product);
  if (!saved) return new Response('Enter a product', { status: 400 });
  return Response.redirect(new URL('/check?sent=1', request.url).toString(), 303);
};
