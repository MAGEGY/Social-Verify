# Social Verify

Cross-platform identity verification. Start from **any one detail** — full name, email,
phone number, or a social profile link / username — and Social Verify finds the matching
public profiles across 28 networks (Facebook, Instagram, X, LinkedIn, TikTok, YouTube,
GitHub, Reddit, Pinterest, Threads, Telegram, Snapchat, Twitch, Medium, Bluesky,
Mastodon, VK, SoundCloud, Tumblr, Vimeo, Flickr, Dribbble, Behance, Stack Overflow,
Substack, Quora, About.me and DEV), then scores how consistently they point to one
real person.

## Data sources

| Source | Key needed | What it gives |
|---|---|---|
| **Google via Serper** | `SERPER_API_KEY` | Web results per platform (`"name" site:facebook.com` …), image search for profile photos |
| **Brave Search** | `BRAVE_API_KEY` | Independent web index; queries are load-balanced with Serper |
| **Gravatar** | none | Email → display name, photo, and accounts the owner **verified** on their Gravatar profile |
| **GitHub API** | none (`GITHUB_TOKEN` optional) | Email / username / name → profile, avatar, linked X account and website |
| **Bluesky AppView** | none | Name / handle → account, avatar; handles are **resolved** via the atproto directory |
| Public `og:` tags | none | Profile photos and titles for the links found |

No scraping of logged-in or private content. Google's Custom Search JSON API is closed to
new customers (shutdown 1 Jan 2027), so it is not used.

## How a search runs

1. **Anchor** — a pasted profile link is a confirmed starting point.
2. **Pivot** — email / phone / handle are searched on the web *and* checked against
   Gravatar and GitHub in parallel.
3. **Infer** — if no name was given, the name is inferred from the profiles found.
4. **Expand** — the name is searched on every platform, plus an image search for photos.
5. **Score (0–100)**

   | Signal | Max |
   |---|---|
   | Platform coverage (weighted) | 35 |
   | Identity consistency (match confidence of best results) | 25 |
   | Verified links (accounts confirmed by Gravatar / GitHub) | 15 |
   | Contact signals (phone / email confirmed) | 15 |
   | Same handle on several platforms | 10 |
## Run locally

```bash
npm install
cp .env.example .env.local   # add SERPER_API_KEY and/or BRAVE_API_KEY
npm run dev
```

## Deploy to Render

`render.yaml` describes the service (Node 22, free plan, Frankfurt, health check `/api/health`).

With `RENDER_API_KEY` in `.env.local`:

```bash
npm run deploy:render -- https://github.com/<user>/social-verify
```

The script creates or updates the service, uploads the keys from `.env.local` as Render
environment variables (values are never printed), and waits for the deploy to go live.
Every push to `main` redeploys automatically.

## Production safeguards

- API keys stay on the server; the browser only talks to `/api/search`.
- Per-IP rate limit (`RATE_LIMIT_PER_10MIN`, default 10) and a 30-minute result cache to save quota.
- Input validation for email, phone and lengths.

## Privacy

Only public information is used. If you offer this to others, check GDPR/CCPA and local
people-search rules, and prefer consent-based flows (people verifying themselves).
