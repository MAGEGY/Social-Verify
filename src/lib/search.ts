import { parsePhoneNumberFromString } from 'libphonenumber-js/max';
import { PLATFORM_LIST, PLATFORMS } from './platforms';
import { getProviders, type ImageResult } from './providers';
import {
  blueskyByHandle,
  blueskyByName,
  githubByEmail,
  githubByHandle,
  githubByName,
  gravatarByEmail,
  mergeDirect,
  type Collected,
  type DirectOutput,
} from './direct';
import {
  compactHandle,
  contactInResult,
  digitsOnly,
  identityConfidence,
  nameTokens,
  normalizeText,
  type IdentityContext,
} from './scoring';
import type {
  IdentityCard,
  MatchVia,
  NormalizedResult,
  PlatformId,
  PlatformMatch,
  SearchInput,
  VerificationReport,
} from './types';

interface PlannedQuery {
  q: string;
  via: MatchVia;
  /** the query is an exact "quoted" match — engine hits can be trusted even when the snippet hides the match */
  exact?: boolean;
}

interface ParsedProfile {
  handle?: string;
  profileUrl?: string;
  platform?: PlatformId;
}

const clean = (s: string) => s.replace(/"/g, '').trim();

export function detectPlatform(url: URL): PlatformId | undefined {
  const host = url.hostname.toLowerCase().replace(/^(www|m|mobile|web)\./, '');
  if (host === 'fb.com' || host === 'fb.me') return 'facebook';
  if (host === 'twitter.com') return 'x';
  for (const p of PLATFORM_LIST) {
    if (p.id === 'pinterest' || p.id === 'threads') {
      if (host.startsWith(`${p.id}.`)) return p.id;
    } else if (host === p.domain || host.endsWith(`.${p.domain}`)) {
      return p.id;
    }
  }
  return undefined;
}

const safeUrl = (u: string): URL | undefined => {
  try {
    return new URL(u);
  } catch {
    return undefined;
  }
};

const PROFILE_URL_RE =
  /^(https?:\/\/)?([\w-]+\.)*(facebook|fb|instagram|x|twitter|linkedin|tiktok|youtube|github|reddit|pinterest|threads)\.(com|net|me)(\/|$)/i;

/** Accepts "johnsmith", "@johnsmith" or a profile link such as "facebook.com/john.smith". */
export function parseProfileInput(raw?: string): ParsedProfile {
  const s = raw?.trim();
  if (!s) return {};
  if (PROFILE_URL_RE.test(s)) {
    const url = safeUrl(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    const platform = url && detectPlatform(url);
    if (url && platform) {
      url.hash = '';
      return { platform, profileUrl: url.toString(), handle: PLATFORMS[platform].extractUsername(url) };
    }
  }
  const handle = s.replace(/^@/, '').replace(/\s+/g, '');
  return handle ? { handle } : {};
}

const GENERIC_EMAIL_LOCALS = new Set([
  'info', 'contact', 'admin', 'support', 'sales', 'hello', 'mail', 'office', 'team', 'noreply', 'no-reply',
]);

function emailHandle(email?: string): string | undefined {
  const local = email?.split('@')[0]?.toLowerCase();
  if (!local || local.length < 5 || GENERIC_EMAIL_LOCALS.has(local) || !/[a-z]/.test(local)) return undefined;
  return local;
}

/** normalize 00 / 011 international dialing prefixes to the + form */
function toE164ish(raw: string, d: string): string | undefined {
  if (raw.startsWith('+')) return raw;
  if (/^00\d{9,}$/.test(d)) return `+${d.slice(2)}`; // 00 international prefix (most of the world)
  if (/^011\d{9,}$/.test(d)) return `+${d.slice(3)}`; // 011 international prefix (US/Canada)
  return undefined;
}

export function phoneVariants(phone: string): string[] {
  const raw = clean(phone);
  const out = new Set<string>();
  const add = (v?: string) => {
    if (v && digitsOnly(v).length >= 7) out.add(v);
  };
  // however the user typed it
  add(raw);
  const d = digitsOnly(raw);
  add(raw.startsWith('+') ? `+${d}` : d);
  // the many ways people actually publish a number: international spaced,
  // national format with trunk prefix, bare national digits…
  const e164ish = toE164ish(raw, d);
  const parsed =
    (e164ish ? parsePhoneNumberFromString(e164ish) : undefined) ??
    parsePhoneNumberFromString(raw) ??
    (raw.startsWith('+') ? undefined : parsePhoneNumberFromString(`+${d}`));
  if (parsed?.isValid()) {
    add(parsed.number); // +966541198180
    add(parsed.formatInternational()); // +966 54 119 8180
    add(parsed.formatNational()); // 054 119 8180
    add(parsed.nationalNumber); // 541198180
    add(parsed.formatNational().replace(/[^\d]/g, '')); // 0541198180
  }
  return [...out].slice(0, 7);
}

/** country/type facts about the input phone, for the report header */
export function phoneInfo(phone?: string): { country?: string; type?: string } | undefined {
  if (!phone) return undefined;
  const raw = clean(phone);
  const d = digitsOnly(raw);
  const e164ish = toE164ish(raw, d);
  const parsed =
    (e164ish ? parsePhoneNumberFromString(e164ish) : undefined) ??
    parsePhoneNumberFromString(raw) ??
    (raw.startsWith('+') ? undefined : parsePhoneNumberFromString(`+${d}`));
  if (!parsed?.isValid()) return undefined;
  return { country: parsed.country, type: parsed.getType()?.toLowerCase().replace(/_/g, ' ') };
}

const NAME_STOP =
  /\b(log ?in|sign ?up|facebook|instagram|linkedin|tiktok|youtube|github|reddit|pinterest|threads|twitter|profile|home|official|page|videos|photos|posts|contact|about)\b/i;
const NAME_WORD = new RegExp("^\\p{L}[\\p{L}'.-]*$", 'u');

/** Pull a person-like name out of a result title, e.g. "John Smith - Facebook" -> "John Smith". */
export function candidateName(title: string): string | undefined {
  const t = (title.split(/\s+[-|·•–—/]\s+|\s+\(|\s+on\s+|'s\s/)[0] ?? '').replace(/^@/, '').trim();
  if (!t || t.length > 40 || NAME_STOP.test(t)) return undefined;
  const words = t.split(/\s+/);
  if (words.length < 2 || words.length > 4 || !words.every((w) => NAME_WORD.test(w))) return undefined;
  // people's names are capitalized in page titles; all-lowercase latin strings are
  // almost always businesses, spam directories or keyword junk ("bank of america …")
  if (/[a-z]/.test(t) && !/[A-Z]/.test(t)) return undefined;
  return t;
}

function inferName(items: Collected[], cards: IdentityCard[], input?: SearchInput, handle?: string, phoneDigits?: string[]): string | undefined {
  const counts = new Map<string, { name: string; n: number }>();
  const add = (name: string | undefined, weight: number) => {
    if (!name) return;
    const key = normalizeText(name);
    const entry = counts.get(key) ?? { name, n: 0 };
    entry.n += weight;
    counts.set(key, entry);
  };
  const wanted = handle?.toLowerCase();
  for (const c of cards) add(candidateName(c.name), 4);
  for (const c of items) {
    const url = safeUrl(c.raw.url);
    if (!url) continue;
    if (detectPlatform(url)) {
      // a profile carrying the exact handle the user searched is strong corroboration
      const uname = PLATFORMS[detectPlatform(url)!].extractUsername(url)?.toLowerCase();
      const strong = c.via === 'profile' || c.verified || (Boolean(wanted) && uname === wanted);
      add(candidateName(c.raw.title), strong ? 3 : 1.5);
    } else if (input && (c.via === 'phone' || c.via === 'email')) {
      // directory / classifieds hits live off-platform — only trust the title when
      // the searched contact detail actually appears in the result text
      const probe = { title: c.raw.title, snippet: c.raw.snippet ?? '', url: c.raw.url } as unknown as Parameters<typeof contactInResult>[0];
      const hit = contactInResult(probe, { phone: input.phone, email: input.email, phoneDigits });      if (hit.phone || hit.email) add(candidateName(c.raw.title), 2);
    }
  }
  // don't pivot the whole search on a single weak mention: a wrong inferred name
  // produces confident-looking matches for the wrong person — worse than no answer.
  // weight 3+ means a verified/first-party hit, a user-supplied profile, or
  // corroboration from at least two independent sources.
  const best = [...counts.values()].sort((a, b) => b.n - a.n)[0];
  return best && best.n >= 3 ? best.name : undefined;
}

function pivotQueries(input: SearchInput, profile: ParsedProfile, handle?: string): PlannedQuery[] {
  const qs: PlannedQuery[] = [];
  if (input.email) {
    const e = clean(input.email);
    qs.push({ q: `"${e}"`, via: 'email' }, { q: `"${e}" site:facebook.com`, via: 'email' });
  }
  if (input.phone) {
    const variants = phoneVariants(input.phone);
    for (const v of variants) qs.push({ q: `"${v}"`, via: 'phone', exact: true });
    // unquoted passes: search engines tokenize digit groups, so these survive
    // dashes/spaces written differently than our quoted variants. They also
    // return pure noise — kept only because a hit can still carry the digits,
    // which is checked before anything is shown.
    for (const v of variants.slice(0, 2)) qs.push({ q: v, via: 'phone' });
    // facebook keeps phone numbers out of search indexing, but business pages
    // and posts sometimes still carry them — use the most common written form
    qs.push({ q: `"${variants[1] ?? variants[0] ?? clean(input.phone)}" site:facebook.com`, via: 'phone', exact: true });
  }
  if (handle) {
    const targets = PLATFORM_LIST.filter((p) => p.id !== profile.platform && p.id !== 'github').slice(
      0,
      profile.handle ? 5 : 3,
    );
    for (const p of targets) qs.push({ q: `"${clean(handle)}" site:${p.domain}`, via: 'username' });
  }
  return qs;
}

function nameQueries(name: string, skip: Set<PlatformId>): PlannedQuery[] {
  const n = clean(name);
  const qs: PlannedQuery[] = PLATFORM_LIST.filter((p) => !skip.has(p.id)).map((p) => ({
    q: `"${n}" site:${p.domain}`,
    via: 'name' as const,
  }));
  // Facebook hides personal profiles behind login walls, but its public people
  // directory (facebook.com/public/…) is indexed and lists profile links
  if (!skip.has('facebook')) qs.push({ q: `"${n}" site:facebook.com/public`, via: 'name' });
  return qs;
}

function maxQueries(): number {
  const max = Number(process.env.MAX_QUERIES ?? 40);
  return Number.isFinite(max) && max > 0 ? max : 20;
}

function metaContent(html: string, key: string): string | undefined {
  const k = key.replace(':', '\\:');
  const m =
    html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${k}["'][^>]*content=["']([^"']+)["']`, 'i')) ??
    html.match(new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${k}["']`, 'i'));
  return m?.[1]?.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;|&#x27;/g, "'");
}

async function fetchOgMeta(url: string): Promise<{ title?: string; image?: string; description?: string }> {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; SocialVerify/1.0; link-preview)',
        Accept: 'text/html',
      },
      signal: AbortSignal.timeout(6000),
      redirect: 'follow',
    });
    if (!res.ok || !(res.headers.get('content-type') ?? '').includes('text/html')) return {};
    const html = (await res.text()).slice(0, 300000);
    return {
      title: metaContent(html, 'og:title'),
      image: metaContent(html, 'og:image') ?? metaContent(html, 'twitter:image'),
      description: metaContent(html, 'og:description'),
    };
  } catch {
    return {};
  }
}

export function isWebSearchConfigured(): boolean {
  return getProviders().length > 0;
}

export async function runVerification(input: SearchInput): Promise<VerificationReport> {
  const provs = getProviders();
  const profile = parseProfileInput(input.username);
  const handle = profile.handle ?? emailHandle(input.email);
  // full-length digit forms of the phone for honest contact matching
  // (e164 and national-with-trunk only — short forms collide with amounts, IDs, postal codes)
  const phoneDigits = input.phone
    ? [...new Set(phoneVariants(input.phone).map(digitsOnly))].filter((v) => v.length >= 10)
    : [];
  const budget = maxQueries();
  const collected: Collected[] = [];
  const cards: IdentityCard[] = [];
  const providersUsed = new Set<string>();
  let used = 0;

  const runQueries = async (qs: PlannedQuery[]) => {
    if (!provs.length) return;
    const batch = qs.slice(0, Math.max(0, budget - used));
    const offset = used;
    used += batch.length;
    const settled = await Promise.all(
      batch.map((q, i) => {
        const provider = provs[(offset + i) % provs.length];
        return provider.search(q.q).then(
          (results) => {
            providersUsed.add(provider.id);
            return results.map((raw): Collected => ({ raw, via: q.via, provider: provider.id, exact: q.exact }));
          },
          (e: unknown) => {
            console.warn(`[${provider.id}] query failed:`, e instanceof Error ? e.message : e);
            return [] as Collected[];
          },
        );
      }),
    );
    collected.push(...settled.flat());
  };

  const absorb = (out: DirectOutput) => {
    for (const it of out.items) providersUsed.add(it.provider);
    for (const c of out.cards) providersUsed.add(c.source === 'GitHub' ? 'github-api' : c.source.toLowerCase());
    collected.push(...out.items);
    cards.push(...out.cards);
  };

  // Phase 0: a profile link supplied by the user is an anchor
  if (profile.profileUrl && profile.platform) {
    const meta = await fetchOgMeta(profile.profileUrl);
    const label = PLATFORMS[profile.platform].label;
    collected.push({
      raw: {
        url: profile.profileUrl,
        title: meta.title && candidateName(meta.title) ? meta.title : `${handle ? `@${handle}` : 'Profile'} on ${label}`,
        snippet: meta.description ?? `${label} profile link provided in the search.`,
        thumbnail: meta.image,
      },
      via: 'profile',
      provider: 'direct',
    });
  }

  // Phase 1: pivot on email / phone / handle — web search + first-party APIs in parallel
  const [, ...direct1] = await Promise.all([
    runQueries(pivotQueries(input, profile, handle)),
    input.email ? gravatarByEmail(input.email) : undefined,
    input.email ? githubByEmail(input.email) : undefined,
    handle ? githubByHandle(handle, Boolean(profile.handle)) : undefined,
    handle ? blueskyByHandle(handle) : undefined,
  ]);
  absorb(mergeDirect(direct1.filter((d): d is DirectOutput => Boolean(d))));

  // Phase 2: expand across every platform by name (given or inferred)
  const inferredName = input.name ? undefined : inferName(collected, cards, input, handle, phoneDigits);
  const effectiveName = input.name ?? inferredName;
  let images: ImageResult[] = [];
  if (effectiveName) {
    const imageProvider = provs.find((p) => p.searchImages);
    const imageQuery = `"${clean(effectiveName)}" (site:facebook.com OR site:instagram.com OR site:linkedin.com OR site:x.com)`;
    const wantImages = imageProvider && used < budget;
    if (wantImages) used++;
    const [, ghName, bskyName, imgs] = await Promise.all([
      runQueries(nameQueries(effectiveName, new Set(['github']))),
      collected.some((c) => c.provider === 'github-api') ? undefined : githubByName(effectiveName),
      collected.some((c) => c.provider === 'bluesky-api') ? undefined : blueskyByName(effectiveName),
      wantImages
        ? imageProvider!.searchImages!(imageQuery).catch((e: unknown) => {
            console.warn('[images] failed:', e instanceof Error ? e.message : e);
            return [] as ImageResult[];
          })
        : undefined,
    ]);
    if (ghName) absorb(ghName);
    if (bskyName) absorb(bskyName);
    images = imgs ?? [];
  }

  const ctx: IdentityContext = { name: effectiveName, username: handle, email: input.email, phone: input.phone, phoneDigits };
  const byPlatform = new Map<PlatformId, NormalizedResult[]>();
  const seenUrls = new Set<string>();
  const usernames: Partial<Record<PlatformId, string>> = {};
  const mentions: VerificationReport['mentions'] = [];
  let phoneFound = false;
  let emailFound = false;
  let verifiedLinks = 0;

  for (const c of collected) {
    const url = c.raw.url ? safeUrl(c.raw.url) : undefined;
    if (!url) continue;
    const dedupeKey = normalizeText(`${url.host.replace(/^(www|m)\./, '')}${url.pathname.replace(/\/$/, '')}${url.search}`).replace(/[^a-z0-9]/g, '');
    if (seenUrls.has(dedupeKey)) continue;
    seenUrls.add(dedupeKey);
    const platform = detectPlatform(url);
    if (!platform) {
      // off-platform pages (directories, classifieds, PDFs) don't count as
      // social matches, but when the searched contact detail really appears
      // they are worth showing as references
      if (c.via === 'phone' || c.via === 'email') {
        const probe = { title: c.raw.title, snippet: c.raw.snippet ?? '', url: c.raw.url } as unknown as Parameters<typeof contactInResult>[0];
        const hit = contactInResult(probe, { phone: input.phone, email: input.email, phoneDigits });
        if ((hit.phone || hit.email) && mentions.length < 8) {
          if (hit.phone) phoneFound = true;
          if (hit.email) emailFound = true;
          mentions.push({ url: c.raw.url, title: c.raw.title || c.raw.url, snippet: c.raw.snippet ?? '', provider: c.provider, via: c.via });
        }
      }
      continue;
    }
    const nr: NormalizedResult = {
      platform,
      url: c.raw.url,
      title: c.raw.title || c.raw.url,
      snippet: c.raw.snippet ?? '',
      thumbnail: c.raw.thumbnail,
      username: PLATFORMS[platform].extractUsername(url),
      confidence: 0,
      provider: c.provider,
      via: c.via,
      viaExact: c.exact,
      verified: Boolean(c.verified),
    };
    nr.confidence = identityConfidence(nr, ctx, c.via);
    // posts, videos, pins and boards *mentioning* the person are not their profile —
    // they still count weakly, but rarely enough to register as a platform match
    if (!c.verified && c.via !== 'profile' && !PLATFORMS[platform].isProfile(url)) nr.confidence *= 0.45;
    if (c.verified) nr.confidence = Math.max(nr.confidence, 0.95);
    if (nr.confidence < 0.4) continue;
    const contact = contactInResult(nr, ctx);
    if (contact.phone) phoneFound = true;
    if (contact.email || (c.verified && c.via === 'email')) emailFound = true;
    if (c.verified) verifiedLinks++;
    if (nr.username && !usernames[platform]) usernames[platform] = nr.username;
    const list = byPlatform.get(platform) ?? [];
    list.push(nr);
    byPlatform.set(platform, list);
  }

  const matches: PlatformMatch[] = [...byPlatform.entries()]
    .map(([platform, results]) => {
      results.sort((a, b) => Number(b.verified) - Number(a.verified) || b.confidence - a.confidence);
      const top = results.slice(0, 8);
      return { platform, results: top, bestConfidence: Math.max(...top.map((r) => r.confidence)) };
    })
    .sort((a, b) => b.bestConfidence - a.bestConfidence);

  // og:image enrichment for strong results without a thumbnail
  if (process.env.ENRICH_OG_IMAGES !== '0') {
    const need = matches
      .flatMap((m) => m.results)
      .filter((r) => !r.thumbnail && r.confidence >= 0.7)
      .slice(0, 6);
    await Promise.all(
      need.map(async (r) => {
        const { image } = await fetchOgMeta(r.url);
        if (image) r.thumbnail = image;
      }),
    );
  }

  // cross-platform handle consistency
  const handleCounts = new Map<string, number>();
  for (const u of Object.values(usernames)) {
    const k = u ? compactHandle(u) : '';
    if (k) handleCounts.set(k, (handleCounts.get(k) ?? 0) + 1);
  }
  const inputHandle = handle ? compactHandle(handle) : '';
  const maxShared = Math.max(0, ...handleCounts.values());
  const inputHandleHits = inputHandle ? (handleCounts.get(inputHandle) ?? 0) : 0;
  const usernameConsistent = maxShared >= 2 || inputHandleHits >= 2;
  const sharedCount = Math.max(maxShared, inputHandleHits);

  // ---- score (100) ----
  const coverageRaw = matches.reduce((sum, m) => sum + PLATFORMS[m.platform].weight, 0);
  const coverage = Math.min(1, coverageRaw / 6) * 35;

  const topConfs = matches.map((m) => m.bestConfidence).sort((a, b) => b - a).slice(0, 3);
  const avgConf = topConfs.length ? topConfs.reduce((a, b) => a + b, 0) / topConfs.length : 0;
  const consistencyScore = avgConf * 25;

  const verifiedScore = Math.min(1, verifiedLinks / 2) * 15;

  const contactProvided = [Boolean(input.phone), Boolean(input.email)].filter(Boolean).length;
  const contactHits = [input.phone && phoneFound, input.email && emailFound].filter(Boolean).length;
  const contactScore = contactProvided ? (contactHits / contactProvided) * 15 : 0;

  const handleScore = usernameConsistent ? 10 : 0;
  const score = Math.round(Math.min(100, coverage + consistencyScore + verifiedScore + contactScore + handleScore));
  const grade = score >= 75 ? 'high' : score >= 50 ? 'medium' : score >= 25 ? 'low' : 'none';

  // ---- photos: first-party avatars, then matched thumbnails, then image search hits ----
  const photos: VerificationReport['photos'] = [];
  const seenPhotos = new Set<string>();
  const addPhoto = (url: string | undefined, source: string, link?: string) => {
    if (!url || seenPhotos.has(url) || photos.length >= 12 || !/^https:\/\//i.test(url)) return;
    seenPhotos.add(url);
    photos.push({ url, source, link });
  };
  for (const c of cards) addPhoto(c.avatar, c.source, c.url);
  for (const m of matches) for (const r of m.results) if (r.confidence >= 0.7) addPhoto(r.thumbnail, PLATFORMS[m.platform].label, r.url);
  if (effectiveName) {
    const toks = nameTokens(effectiveName);
    for (const img of images) {
      const link = safeUrl(img.link);
      const platform = link && detectPlatform(link);
      const hay = normalizeText(img.title);
      if (platform && toks.length && toks.every((t) => hay.includes(t))) {
        addPhoto(img.thumbnailUrl ?? img.imageUrl, PLATFORMS[platform].label, img.link);
      }
    }
  }

  const subjectName =
    effectiveName ??
    (handle
      ? `@${handle}`
      : input.email ?? input.phone ?? (profile.platform ? `${PLATFORMS[profile.platform].label} profile` : 'Unknown'));

  return {
    query: input,
    subject: {
      name: subjectName,
      nameSource: input.name ? 'input' : inferredName ? 'inferred' : 'identifier',
      handle,
      avatar: cards.find((c) => c.avatar)?.avatar ?? photos[0]?.url,
    },
    score,
    grade,
    breakdown: [
      {
        label: 'Platform coverage',
        value: Math.round(coverage),
        max: 35,
        detail: `${matches.length} platform${matches.length === 1 ? '' : 's'} matched`,
      },
      {
        label: 'Identity consistency',
        value: Math.round(consistencyScore),
        max: 25,
        detail: topConfs.length
          ? `Average match confidence ${(avgConf * 100).toFixed(0)}%${inferredName ? ' (name inferred)' : ''}`
          : 'No confident matches',
      },
      {
        label: 'Verified links',
        value: Math.round(verifiedScore),
        max: 15,
        detail: verifiedLinks
          ? `${verifiedLinks} account${verifiedLinks === 1 ? '' : 's'} confirmed by Gravatar / GitHub`
          : 'No first-party confirmed accounts',
      },
      {
        label: 'Contact signals',
        value: Math.round(contactScore),
        max: 15,
        detail: contactProvided
          ? [phoneFound && input.phone && 'phone found', emailFound && input.email && 'email confirmed']
              .filter(Boolean)
              .join(', ') || 'not visible in public results'
          : 'Add a phone or email to strengthen verification',
      },
      {
        label: 'Cross-platform handle',
        value: handleScore,
        max: 10,
        detail: usernameConsistent
          ? `Same handle on ${sharedCount} platforms`
          : 'No consistent username across platforms',
      },
    ],
    matches,
    mentions,
    cards,
    photos,
    signals: { phoneFound, emailFound, usernameConsistent, verifiedLinks, usernames },
    providersUsed: [...providersUsed],
    webSearch: provs.length > 0,
    phoneInfo: phoneInfo(input.phone),
    queriesUsed: used,
    totalRawResults: collected.length,
    searchedAt: new Date().toISOString(),
  };
}
