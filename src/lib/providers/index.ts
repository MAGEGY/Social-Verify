import type { SearchProvider } from './types';
import { serper } from './serper';
import { brave } from './brave';

export const providers: SearchProvider[] = [serper, brave];

export function getProviders(): SearchProvider[] {
  return providers.filter((p) => p.isConfigured());
}

export type { SearchProvider, ProviderResult, ImageResult } from './types';
