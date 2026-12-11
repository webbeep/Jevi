import { noteHowSource } from '../../server/auth/events';
import type { Env } from '../../server/util';

/** A help-link click on a stored how page. The vendor address is not stored. */
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  await noteHowSource(env, request);
  return new Response(null, { status: 204 });
};
