import { cleanAccessEmail, cleanUseCase, saveAccessRequest } from '../../server/dataAccess';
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

/** Stores an access request. No mail is sent. */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!sameSite(request)) return new Response('Bad request', { status: 400 });
  const form = await request.formData();
  const email = cleanAccessEmail(String(form.get('email') ?? ''));
  if (!email) return new Response('Enter an email', { status: 400 });
  const saved = await saveAccessRequest(env, email, cleanUseCase(String(form.get('use_case') ?? '')));
  if (!saved) return new Response('Enter an email', { status: 400 });
  return Response.redirect(new URL('/data?sent=1', request.url).toString(), 303);
};
