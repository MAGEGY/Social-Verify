import type { MatchVia, NormalizedResult } from './types';

export type { MatchVia };

export interface IdentityContext {
  name?: string;
  username?: string;
  email?: string;
  phone?: string;
  /** digit-strings of every full written form of the phone (e164, national with trunk) */
  phoneDigits?: string[];
}

export function normalizeText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export const compactHandle = (s: string): string => normalizeText(s).replace(/[^a-z0-9]/g, '');

export function nameTokens(name: string): string[] {
  return normalizeText(name).split(' ').filter((t) => t.length > 1);
}

export function digitsOnly(s: string): string {
  return s.replace(/\D+/g, '');
}

export function phoneInHay(hay: string, phone: string): boolean {
  const p = digitsOnly(phone);
  // only full-length numbers count: a 9-digit national-significant match also
  // hits financial figures, postal codes and IDs — far too collision-prone
  if (p.length < 10) return false;
  return digitsOnly(hay).includes(p);
}

/**
 * Does the searched phone appear in the text? Matches only full written forms:
 * international (+966 59 368 1400 → 966593681400) or national with trunk
 * (0593681400). Trailing-digit heuristics are gone — they matched amounts,
 * postal codes and IDs, producing confident nonsense.
 */
function phoneMatchesHay(hay: string, ctx: IdentityContext): boolean {
  const hayDigits = digitsOnly(hay);
  if (ctx.phoneDigits?.length) return ctx.phoneDigits.some((v) => v.length >= 10 && hayDigits.includes(v));
  return Boolean(ctx.phone) && phoneInHay(hay, ctx.phone!);
}

const resultHay = (r: NormalizedResult) => normalizeText(`${r.title} ${r.snippet} ${r.url}`);

/**
 * How strongly does this result look like it belongs to the searched identity?
 * Works with any anchor: name, handle, email, phone or a user-supplied profile link.
 */
export function identityConfidence(r: NormalizedResult, ctx: IdentityContext, via: MatchVia): number {
  if (via === 'profile') return 1;
  const hay = resultHay(r);
  const compact = hay.replace(/[^a-z0-9]/g, '');
  let base = 0.15;

  if (ctx.name) {
    const nameN = normalizeText(ctx.name);
    if (hay.includes(nameN)) {
      base = 0.92;
    } else {
      const toks = nameTokens(ctx.name);
      const found = toks.filter((t) => hay.includes(t)).length;
      if (toks.length > 0 && found === toks.length) base = 0.72;
      else if (toks.length >= 2 && found >= Math.ceil(toks.length / 2)) base = 0.42;
    }
  }

  const uname = ctx.username ? compactHandle(ctx.username) : '';
  const rUname = r.username ? compactHandle(r.username) : '';
  if (uname) {
    if (rUname && uname === rUname) base = Math.max(base, 0.95);
    else if (uname.length >= 4 && compact.includes(uname)) base = Math.max(base, via === 'username' ? 0.7 : 0.6);
    else if (via === 'username') base = Math.max(base, 0.45);
  }

  // an exact quoted email/phone search hit is a strong signal even if the snippet hides it
  if (via === 'email' && ctx.email) base = Math.max(base, hay.includes(ctx.email.toLowerCase()) ? 0.9 : 0.6);
  if (via === 'phone' && (ctx.phoneDigits?.length || ctx.phone)) {
    if (phoneMatchesHay(hay, ctx)) base = Math.max(base, 0.85);
    // a quoted ("exact") engine hit means the digits are on the page even when the
    // snippet doesn't show them (bios, PDFs) — trust that. An unquoted hit proves
    // nothing: engines fuzzy-match digit groups and return pure noise.
    else if (r.viaExact) base = Math.max(base, 0.6);
  }

  return Math.min(1, base);
}

export function contactInResult(r: NormalizedResult, ctx: IdentityContext): { phone: boolean; email: boolean } {
  const hay = resultHay(r);
  return {
    phone: Boolean(ctx.phoneDigits?.length || ctx.phone) && phoneMatchesHay(hay, ctx),
    email: Boolean(ctx.email) && hay.includes(ctx.email!.toLowerCase()),
  };
}
