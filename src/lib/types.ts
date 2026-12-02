export type PlatformId =
  | 'facebook'
  | 'instagram'
  | 'x'
  | 'linkedin'
  | 'tiktok'
  | 'youtube'
  | 'github'
  | 'reddit'
  | 'pinterest'
  | 'threads'
  | 'telegram'
  | 'snapchat'
  | 'twitch'
  | 'medium'
  | 'bluesky'
  | 'mastodon'
  | 'vk'
  | 'soundcloud'
  | 'tumblr'
  | 'vimeo'
  | 'flickr'
  | 'dribbble'
  | 'behance'
  | 'stackoverflow'
  | 'substack'
  | 'quora'
  | 'aboutme'
  | 'devto'
  | 'steam'
  | 'lastfm'
  | 'goodreads'
  | 'letterboxd'
  | 'keybase'
  | 'xing';

export type MatchVia = 'name' | 'username' | 'phone' | 'email' | 'profile';

export interface SearchInput {
  name?: string;
  phone?: string;
  email?: string;
  /** a handle (johnsmith, @johnsmith) or a profile link (facebook.com/john.smith) */
  username?: string;
}

export interface NormalizedResult {
  platform: PlatformId;
  url: string;
  title: string;
  snippet: string;
  thumbnail?: string;
  username?: string;
  confidence: number; // 0..1 identity relevance
  provider: string;
  via: MatchVia;
  /** the query that found this was an exact ("quoted") match */
  viaExact?: boolean;
  /** confirmed by a first-party source (Gravatar verified account, GitHub linked account) */
  verified: boolean;
}

export interface PlatformMatch {
  platform: PlatformId;
  results: NormalizedResult[];
  bestConfidence: number;
}

export interface ScoreBreakdownItem {
  label: string;
  value: number;
  max: number;
  detail: string;
}

/** a first-party public profile that describes the person (Gravatar, GitHub, …) */
export interface IdentityCard {
  source: string;
  name: string;
  avatar?: string;
  url?: string;
  location?: string;
  bio?: string;
  linkedVia: MatchVia;
}

export interface VerificationReport {
  query: SearchInput;
  subject: {
    /** name shown in the report header */
    name: string;
    /** where the name came from */
    nameSource: 'input' | 'inferred' | 'identifier';
    handle?: string;
    avatar?: string;
  };
  score: number; // 0..100
  grade: 'high' | 'medium' | 'low' | 'none';
  breakdown: ScoreBreakdownItem[];
  matches: PlatformMatch[];
  /** off-platform pages where the searched phone/email actually appears (directories, listings, PDFs) */
  mentions: { url: string; title: string; snippet: string; provider: string; via: MatchVia }[];
  cards: IdentityCard[];
  photos: { url: string; source: string; link?: string }[];
  signals: {
    phoneFound: boolean;
    emailFound: boolean;
    usernameConsistent: boolean;
    verifiedLinks: number;
    usernames: Partial<Record<PlatformId, string>>;
  };
  providersUsed: string[];
  /** false when no web-search API key is configured (only first-party APIs were used) */
  webSearch: boolean;
  /** parsed facts about the input phone number, when valid */
  phoneInfo?: { country?: string; type?: string };
  queriesUsed: number;
  totalRawResults: number;
  searchedAt: string;
}
