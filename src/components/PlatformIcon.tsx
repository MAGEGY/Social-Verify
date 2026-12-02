import type { PlatformId } from '@/lib/types';

interface Glyph {
  bg: string;
  text?: string;
  svg?: React.ReactNode;
}

const GLYPHS: Record<PlatformId, Glyph> = {
  facebook: {
    bg: '#1877F2',
    text: 'f',
  },
  instagram: {
    bg: '#E4405F',
    svg: (
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="white" strokeWidth="2">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="1.3" fill="white" stroke="none" />
      </svg>
    ),
  },
  x: {
    bg: '#000000',
    svg: (
      <svg viewBox="0 0 24 24" className="size-4" stroke="white" strokeWidth="2.5" strokeLinecap="round">
        <line x1="5" y1="4" x2="19" y2="20" />
        <line x1="19" y1="4" x2="5" y2="20" />
      </svg>
    ),
  },
  linkedin: {
    bg: '#0A66C2',
    text: 'in',
  },
  tiktok: {
    bg: '#000000',
    text: '♪',
  },
  youtube: {
    bg: '#FF0000',
    svg: (
      <svg viewBox="0 0 24 24" className="size-5">
        <rect x="2.5" y="6" width="19" height="12" rx="3.5" fill="white" />
        <path d="M10.5 9.5v5l4.5-2.5z" fill="#FF0000" />
      </svg>
    ),
  },
  github: {
    bg: '#24292F',
    text: 'GH',
  },
  reddit: {
    bg: '#FF4500',
    text: 'r/',
  },
  pinterest: {
    bg: '#E60023',
    text: 'P',
  },
  threads: {
    bg: '#000000',
    text: '@',
  },
};

export function PlatformIcon({ platform, size = 'md' }: { platform: PlatformId; size?: 'md' | 'sm' }) {
  const g = GLYPHS[platform];
  const box = size === 'md' ? 'size-10 text-base' : 'size-7 text-xs';
  return (
    <span
      className={`${box} flex shrink-0 items-center justify-center rounded-xl font-bold text-white ring-1 ring-white/20`}
      style={{ backgroundColor: g.bg }}
      aria-label={platform}
    >
      {g.svg ?? g.text}
    </span>
  );
}
