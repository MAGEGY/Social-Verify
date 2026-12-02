import type { PlatformId } from './types';

export interface PlatformDef {
  id: PlatformId;
  label: string;
  /** domain used for the site: search filter */
  domain: string;
  /** brand color for UI badges */
  color: string;
  /** contribution weight to the coverage score */
  weight: number;
  /** query ordering (most popular platforms first) */
  priority: number;
  /** extract the profile handle from a URL, if the URL points at a profile */
  extractUsername: (url: URL) => string | undefined;
}

const seg = (url: URL, i = 0): string | undefined =>
  url.pathname.split('/').filter(Boolean)[i];

const COMMON_RESERVED = new Set([
  'home', 'search', 'login', 'about', 'privacy', 'terms', 'help', 'settings', 'policies',
]);

function notReserved(url: URL, reserved: Set<string>, i = 0): string | undefined {
  const s = seg(url, i);
  if (!s) return undefined;
  if (COMMON_RESERVED.has(s) || reserved.has(s)) return undefined;
  return s;
}

export const PLATFORMS: Record<PlatformId, PlatformDef> = {
  facebook: {
    id: 'facebook',
    label: 'Facebook',
    domain: 'facebook.com',
    color: '#1877F2',
    weight: 1,
    priority: 1,
    extractUsername: (u) => {
      const s = seg(u);
      if (!s || s === 'profile.php' || s.startsWith('pfbid') || s === 'people' || s === 'pages') return undefined;
      if (u.searchParams.get('id')) return undefined;
      return notReserved(u, new Set(['watch', 'groups', 'events', 'marketplace', 'reels', 'photo', 'story', 'hashtag', 'share', 'gaming', 'permalink', 'notes']));
    },
  },
  instagram: {
    id: 'instagram',
    label: 'Instagram',
    domain: 'instagram.com',
    color: '#E4405F',
    weight: 1,
    priority: 2,
    extractUsername: (u) =>
      notReserved(u, new Set(['p', 'reel', 'reels', 'explore', 'accounts', 'stories', 'tv', 'directory', 'web', 'legal', 'developer', 'emoji', 'emailunsubscribe'])),
  },
  x: {
    id: 'x',
    label: 'X (Twitter)',
    domain: 'x.com',
    color: '#000000',
    weight: 0.9,
    priority: 3,
    extractUsername: (u) =>
      notReserved(u, new Set(['i', 'intent', 'status', 'hashtag', 'explore', 'notifications', 'messages', 'compose', 'search'])),
  },
  linkedin: {
    id: 'linkedin',
    label: 'LinkedIn',
    domain: 'linkedin.com',
    color: '#0A66C2',
    weight: 1,
    priority: 4,
    extractUsername: (u) => (seg(u) === 'in' ? seg(u, 1) : undefined),
  },
  tiktok: {
    id: 'tiktok',
    label: 'TikTok',
    domain: 'tiktok.com',
    color: '#000000',
    weight: 0.9,
    priority: 5,
    extractUsername: (u) => {
      const s = seg(u);
      return s?.startsWith('@') ? s.slice(1) : undefined;
    },
  },
  youtube: {
    id: 'youtube',
    label: 'YouTube',
    domain: 'youtube.com',
    color: '#FF0000',
    weight: 0.8,
    priority: 6,
    extractUsername: (u) => {
      const s = seg(u);
      if (s?.startsWith('@')) return s.slice(1);
      if (s === 'c' || s === 'user') return seg(u, 1);
      return undefined;
    },
  },
  github: {
    id: 'github',
    label: 'GitHub',
    domain: 'github.com',
    color: '#24292F',
    weight: 0.7,
    priority: 7,
    extractUsername: (u) =>
      notReserved(u, new Set(['topics', 'orgs', 'features', 'pricing', 'marketplace', 'trending', 'collections', 'events', 'explore', 'notifications', 'gist', 'apps', 'security', 'enterprise', 'customer-stories', 'sponsors', 'readme'])),
  },
  reddit: {
    id: 'reddit',
    label: 'Reddit',
    domain: 'reddit.com',
    color: '#FF4500',
    weight: 0.6,
    priority: 8,
    extractUsername: (u) => {
      const s = seg(u);
      return s === 'u' || s === 'user' ? seg(u, 1) : undefined;
    },
  },
  pinterest: {
    id: 'pinterest',
    label: 'Pinterest',
    domain: 'pinterest.com',
    color: '#E60023',
    weight: 0.6,
    priority: 9,
    extractUsername: (u) =>
      notReserved(u, new Set(['pin', 'ideas', 'today', 'business', 'categories', 'videos', 'news_hub'])),
  },
  threads: {
    id: 'threads',
    label: 'Threads',
    domain: 'threads.net',
    color: '#000000',
    weight: 0.6,
    priority: 10,
    extractUsername: (u) => {
      const s = seg(u);
      return s?.startsWith('@') ? s.slice(1) : undefined;
    },
  },
};

export const PLATFORM_LIST: PlatformDef[] =
  Object.values(PLATFORMS).sort((a, b) => a.priority - b.priority);
