#!/usr/bin/env node
// Creates (or updates) the Render web service for this repo and waits for the deploy.
// Usage: npm run deploy:render [-- <github-repo-url>]
// Secrets are read from .env.local and sent straight to the Render API; values are never printed.
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

const SERVICE_NAME = 'social-verify';
const APP_ENV_KEYS = ['SERPER_API_KEY', 'BRAVE_API_KEY', 'GITHUB_TOKEN'];
const APP_ENV_DEFAULTS = { NODE_VERSION: '22', MAX_QUERIES: '20', RATE_LIMIT_PER_10MIN: '10' };

function loadEnvFile(path) {
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && m[2]) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return out;
}

const env = { ...loadEnvFile('.env.local'), ...process.env };
const apiKey = env.RENDER_API_KEY;
if (!apiKey) {
  console.error('RENDER_API_KEY is missing in .env.local');
  process.exit(1);
}

let repo = process.argv[2];
if (!repo) {
  try {
    repo = execSync('git remote get-url origin', { encoding: 'utf8' }).trim();
  } catch {
    console.error('Pass the GitHub repo URL: npm run deploy:render -- https://github.com/<user>/<repo>');
    process.exit(1);
  }
}
repo = repo.replace(/\.git$/, '').replace(/^git@github\.com:/, 'https://github.com/');

async function api(method, path, body) {
  const res = await fetch(`https://api.render.com/v1${path}`, {
    method,
    headers: { Authorization: `Bearer ${apiKey}`, Accept: 'application/json', 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status}: ${text.slice(0, 500)}`);
  return text ? JSON.parse(text) : undefined;
}

const envVars = [
  ...Object.entries(APP_ENV_DEFAULTS).map(([key, value]) => ({ key, value: env[key] || value })),
  ...APP_ENV_KEYS.filter((k) => env[k]).map((key) => ({ key, value: env[key] })),
];
const missingSearch = !env.SERPER_API_KEY && !env.BRAVE_API_KEY;

const owners = await api('GET', '/owners?limit=20');
const owner = owners[0]?.owner;
if (!owner) throw new Error('No Render workspace found for this API key');
console.log(`Workspace: ${owner.name}`);
console.log(`Repo:      ${repo}`);
console.log(`Env keys:  ${envVars.map((e) => e.key).join(', ')}`);
if (missingSearch) console.warn('WARNING: no SERPER_API_KEY / BRAVE_API_KEY — the app will only use Gravatar + GitHub.');

const existing = (await api('GET', `/services?name=${SERVICE_NAME}&ownerId=${owner.id}&limit=20`))
  .map((s) => s.service)
  .find((s) => s.name === SERVICE_NAME);

let service;
if (existing) {
  service = existing;
  console.log(`Updating existing service ${service.id}`);
  await api('PUT', `/services/${service.id}/env-vars`, envVars);
  await api('POST', `/services/${service.id}/deploys`, { clearCache: 'do_not_clear' });
} else {
  console.log('Creating service…');
  const created = await api('POST', '/services', {
    type: 'web_service',
    name: SERVICE_NAME,
    ownerId: owner.id,
    repo,
    branch: 'main',
    autoDeploy: 'yes',
    envVars,
    serviceDetails: {
      runtime: 'node',
      plan: 'free',
      region: 'frankfurt',
      healthCheckPath: '/api/health',
      envSpecificDetails: {
        buildCommand: 'npm ci --include=dev && npm run build',
        startCommand: 'npm run start',
      },
    },
  });
  service = created.service;
}

const url = service.serviceDetails?.url;
console.log(`Dashboard: ${service.dashboardUrl}`);
console.log(`URL:       ${url}`);
console.log('Waiting for deploy (free plan builds take ~3-6 min)…');

const DONE = new Set(['live', 'build_failed', 'update_failed', 'canceled', 'deactivated', 'pre_deploy_failed']);
let last = '';
for (let i = 0; i < 120; i++) {
  await new Promise((r) => setTimeout(r, 10000));
  const [latest] = await api('GET', `/services/${service.id}/deploys?limit=1`);
  const status = latest?.deploy?.status ?? 'unknown';
  if (status !== last) console.log(`  deploy: ${status}`);
  last = status;
  if (DONE.has(status)) break;
}
if (last !== 'live') {
  console.error(`Deploy ended with status "${last}". Check logs: ${service.dashboardUrl}`);
  process.exit(1);
}
console.log(`\nLIVE: ${url}`);
