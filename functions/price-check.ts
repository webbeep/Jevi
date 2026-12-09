export const onRequest = ({ request }: { request: Request }): Response =>
  new Response(null, {
    status: 302,
    headers: {
      location: new URL('/price-changes', request.url).toString(),
      'cache-control': 'no-store',
    },
  });
