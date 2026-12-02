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
  telegram: {
    bg: '#229ED9',
    svg: (
      <svg viewBox="0 0 24 24" className="size-5" fill="white">
        <path d="M21.9 4.6 18.9 19c-.2 1-.8 1.2-1.7.8l-4.6-3.4-2.2 2.1c-.3.3-.5.5-1 .5l.4-4.9L18.6 6c.4-.3-.1-.5-.6-.2L7.3 12.4l-4.7-1.5c-1-.3-1-1 .2-1.5l18-6.9c.8-.3 1.6.2 1.1 2.1z" />
      </svg>
    ),
  },
  snapchat: {
    bg: '#F7F400',
    text: '👻',
  },
  twitch: {
    bg: '#9146FF',
    svg: (
      <svg viewBox="0 0 24 24" className="size-5" fill="white">
        <path d="M4.3 3 3 6.4v13.9h4.7V23h2.6l2.6-2.6h4L21 16.4V3H4.3zm14.9 12.6-3 3h-4.7l-2.6 2.6v-2.6H5.1V4.7h14.1v10.9zM16.5 7.3v5.2h-1.7V7.3h1.7zm-4.6 0v5.2h-1.7V7.3h1.7z" />
      </svg>
    ),
  },
  medium: {
    bg: '#000000',
    text: 'M',
  },
  bluesky: {
    bg: '#1185FE',
    svg: (
      <svg viewBox="0 0 24 24" className="size-5" fill="white">
        <path d="M5.2 4.1C7.4 5.7 9.8 9 12 12.6c2.2-3.6 4.6-6.9 6.8-8.5C20.4 2.9 22 2.5 22 4.9c0 .5-.3 4-.5 4.6-.6 2-2.7 2.5-4.6 2.2 3.3.6 4.2 2.5 2.4 4.4-3.5 3.7-5-1-6.9-2.4-1.9 1.4-3.4 6.1-6.9 2.4-1.8-1.9-.9-3.8 2.4-4.4-1.9.3-4-.2-4.6-2.2-.2-.6-.5-4.1-.5-4.6 0-2.4 1.6-2 3.2-.8z" />
      </svg>
    ),
  },
  mastodon: {
    bg: '#6364FF',
    text: 'm',
  },
  vk: {
    bg: '#0077FF',
    text: 'vk',
  },
  soundcloud: {
    bg: '#FF5500',
    text: '☁',
  },
  tumblr: {
    bg: '#36465D',
    text: 't',
  },
  vimeo: {
    bg: '#1AB7EA',
    text: 'v',
  },
  flickr: {
    bg: '#0063DC',
    svg: (
      <svg viewBox="0 0 24 24" className="size-5">
        <circle cx="8" cy="12" r="4" fill="#FF0084" />
        <circle cx="16.5" cy="12" r="4" fill="#0063DC" />
      </svg>
    ),
  },
  dribbble: {
    bg: '#EA4C89',
    text: 'D',
  },
  behance: {
    bg: '#1769FF',
    text: 'Bē',
  },
  stackoverflow: {
    bg: '#F48024',
    text: 'SO',
  },
  substack: {
    bg: '#FF6719',
    text: '≡',
  },
  quora: {
    bg: '#B92B27',
    text: 'Q',
  },
  aboutme: {
    bg: '#005A8C',
    text: 'a.',
  },
  devto: {
    bg: '#0A0A0A',
    text: 'dev',
  },
  steam: {
    bg: '#171A21',
    svg: (
      <svg viewBox="0 0 24 24" className="size-5" fill="white">
        <circle cx="15.5" cy="8.5" r="3" />
        <circle cx="8" cy="16.5" r="2" />
        <path d="M12 2C6.5 2 2 6.3 2 11.8l4.4 1.8c.6-.4 1.4-.7 2.2-.7l3.3-4.7v-.1c0-2 1.7-3.7 3.7-3.7s3.7 1.7 3.7 3.7-1.7 3.7-3.7 3.7h-.1L11 15.1c0 .1.1.3.1.4 0 1.7-1.4 3-3 3-1.5 0-2.7-1-3-2.4L2 14.7C3 18.9 7 22 12 22c5.5 0 10-4.5 10-10S17.5 2 12 2z" />
      </svg>
    ),
  },
  lastfm: {
    bg: '#D51007',
    text: 'as',
  },
  goodreads: {
    bg: '#382110',
    text: 'g',
  },
  letterboxd: {
    bg: '#202026',
    svg: (
      <svg viewBox="0 0 24 24" className="size-5">
        <circle cx="7" cy="12" r="3.2" fill="#00E054" />
        <circle cx="12" cy="12" r="3.2" fill="#40BCF4" />
        <circle cx="17" cy="12" r="3.2" fill="#FF8000" />
      </svg>
    ),
  },
  keybase: {
    bg: '#FF6F00',
    text: 'kb',
  },
  xing: {
    bg: '#006567',
    text: 'X',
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
