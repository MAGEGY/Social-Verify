import { createHash } from 'node:crypto';
import type { ProviderResult } from './providers/types';
import type { IdentityCard, MatchVia } from './types';

/** A result gathered from a search engine or a first-party public API. */
export interface Collected {
  raw: ProviderResult;
  via: MatchVia;
  provider: string;
  /** confirmed by a first-party source (e.g. account linked on its own profile) */
  verified?: boolean;
}

export interface DirectOutput {
  items: Collected[];
  cards: IdentityCard[];
}

const EMPTY: DirectOutput = { items: [], cards: [] };

async function getJson<T>(url: string, headers: Record<string, string> = {}): Promise<T | undefined> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'SocialVerify/1.0', Accept: 'application/json', ...headers },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      if (res.status !== 404) console.warn(`[direct] ${new URL(url).host} ${res.status}`);
      return undefined;
    }
    return (await res.json()) as T;
  } catch (e) {
    console.warn(`[direct] ${new URL(url).host}:`, e instanceof Error ? e.message : e);
    return undefined;
  }
}

/* ------------------------------------------------------------------ Gravatar */

interface GravatarProfile {
  display_name?: string;
  profile_url?: string;
  avatar_url?: string;
  location?: string;
  description?: string;
  job_title?: string;
  company?: string;
  verified_accounts?: { service_label?: string; url?: string; is_hidden?: boolean }[];
}

export async function gravatarByEmail(email: string): Promise<DirectOutput> {
  const hash = createHash('sha256').update(email.trim().toLowerCase()).digest('hex');
  const p = await getJson<GravatarProfile>(`https://api.gravatar.com/v3/profiles/${hash}`);
  if (!p?.display_name) return EMPTY;
  const name = p.display_name;
  const items: Collected[] = (p.verified_accounts ?? [])
    .filter((a) => a.url && !a.is_hidden)
    .map((a) => ({
      raw: {
        url: a.url!,
        title: `${name} - ${a.service_label ?? 'profile'}`,
        snippet: `Account verified on the Gravatar profile registered to ${email}.`,
        thumbnail: p.avatar_url,
      },
      via: 'email' as const,
      provider: 'gravatar',
      verified: true,
    }));
  const bio = [p.job_title, p.company].filter(Boolean).join(' at ') || p.description;
  return {
    items,
    cards: [
      {
        source: 'Gravatar',
        name,
        avatar: p.avatar_url ? `${p.avatar_url}?s=256` : undefined,
        url: p.profile_url,
        location: p.location || undefined,
        bio: bio || undefined,
        linkedVia: 'email',
      },
    ],
  };
}

/* -------------------------------------------------------------------- GitHub */

interface GithubUser {
  login: string;
  name?: string | null;
  html_url: string;
  avatar_url?: string;
  bio?: string | null;
  company?: string | null;
  location?: string | null;
  blog?: string | null;
  twitter_username?: string | null;
  public_repos?: number;
  followers?: number;
}

function githubHeaders(): Record<string, string> {
  const h: Record<string, string> = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  if (process.env.GITHUB_TOKEN) h.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

const ghUser = (login: string) =>
  getJson<GithubUser>(`https://api.github.com/users/${encodeURIComponent(login)}`, githubHeaders());

async function ghSearch(q: string, limit: number): Promise<GithubUser[]> {
  const data = await getJson<{ items?: { login: string }[] }>(
    `https://api.github.com/search/users?q=${encodeURIComponent(q)}&per_page=${limit}`,
    githubHeaders(),
  );
  const logins = (data?.items ?? []).slice(0, limit).map((i) => i.login);
  return (await Promise.all(logins.map(ghUser))).filter((u): u is GithubUser => Boolean(u));
}

/**
 * @param trusted the account is known to belong to the subject (found by email or by the handle the user gave).
 * The profile itself only counts as a verified link when matched by email; accounts the owner linked
 * on a trusted profile always count.
 */
function githubToOutput(u: GithubUser, via: MatchVia, trusted: boolean): DirectOutput {
  const display = u.name || u.login;
  const snippet = [
    u.bio,
    u.company && `Works at ${u.company}`,
    u.location && `Location: ${u.location}`,
    `${u.public_repos ?? 0} public repositories · ${u.followers ?? 0} followers`,
  ]
    .filter(Boolean)
    .join(' · ');
  const items: Collected[] = [
    {
      raw: { url: u.html_url, title: `${display} (${u.login}) · GitHub`, snippet, thumbnail: u.avatar_url },
      via,
      provider: 'github-api',
      verified: trusted && via === 'email',
    },
  ];
  // accounts the person linked on their own GitHub profile
  const linked = [
    u.twitter_username && `https://x.com/${u.twitter_username}`,
    u.blog && /^(https?:\/\/)?([\w-]+\.)*(facebook|instagram|linkedin|x|twitter|tiktok|youtube|threads)\.(com|net)\//i.test(u.blog)
      ? (/^https?:\/\//i.test(u.blog) ? u.blog : `https://${u.blog}`)
      : undefined,
  ].filter((x): x is string => Boolean(x));
  for (const url of linked) {
    items.push({
      raw: { url, title: `${display} - linked from GitHub`, snippet: `Linked on the GitHub profile of ${u.login}.`, thumbnail: u.avatar_url },
      via,
      provider: 'github-api',
      verified: trusted,
    });
  }
  return {
    items,
    cards: trusted
      ? [
          {
            source: 'GitHub',
            name: display,
            avatar: u.avatar_url,
            url: u.html_url,
            location: u.location || undefined,
            bio: u.bio || u.company || undefined,
            linkedVia: via,
          },
        ]
      : [],
  };
}

const merge = (outs: DirectOutput[]): DirectOutput => ({
  items: outs.flatMap((o) => o.items),
  cards: outs.flatMap((o) => o.cards),
});

export async function githubByHandle(handle: string, trusted: boolean): Promise<DirectOutput> {
  const u = await ghUser(handle);
  return u ? githubToOutput(u, 'username', trusted) : EMPTY;
}

export async function githubByEmail(email: string): Promise<DirectOutput> {
  const users = await ghSearch(`${email} in:email`, 2);
  return merge(users.map((u) => githubToOutput(u, 'email', true)));
}

export async function githubByName(name: string): Promise<DirectOutput> {
  const users = await ghSearch(`"${name.replace(/"/g, '')}" in:name`, 3);
  return merge(users.map((u) => githubToOutput(u, 'name', false)));
}

export { merge as mergeDirect };
