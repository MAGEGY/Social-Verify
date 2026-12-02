import { runVerification } from '@/lib/search';
import { cacheGet, cacheSet, clientIp, rateLimit } from '@/lib/guard';
import type { SearchInput, VerificationReport } from '@/lib/types';

export const maxDuration = 60;

const EMAIL_RE = /^[^\s@"]+@[^\s@"]+\.[^\s@"]+$/;

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
  const input: SearchInput = {
    name: str(body.name),
    phone: str(body.phone),
    email: str(body.email)?.toLowerCase(),
    username: str(body.username),
  };

  if (!input.name && !input.phone && !input.email && !input.username) {
    return Response.json(
      { error: 'Enter at least one of: name, email, phone, or username / profile link' },
      { status: 400 },
    );
  }
  if (input.name && input.name.length > 120) return Response.json({ error: 'Name is too long' }, { status: 400 });
  if (input.email && !EMAIL_RE.test(input.email)) return Response.json({ error: 'Email looks invalid' }, { status: 400 });
  if (input.phone && input.phone.replace(/\D/g, '').length < 7) {
    return Response.json({ error: 'Phone number needs at least 7 digits' }, { status: 400 });
  }
  if (input.username && input.username.length > 300) {
    return Response.json({ error: 'Username / profile link is too long' }, { status: 400 });
  }

  const cacheKey = JSON.stringify([input.name?.toLowerCase(), input.phone, input.email, input.username?.toLowerCase()]);
  const cached = cacheGet<VerificationReport>(cacheKey);
  if (cached) return Response.json(cached, { headers: { 'X-Cache': 'HIT' } });

  const limit = rateLimit(clientIp(req));
  if (!limit.ok) {
    return Response.json(
      { error: `Too many searches. Try again in ${Math.ceil(limit.retryAfter / 60)} min.` },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
    );
  }

  try {
    const report = await runVerification(input);
    cacheSet(cacheKey, report);
    return Response.json(report);
  } catch (e) {
    console.error('verification failed', e);
    return Response.json({ error: 'Search failed. Please try again.' }, { status: 500 });
  }
}
