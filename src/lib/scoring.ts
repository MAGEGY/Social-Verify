import type { MatchVia, NormalizedResult } from './types';

export type { MatchVia };

export interface IdentityContext {
  name?: string;
  username?: string;
  email?: string;
  phone?: string;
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
  if (p.length < 7) return false;
  const hayDigits = digitsOnly(hay);
  if (hayDigits.includes(p)) return true;
  // compare on trailing significant digits so the national (0100…) and
  // international (+20 100…) written forms of the same line match each other
  for (const len of [10, 9, 8]) {
    if (p.length > len && hayDigits.includes(p.slice(-len))) return true;
  }
  return false;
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
  if (via === 'phone' && ctx.phone) {
    if (phoneInHay(hay, ctx.phone)) base = Math.max(base, 0.85);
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
    phone: Boolean(ctx.phone) && phoneInHay(hay, ctx.phone!),
    email: Boolean(ctx.email) && hay.includes(ctx.email!.toLowerCase()),
  };
}
