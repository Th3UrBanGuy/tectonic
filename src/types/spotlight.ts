export type SpotlightCategory = 'News' | 'Facebook' | 'Partnership' | 'Announcement' | 'Blog';

export type SpotlightEmbedKind = 'news' | 'facebook' | 'link';

export interface SpotlightEmbed {
  id: string;
  kind: SpotlightEmbedKind;
  title: string;
  sourceName: string;
  url: string;
  excerpt?: string;
  embedHtml?: boolean;
}

export interface SpotlightPost {
  id: string;
  slug: string;
  title: string;
  category: SpotlightCategory;
  summary: string;
  body: string;
  coverImageUrl?: string;
  gallery?: string[];
  publishedDate: string;
  featured: boolean;
  embeds: SpotlightEmbed[];
  updatedAt?: string;
}
