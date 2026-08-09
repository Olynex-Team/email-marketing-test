import { notFound } from 'next/navigation';
import { serverFetch } from '../../../../../lib/api/server';
import { LandingPageBuilder } from './components/landing-page-builder';
import type { BuilderContent } from '@repo/validation';

interface LandingPageBuilderApiResponse {
  id: string;
  name: string;
  slug: string;
  status: string;
  publicId: string;
  currentVersion: number;
  versions?: Array<{
    id: string;
    version: number;
    status: string;
    builder: BuilderContent | null;
    seo: Record<string, unknown> | null;
    branding: Record<string, unknown> | null;
  }>;
}

export default async function BuilderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let landingPageData: LandingPageBuilderApiResponse | null = null;

  try {
    landingPageData = await serverFetch<LandingPageBuilderApiResponse>(
      `/landing-pages/${id}/builder`,
      { cache: 'no-store' },
    );
  } catch {
    notFound();
  }

  if (!landingPageData) notFound();

  const activeVersion = landingPageData.versions?.[0];

  return (
    <div className="h-screen flex flex-col bg-slate-50 overflow-hidden">
      <LandingPageBuilder
        landingPage={{
          id: landingPageData.id,
          name: landingPageData.name,
          slug: landingPageData.slug,
          status: landingPageData.status,
        }}
        versionId={activeVersion?.id || ''}
        initialBuilderContent={activeVersion?.builder || null}
        initialSeo={activeVersion?.seo || null}
        initialBranding={activeVersion?.branding || null}
      />
    </div>
  );
}
