export type LandingPageStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface LandingPageMetrics {
  views: number;
  submissions: number;
  conversionRate: number;
}

export interface LandingPage {
  id: string;
  accountId: string;
  name: string;
  description: string | null;
  slug: string;
  status: LandingPageStatus;
  currentVersion: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  metrics?: LandingPageMetrics;
}

export interface LandingPagesResponse {
  data: LandingPage[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
