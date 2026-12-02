'use client';

import { useEffect, useState } from 'react';
import type { MatchVia, PlatformMatch, VerificationReport } from '@/lib/types';
import { PLATFORMS } from '@/lib/platforms';
import { ScoreRing } from './ScoreRing';
import { PlatformIcon } from './PlatformIcon';

interface Status {
  providers: { id: string; label: string; configured: boolean }[];
  webSearch: boolean;
}

const GRADE_LABELS: Record<VerificationReport['grade'], string> = {
  high: 'High confidence',
  medium: 'Medium confidence',
  low: 'Low confidence',
  none: 'Inconclusive',
};

const GRADE_STYLES: Record<VerificationReport['grade'], string> = {
  high: 'bg-emerald-500/15 text-emerald-400 ring-emerald-500/30',
  medium: 'bg-amber-500/15 text-amber-400 ring-amber-500/30',
  low: 'bg-orange-500/15 text-orange-400 ring-orange-500/30',
  none: 'bg-slate-500/15 text-slate-400 ring-slate-500/30',
};

const VIA_LABELS: Record<MatchVia, string> = {
  name: 'via name',
  username: 'via handle',
  email: 'via email',
  phone: 'via phone',
  profile: 'your link',
};

const inputCls =
  'w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30';

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || '?';
}

function Chip({ children, tone = 'slate' }: { children: React.ReactNode; tone?: 'slate' | 'green' | 'indigo' }) {
  const tones = {
    slate: 'bg-slate-800 text-slate-300 ring-slate-700',
    green: 'bg-emerald-500/10 text-emerald-400 ring-emerald-500/30',
    indigo: 'bg-indigo-500/10 text-indigo-300 ring-indigo-500/30',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${tones[tone]}`}>
      {children}
    </span>
  );
}

function PlatformCard({ match }: { match: PlatformMatch }) {
  const def = PLATFORMS[match.platform];
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
      <header className="flex items-center gap-3 border-b border-slate-800 px-5 py-4">
        <PlatformIcon platform={match.platform} />
        <div className="min-w-0 flex-1">
          <div className="font-semibold text-slate-100">{def.label}</div>
          <div className="text-xs text-slate-500">
            {match.results.length} profile{match.results.length === 1 ? '' : 's'} found
          </div>
        </div>
        <span className="text-sm font-semibold text-indigo-300">
          {Math.round(match.bestConfidence * 100)}% match
        </span>
      </header>
      <ul className="divide-y divide-slate-800/70">
        {match.results.map((r) => (
          <li key={r.url} className="flex gap-4 px-5 py-4">
            {r.thumbnail ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={r.thumbnail}
                alt=""
                loading="lazy"
                className="size-16 shrink-0 rounded-xl bg-slate-800 object-cover"
              />
            ) : (
              <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-slate-800 font-bold text-slate-500">
                {initials(r.title)}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <a
                href={r.url}
                target="_blank"
                rel="noreferrer noopener"
                className="line-clamp-1 font-medium text-slate-100 hover:text-indigo-400"
              >
                {r.title}
              </a>
              <div className="mt-0.5 flex items-center gap-2 text-xs">
                {r.username && <span className="text-indigo-400">@{r.username}</span>}
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-slate-400">
                  {VIA_LABELS[r.via]}
                </span>
                {r.verified && (
                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-400">
                    ✓ verified link
                  </span>
                )}
              </div>
              {r.snippet && <p className="mt-1 line-clamp-2 text-sm text-slate-400">{r.snippet}</p>}
              <div className="mt-2 flex items-center gap-3">
                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-indigo-500"
                    style={{ width: `${Math.round(r.confidence * 100)}%` }}
                  />
                </div>
                <span className="text-xs tabular-nums text-slate-500">
                  {Math.round(r.confidence * 100)}%
                </span>
                <a
                  href={r.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="ml-auto text-xs text-slate-400 hover:text-indigo-400"
                >
                  Open profile ↗
                </a>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ResultsView({ report, onNewSearch }: { report: VerificationReport; onNewSearch: () => void }) {
  return (
    <div className="space-y-6">
      <button
        onClick={onNewSearch}
        className="rounded-lg px-3 py-1.5 text-sm text-slate-400 transition hover:bg-slate-800 hover:text-slate-200"
      >
        ← New search
      </button>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <ScoreRing score={report.score} grade={report.grade} />
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <div className="text-xs uppercase tracking-widest text-slate-500">Verification report</div>
            <div className="mt-1 flex items-center justify-center gap-3 sm:justify-start">
              {report.subject.avatar && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={report.subject.avatar}
                  alt=""
                  className="size-11 shrink-0 rounded-full bg-slate-800 object-cover ring-2 ring-slate-700"
                />
              )}
              <h2 className="truncate text-2xl font-bold text-slate-50">{report.subject.name}</h2>
            </div>
            <div className="mt-1 flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs text-slate-500 sm:justify-start">
              {report.subject.nameSource === 'inferred' && (
                <span className="text-violet-300">name inferred from public profiles</span>
              )}
              {report.query.email && <span>✉ {report.query.email}</span>}
              {report.query.phone && <span>☎ {report.query.phone}</span>}
              {report.subject.handle && <span>@{report.subject.handle}</span>}
            </div>
            <div className="mt-2 flex flex-wrap justify-center gap-2 sm:justify-start">
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ${GRADE_STYLES[report.grade]}`}
              >
                {GRADE_LABELS[report.grade]}
              </span>
              <Chip>{report.matches.length} platforms</Chip>
              {report.signals.phoneFound && <Chip tone="green">✓ phone found</Chip>}
              {report.signals.emailFound && <Chip tone="green">✓ email confirmed</Chip>}
              {report.signals.verifiedLinks > 0 && (
                <Chip tone="green">✓ {report.signals.verifiedLinks} verified link{report.signals.verifiedLinks === 1 ? '' : 's'}</Chip>
              )}
              {report.signals.usernameConsistent && <Chip tone="indigo">✓ consistent handle</Chip>}
            </div>
            {!report.webSearch && (
              <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                Web search is not configured on this server, so only Gravatar and GitHub were checked.
                Facebook, Instagram and other networks need a Serper or Brave API key.
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {report.breakdown.map((b) => (
            <div key={b.label} className="flex items-center gap-3 text-sm">
              <div className="w-36 shrink-0 text-slate-400">{b.label}</div>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                  style={{ width: `${(b.value / b.max) * 100}%` }}
                />
              </div>
              <div className="w-14 shrink-0 text-right tabular-nums text-slate-300">
                {b.value}/{b.max}
              </div>
              <div className="hidden w-60 shrink-0 text-xs text-slate-500 md:block">{b.detail}</div>
            </div>
          ))}
        </div>
      </section>

      {report.cards.length > 0 && (
        <section className="grid gap-3 sm:grid-cols-2">
          {report.cards.map((c, i) => (
            <a
              key={`${c.source}-${c.url ?? i}`}
              href={c.url}
              target="_blank"
              rel="noreferrer noopener"
              className="flex gap-4 rounded-2xl border border-emerald-500/20 bg-slate-900/60 p-4 transition hover:border-emerald-500/40"
            >
              {c.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={c.avatar} alt="" className="size-14 shrink-0 rounded-xl bg-slate-800 object-cover" />
              ) : (
                <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-slate-800 font-bold text-slate-500">
                  {initials(c.name)}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                  {c.source} · linked {VIA_LABELS[c.linkedVia]}
                </div>
                <div className="truncate font-semibold text-slate-100">{c.name}</div>
                {c.location && <div className="truncate text-xs text-slate-400">{c.location}</div>}
                {c.bio && <p className="mt-1 line-clamp-2 text-xs text-slate-500">{c.bio}</p>}
              </div>
            </a>
          ))}
        </section>
      )}

      {report.photos.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <h3 className="mb-3 text-sm font-semibold text-slate-300">Photos from public profiles</h3>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {report.photos.map((p, i) => (
              <a
                key={`${p.url}-${i}`}
                href={p.link ?? p.url}
                target="_blank"
                rel="noreferrer noopener"
                className="shrink-0"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.url}
                  alt={p.source}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="size-24 rounded-xl bg-slate-800 object-cover"
                  onError={(e) => ((e.currentTarget.parentElement as HTMLElement).style.display = 'none')}
                />
                <div className="mt-1 text-center text-[10px] text-slate-500">{p.source}</div>
              </a>
            ))}
          </div>
        </section>
      )}

      {report.matches.length > 0 ? (
        <div className="space-y-4">
          {report.matches.map((m) => (
            <PlatformCard key={m.platform} match={m} />
          ))}
        </div>
      ) : (
        <section className="rounded-2xl border border-dashed border-slate-700 p-10 text-center text-slate-400">
          No public matches found. Try another identifier — a full name, email, phone number,
          or a Facebook / Instagram profile link.
        </section>
      )}

      <p className="text-center text-xs text-slate-600">
        {report.totalRawResults} raw results · {report.queriesUsed} web queries · sources:{' '}
        {report.providersUsed.join(', ') || 'none'} ·{' '}
        {new Date(report.searchedAt).toLocaleString()}
      </p>
    </div>
  );
}

export default function VerifyApp() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<VerificationReport | null>(null);
  const [status, setStatus] = useState<Status | null>(null);

  useEffect(() => {
    fetch('/api/status')
      .then((r) => r.json())
      .then(setStatus)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!loading) return;
    const t = setInterval(() => setStage((s) => Math.min(s + 1, 2)), 1800);
    return () => clearInterval(t);
  }, [loading]);

  const hasAny = [name, phone, email, username].some((v) => v.trim());

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!hasAny || loading) return;
    setStage(0);
    setLoading(true);
    setError(null);
    setReport(null);
    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, email, username }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Search failed');
      setReport(data as VerificationReport);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  }

  if (report) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-10">
        <ResultsView report={report} onNewSearch={() => setReport(null)} />
      </main>
    );
  }

  const stageMsgs = ['Querying search providers…', 'Collecting public profiles…', 'Scoring cross-platform matches…'];

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-16">
      <div className="text-center">
        <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-2xl font-black text-white shadow-lg shadow-indigo-500/30">
          SV
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-50">Social Verify</h1>
        <p className="mt-2 text-sm text-slate-400">
          Cross-platform identity verification. Start from any one detail — name, email, phone or
          a Facebook / Instagram profile — we scan public profiles across major social networks
          and score how strongly they match.
        </p>
      </div>

      {loading ? (
        <div className="mt-10 rounded-2xl border border-slate-800 bg-slate-900/60 p-10 text-center">
          <div className="mx-auto size-10 animate-spin rounded-full border-2 border-slate-700 border-t-indigo-500" />
          <p className="mt-4 text-sm text-slate-300">{stageMsgs[stage]}</p>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-10 space-y-4">
          <p className="text-center text-xs text-slate-500">
            Fill in <span className="text-indigo-300">any one</span> field — each extra detail raises the score.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="name" className="mb-1.5 block text-sm text-slate-400">
                Full name
              </label>
              <input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="First and last name"
                className={inputCls}
                autoComplete="off"
              />
            </div>
            <div>
              <label htmlFor="username" className="mb-1.5 block text-sm text-slate-400">
                Facebook / social profile or username
              </label>
              <input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Profile link or @username"
                className={inputCls}
                autoComplete="off"
              />
            </div>
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm text-slate-400">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className={inputCls}
                autoComplete="off"
              />
            </div>
            <div>
              <label htmlFor="phone" className="mb-1.5 block text-sm text-slate-400">
                Phone
              </label>
              <input
                id="phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="With country code"
                className={inputCls}
                autoComplete="off"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={!hasAny}
            className="w-full rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 py-3 font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Verify identity
          </button>

          {status && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {status.providers.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-800/80 px-2.5 py-1 text-xs text-slate-400 ring-1 ring-slate-700"
                >
                  <span
                    className={`size-1.5 rounded-full ${p.configured ? 'bg-emerald-400' : 'bg-slate-600'}`}
                  />
                  {p.label}
                </span>
              ))}
              {!status.webSearch && (
                <span className="rounded-full bg-amber-500/10 px-2.5 py-1 text-xs text-amber-300 ring-1 ring-amber-500/30">
                  Web search offline — Gravatar &amp; GitHub only
                </span>
              )}
            </div>
          )}

          <p className="text-center text-xs text-slate-600">
            Uses public search results and public profile APIs only — no private content, no logins.
          </p>
        </form>
      )}
    </main>
  );
}
