import { createWatch, deleteWatch, watchStatus } from '../../server/priceWatch';
import type { Env } from '../../server/util';

function quiet(work: Promise<Response>): Promise<Response> {
  return work.then((res) => {
    res.headers.set('cache-control', 'no-store');
    return res;
  });
}

export const onRequestGet: PagesFunction<Env> = ({ request, env }) => quiet(watchStatus(request, env));

export const onRequestPost: PagesFunction<Env> = ({ request, env }) => quiet(createWatch(request, env));

export const onRequestDelete: PagesFunction<Env> = ({ request, env }) => quiet(deleteWatch(request, env));
