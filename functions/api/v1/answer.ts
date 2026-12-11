import { janApiFact } from '../../../shared/jan2027';
import { noteApiCaller } from '../../../server/apiPublic';
import { json, type Env } from '../../../server/util';

/** Keyless read of a stored January 2027 fact. No live search. */
export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const started = Date.now();
  const query = new URL(request.url).searchParams.get('q')?.trim() ?? '';
  if (!query) return json({ error: 'Add a q parameter.' }, 400);
  const fact = janApiFact(query);
  if (!fact) return json({ error: 'No stored fact matches that question.' }, 404);
  await noteApiCaller(request, env);
  return json({ ...fact, ms: Date.now() - started }, 200, { 'cache-control': 'public, max-age=60' });
};
