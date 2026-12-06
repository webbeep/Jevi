/** Public IndexNow key. Bing fetches https://zo.fyi/<key>.txt, which contains the same key. */
export const INDEXNOW_KEY = 'a7c3e91b4d2f6085e1c94ab7d6f08321';

export async function pingIndexNow(urls: readonly string[]): Promise<number> {
  const urlList = urls.filter((url) => url.startsWith('https://zo.fyi/')).slice(0, 10000);
  if (!urlList.length) return 0;
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
      host: 'zo.fyi',
      key: INDEXNOW_KEY,
      keyLocation: `https://zo.fyi/${INDEXNOW_KEY}.txt`,
      urlList,
    }),
  });
  return res.status;
}
