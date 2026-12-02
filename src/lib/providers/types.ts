export interface ProviderResult {
  url: string;
  title: string;
  snippet: string;
  thumbnail?: string;
}

export interface ImageResult {
  imageUrl: string;
  thumbnailUrl?: string;
  /** page the image appears on */
  link: string;
  title: string;
}

export interface SearchProvider {
  id: string;
  label: string;
  isConfigured: () => boolean;
  search: (query: string) => Promise<ProviderResult[]>;
  searchImages?: (query: string) => Promise<ImageResult[]>;
}
