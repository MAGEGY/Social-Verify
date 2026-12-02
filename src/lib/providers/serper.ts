import type { SearchProvider } from './types';

interface SerperOrganic {
  link?: string;
  title?: string;
  snippet?: string;
  imageUrl?: string;
}

interface SerperImage {
  imageUrl?: string;
  thumbnailUrl?: string;
  link?: string;
  title?: string;
}

async function serperPost<T>(endpoint: 'search' | 'images', q: string): Promise<T> {
  const res = await fetch(`https://google.serper.dev/${endpoint}`, {
    method: 'POST',
    headers: { 'X-API-KEY': process.env.SERPER_API_KEY!, 'Content-Type': 'application/json' },
    body: JSON.stringify({ q, num: 10 }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`serper ${endpoint} ${res.status}`);
  return (await res.json()) as T;
}

export const serper: SearchProvider = {
  id: 'serper',
  label: 'Google (Serper)',
  isConfigured: () => Boolean(process.env.SERPER_API_KEY),
  async search(query) {
    const data = await serperPost<{ organic?: SerperOrganic[] }>('search', query);
    return (data.organic ?? []).map((it) => ({
      url: it.link ?? '',
      title: it.title ?? '',
      snippet: it.snippet ?? '',
      thumbnail: it.imageUrl,
    }));
  },
  async searchImages(query) {
    const data = await serperPost<{ images?: SerperImage[] }>('images', query);
    return (data.images ?? [])
      .filter((it) => it.imageUrl && it.link)
      .map((it) => ({
        imageUrl: it.imageUrl!,
        thumbnailUrl: it.thumbnailUrl,
        link: it.link!,
        title: it.title ?? '',
      }));
  },
};
