import type { SearchProvider } from './types';

interface BraveResult {
  url?: string;
  title?: string;
  description?: string;
  thumbnail?: string | { src?: string };
}

export const brave: SearchProvider = {
  id: 'brave',
  label: 'Brave Search',
  isConfigured: () => Boolean(process.env.BRAVE_API_KEY),
  async search(query) {
    const url = new URL('https://api.search.brave.com/res/v1/web/search');
    url.searchParams.set('q', query);
    url.searchParams.set('count', '10');
    const res = await fetch(url, {
      headers: {
        'X-Subscription-Token': process.env.BRAVE_API_KEY!,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`brave ${res.status}`);
    const data = (await res.json()) as { web?: { results?: BraveResult[] } };
    return (data.web?.results ?? []).map((it) => ({
      url: it.url ?? '',
      title: it.title ?? '',
      snippet: it.description ?? '',
      thumbnail: typeof it.thumbnail === 'string' ? it.thumbnail : it.thumbnail?.src,
    }));
  },
};
