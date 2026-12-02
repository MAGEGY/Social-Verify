import { connection } from 'next/server';
import { providers } from '@/lib/providers';

export async function GET() {
  // provider keys are runtime env — opt out of build-time prerendering
  await connection();
  return Response.json({
    providers: [
      ...providers.map((p) => ({ id: p.id, label: p.label, configured: p.isConfigured() })),
      { id: 'gravatar', label: 'Gravatar', configured: true },
      { id: 'github-api', label: 'GitHub API', configured: true },
    ],
    webSearch: providers.some((p) => p.isConfigured()),
  });
}
