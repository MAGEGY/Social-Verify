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
  /** true when the URL is a person's profile page rather than a post/video/pin/board */
  isProfile: (url: URL) => boolean;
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
      return notReserved(u, new Set(['watch', 'groups', 'events', 'marketplace', 'reels', 'reel', 'photo', 'story', 'stories', 'hashtag', 'share', 'gaming', 'permalink', 'notes']));
    },
    isProfile: (u) => {
      const s = seg(u);
      if (!s) return false;
      if (s === 'profile.php' && u.searchParams.get('id')) return true;
      if (s.startsWith('pfbid')) return true;
      if (['watch', 'groups', 'events', 'marketplace', 'reels', 'reel', 'photo', 'story', 'stories', 'hashtag', 'share', 'gaming', 'permalink', 'notes', 'people', 'pages', 'search', 'login', 'fb-answers', 'help', 'policies', 'business', 'about'].includes(s)) return false;
      if (['posts', 'photos', 'videos'].includes(seg(u, 1) ?? '')) return false;
      return true;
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
    isProfile: (u) => {
      const s = seg(u);
      return Boolean(s) && !['p', 'reel', 'reels', 'explore', 'accounts', 'stories', 'tv', 'directory', 'web', 'legal', 'developer'].includes(s!);
    },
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
    isProfile: (u) => {
      const s = seg(u);
      if (!s || ['i', 'intent', 'status', 'hashtag', 'explore', 'notifications', 'messages', 'compose', 'search', 'home', 'settings'].includes(s)) return false;
      return (seg(u, 1) ?? 'profile') !== 'status';
    },
  },
  linkedin: {
    id: 'linkedin',
    label: 'LinkedIn',
    domain: 'linkedin.com',
    color: '#0A66C2',
    weight: 1,
    priority: 4,
    extractUsername: (u) => (seg(u) === 'in' ? seg(u, 1) : undefined),
    isProfile: (u) => seg(u) === 'in' && Boolean(seg(u, 1)) && !['posts', 'recent-activity', 'details'].includes(seg(u, 2) ?? ''),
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
    isProfile: (u) => {
      const s = seg(u);
      return Boolean(s?.startsWith('@')) && !['video', 'photo', 'playlist'].includes(seg(u, 1) ?? '');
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
    isProfile: (u) => {
      const s = seg(u);
      if (!s) return false;
      if (s.startsWith('@')) return !['watch', 'playlist', 'shorts', 'results', 'feed'].includes(seg(u, 1) ?? '');
      return ['c', 'channel', 'user'].includes(s);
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
    isProfile: (u) => {
      const s = seg(u);
      if (!s || seg(u, 1)) return false;
      return !['topics', 'orgs', 'features', 'pricing', 'marketplace', 'trending', 'collections', 'events', 'explore', 'notifications', 'gist', 'apps', 'security', 'enterprise', 'customer-stories', 'sponsors', 'readme', 'about', 'login', 'search'].includes(s);
    },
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
    isProfile: (u) => ['u', 'user'].includes(seg(u) ?? '') && Boolean(seg(u, 1)),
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
    isProfile: (u) => {
      const s = seg(u);
      if (!s || ['pin', 'ideas', 'today', 'business', 'categories', 'videos', 'news_hub', 'search'].includes(s)) return false;
      return !seg(u, 1); // /user is a profile, /user/board is a board
    },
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
    isProfile: (u) => Boolean(seg(u)?.startsWith('@')) && (seg(u, 1) ?? 'profile') !== 'post',
  },
  telegram: {
    id: 'telegram',
    label: 'Telegram',
    domain: 't.me',
    color: '#229ED9',
    weight: 0.8,
    priority: 11,
    extractUsername: (u) => {
      const s = seg(u);
      return s && !s.startsWith('+') ? s : undefined; // +<digits> are invite links, not profiles
    },
    isProfile: (u) => {
      const s = seg(u);
      return Boolean(s) && !s!.startsWith('+') && !['share', 'addstickers', 'iv'].includes(s!);
    },
  },
  snapchat: {
    id: 'snapchat',
    label: 'Snapchat',
    domain: 'snapchat.com',
    color: '#FFFC00',
    weight: 0.7,
    priority: 12,
    extractUsername: (u) => {
      const s = seg(u);
      if (s === 'add') return seg(u, 1);
      return s?.startsWith('@') ? s.slice(1) : undefined;
    },
    isProfile: (u) => {
      const s = seg(u);
      if (s === 'add') return Boolean(seg(u, 1));
      // indexed profile URLs are snapchat.com/@handle; /spotlight and /story are content
      return Boolean(s?.startsWith('@')) && !['spotlight', 'story', 'discover'].includes(seg(u, 1) ?? '');
    },
  },
  twitch: {
    id: 'twitch',
    label: 'Twitch',
    domain: 'twitch.tv',
    color: '#9146FF',
    weight: 0.7,
    priority: 13,
    extractUsername: (u) =>
      notReserved(u, new Set(['directory', 'videos', 'downloads', 'p', 'team', 'products', 'turbo', 'jobs', 'settings', 'inventory'])),
    isProfile: (u) => {
      const s = seg(u);
      return Boolean(s) && !['directory', 'videos', 'downloads', 'p', 'team', 'products', 'turbo', 'jobs', 'settings', 'inventory', 'search'].includes(s!);
    },
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    domain: 'medium.com',
    color: '#000000',
    weight: 0.5,
    priority: 14,
    extractUsername: (u) => {
      const s = seg(u);
      return s?.startsWith('@') ? s.slice(1) : undefined;
    },
    isProfile: (u) => {
      const s = seg(u);
      return Boolean(s?.startsWith('@')) && !['about', 'list', 'lists'].includes(seg(u, 1) ?? '');
    },
  },
  bluesky: {
    id: 'bluesky',
    label: 'Bluesky',
    domain: 'bsky.app',
    color: '#1185FE',
    weight: 0.7,
    priority: 15,
    extractUsername: (u) => (seg(u) === 'profile' ? seg(u, 1) : undefined),
    isProfile: (u) => seg(u) === 'profile' && Boolean(seg(u, 1)),
  },
  mastodon: {
    id: 'mastodon',
    label: 'Mastodon',
    domain: 'mastodon.social',
    color: '#6364FF',
    weight: 0.5,
    priority: 16,
    extractUsername: (u) => {
      const s = seg(u);
      return s?.startsWith('@') ? s.slice(1) : undefined;
    },
    isProfile: (u) => Boolean(seg(u)?.startsWith('@')) && !['tags', 'statuses', 'media'].includes(seg(u, 1) ?? ''),
  },
  vk: {
    id: 'vk',
    label: 'VK',
    domain: 'vk.com',
    color: '#0077FF',
    weight: 0.5,
    priority: 17,
    extractUsername: (u) =>
      notReserved(u, new Set(['feed', 'video', 'audios', 'im', 'apps', 'away', 'restore', 'login', 'join', 'buglifecycle', 'clip', 'search', 'community', 'groups', 'topic'])),
    isProfile: (u) => {
      const s = seg(u);
      return Boolean(s) && !['feed', 'video', 'audios', 'im', 'apps', 'away', 'restore', 'login', 'join', 'search', 'community', 'groups', 'topic', 'wall', 'albums', 'videos'].includes(s!);
    },
  },
  soundcloud: {
    id: 'soundcloud',
    label: 'SoundCloud',
    domain: 'soundcloud.com',
    color: '#FF5500',
    weight: 0.5,
    priority: 18,
    extractUsername: (u) => {
      const s = seg(u);
      return s && !['discover', 'charts', 'search', 'pages', 'you', 'upload', 'notifications', 'messages', 'terms', 'popular', 'feed', 'settings', 'mobile'].includes(s) ? s : undefined;
    },
    isProfile: (u) => {
      const s = seg(u);
      return Boolean(s) && !['discover', 'charts', 'search', 'pages', 'you', 'upload', 'notifications', 'messages', 'terms', 'popular', 'feed', 'settings', 'mobile'].includes(s!) && !['tracks', 'albums', 'playlists', 'reposts', 'likes', 'followers', 'following', 'sets', 'popular-tracks'].includes(seg(u, 1) ?? '');
    },
  },
  tumblr: {
    id: 'tumblr',
    label: 'Tumblr',
    domain: 'tumblr.com',
    color: '#36465D',
    weight: 0.4,
    priority: 19,
    extractUsername: (u) => {
      const host = u.hostname.toLowerCase();
      if (host.endsWith('.tumblr.com')) return host.slice(0, -'.tumblr.com'.length).replace(/^www\./, '');
      return seg(u) === 'blog' ? seg(u, 1) : undefined;
    },
    isProfile: (u) => {
      const host = u.hostname.toLowerCase();
      if (host.endsWith('.tumblr.com')) return !['www'].includes(host.split('.')[0]);
      return seg(u) === 'blog' && Boolean(seg(u, 1));
    },
  },
  vimeo: {
    id: 'vimeo',
    label: 'Vimeo',
    domain: 'vimeo.com',
    color: '#1AB7EA',
    weight: 0.4,
    priority: 20,
    extractUsername: (u) => {
      const s = seg(u);
      return s && !/^\d+$/.test(s) && !['watch', 'channels', 'categories', 'search', 'upload', 'features', 'solutions', 'pricing', 'blog', 'help'].includes(s) ? s : undefined;
    },
    isProfile: (u) => {
      const s = seg(u);
      return Boolean(s) && !/^\d+$/.test(s!) && !['watch', 'channels', 'categories', 'search', 'upload', 'features', 'solutions', 'pricing', 'blog', 'help'].includes(s!) && !['videos', 'likes', 'followers', 'following', 'albums'].includes(seg(u, 1) ?? '');
    },
  },
  flickr: {
    id: 'flickr',
    label: 'Flickr',
    domain: 'flickr.com',
    color: '#0063DC',
    weight: 0.4,
    priority: 21,
    extractUsername: (u) => (seg(u) === 'people' || seg(u) === 'photos' ? seg(u, 1) : undefined),
    isProfile: (u) => (seg(u) === 'people' ? Boolean(seg(u, 1)) : false),
  },
  dribbble: {
    id: 'dribbble',
    label: 'Dribbble',
    domain: 'dribbble.com',
    color: '#EA4C89',
    weight: 0.4,
    priority: 22,
    extractUsername: (u) =>
      notReserved(u, new Set(['shots', 'tags', 'search', 'jobs', 'about', 'designers', 'signup', 'plans', 'teams', 'stories'])),
    isProfile: (u) => {
      const s = seg(u);
      return Boolean(s) && !['shots', 'tags', 'search', 'jobs', 'about', 'designers', 'signup', 'plans', 'teams', 'stories'].includes(s!);
    },
  },
  behance: {
    id: 'behance',
    label: 'Behance',
    domain: 'behance.net',
    color: '#1769FF',
    weight: 0.4,
    priority: 23,
    extractUsername: (u) => {
      const s = seg(u);
      return s && !['gallery', 'joblist', 'search', 'hire', 'about', 'jobs', 'collections'].includes(s) ? s : undefined;
    },
    isProfile: (u) => {
      const s = seg(u);
      return Boolean(s) && !['gallery', 'joblist', 'search', 'hire', 'about', 'jobs', 'collections'].includes(s!);
    },
  },
  stackoverflow: {
    id: 'stackoverflow',
    label: 'Stack Overflow',
    domain: 'stackoverflow.com',
    color: '#F48024',
    weight: 0.4,
    priority: 24,
    extractUsername: (u) => (seg(u) === 'users' ? seg(u, 2) : undefined),
    isProfile: (u) => seg(u) === 'users' && Boolean(seg(u, 1)) && !['tags', 'answers', 'questions', 'top'].includes(seg(u, 2) ?? ''),
  },
  substack: {
    id: 'substack',
    label: 'Substack',
    domain: 'substack.com',
    color: '#FF6719',
    weight: 0.4,
    priority: 25,
    extractUsername: (u) => {
      const s = seg(u);
      return s?.startsWith('@') ? s.slice(1) : undefined;
    },
    isProfile: (u) => Boolean(seg(u)?.startsWith('@')),
  },
  quora: {
    id: 'quora',
    label: 'Quora',
    domain: 'quora.com',
    color: '#B92B27',
    weight: 0.4,
    priority: 26,
    extractUsername: (u) => (seg(u) === 'profile' ? seg(u, 1) : undefined),
    isProfile: (u) => seg(u) === 'profile' && Boolean(seg(u, 1)),
  },
  aboutme: {
    id: 'aboutme',
    label: 'About.me',
    domain: 'about.me',
    color: '#005A8C',
    weight: 0.4,
    priority: 27,
    extractUsername: (u) => {
      const s = seg(u);
      return s && !['about', 'pricing', 'faq', 'terms', 'privacy'].includes(s) ? s : undefined;
    },
    isProfile: (u) => {
      const s = seg(u);
      return Boolean(s) && !['about', 'pricing', 'faq', 'terms', 'privacy'].includes(s!);
    },
  },
  devto: {
    id: 'devto',
    label: 'DEV',
    domain: 'dev.to',
    color: '#0A0A0A',
    weight: 0.4,
    priority: 28,
    extractUsername: (u) => {
      const s = seg(u);
      return s && !['t', 'top', 'search', 'about', 'faq', 'settings', 'enter', 'readinglist', 'notifications'].includes(s) ? s : undefined;
    },
    isProfile: (u) => {
      const s = seg(u);
      return Boolean(s) && !['t', 'top', 'search', 'about', 'faq', 'settings', 'enter', 'readinglist', 'notifications'].includes(s!);
    },
  },
  steam: {
    id: 'steam',
    label: 'Steam',
    domain: 'steamcommunity.com',
    color: '#171A21',
    weight: 0.4,
    priority: 29,
    extractUsername: (u) => (seg(u) === 'id' || seg(u) === 'profiles' ? seg(u, 1) : undefined),
    isProfile: (u) => (seg(u) === 'id' || seg(u) === 'profiles') && Boolean(seg(u, 1)),
  },
  lastfm: {
    id: 'lastfm',
    label: 'Last.fm',
    domain: 'last.fm',
    color: '#D51007',
    weight: 0.4,
    priority: 30,
    extractUsername: (u) => (seg(u) === 'user' ? seg(u, 1) : undefined),
    isProfile: (u) => seg(u) === 'user' && Boolean(seg(u, 1)),
  },
  goodreads: {
    id: 'goodreads',
    label: 'Goodreads',
    domain: 'goodreads.com',
    color: '#382110',
    weight: 0.4,
    priority: 31,
    extractUsername: (u) => (seg(u) === 'user' && seg(u, 1) === 'show' ? seg(u, 2) : undefined),
    isProfile: (u) => seg(u) === 'user' && seg(u, 1) === 'show' && Boolean(seg(u, 2)),
  },
  letterboxd: {
    id: 'letterboxd',
    label: 'Letterboxd',
    domain: 'letterboxd.com',
    color: '#00E054',
    weight: 0.4,
    priority: 32,
    extractUsername: (u) => {
      const s = seg(u);
      return s && !['film', 'films', 'director', 'actor', 'writer', 'list', 'lists', 'search', 'about', 'journal', 'news', 'popular', 'genre', 'studio', 'season', 'year'].includes(s) ? s : undefined;
    },
    isProfile: (u) => {
      const s = seg(u);
      return Boolean(s) && !seg(u, 1) && !['film', 'films', 'director', 'actor', 'writer', 'list', 'lists', 'search', 'about', 'journal', 'news', 'popular', 'genre', 'studio', 'season', 'year'].includes(s!);
    },
  },
  keybase: {
    id: 'keybase',
    label: 'Keybase',
    domain: 'keybase.io',
    color: '#FF6F00',
    weight: 0.4,
    priority: 33,
    extractUsername: (u) => {
      const s = seg(u);
      return s && !['download', 'teams', 'docs', 'blog', 'api', 'terms', 'privacy'].includes(s) ? s : undefined;
    },
    isProfile: (u) => {
      const s = seg(u);
      return Boolean(s) && !seg(u, 1) && !['download', 'teams', 'docs', 'blog', 'api', 'terms', 'privacy'].includes(s!);
    },
  },
  xing: {
    id: 'xing',
    label: 'Xing',
    domain: 'xing.com',
    color: '#006567',
    weight: 0.4,
    priority: 34,
    extractUsername: (u) => (seg(u) === 'profile' ? seg(u, 1) : undefined),
    isProfile: (u) => seg(u) === 'profile' && Boolean(seg(u, 1)),
  },
};

export const PLATFORM_LIST: PlatformDef[] =
  Object.values(PLATFORMS).sort((a, b) => a.priority - b.priority);
