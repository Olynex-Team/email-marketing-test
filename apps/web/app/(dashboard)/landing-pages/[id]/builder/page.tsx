import { notFound } from "next/navigation";
import { serverFetch } from "../../../../../lib/api/server";
import { LandingPageBuilder } from "./components/landing-page-builder";
import type { BuilderContent } from "@repo/validation";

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
  let availableForms: Array<{
    id: string;
    publicId?: string | null;
    name: string;
    status: string;
  }> = [];

  try {
    const [lpRes, formsRes] = await Promise.all([
      serverFetch<LandingPageBuilderApiResponse>(
        `/landing-pages/${id}/builder`,
        { cache: "no-store" },
      ),
      serverFetch<{
        data?: Array<{
          id: string;
          publicId?: string | null;
          name: string;
          status: string;
        }>;
      }>("/forms?limit=100", { cache: "no-store" }).catch(() => ({ data: [] })),
    ]);
    landingPageData = lpRes;
    availableForms = Array.isArray(formsRes?.data) ? formsRes.data : [];
  } catch {
    notFound();
  }

  if (!landingPageData) notFound();

  const activeVersion = landingPageData.versions?.[0];

  return (
    <div className="h-[calc(100vh-5.5rem)] flex flex-col rounded-xl border border-border bg-card overflow-hidden">
      <LandingPageBuilder
        landingPage={{
          id: landingPageData.id,
          name: landingPageData.name,
          slug: landingPageData.slug,
          status: landingPageData.status,
        }}
        versionId={activeVersion?.id || ""}
        initialBuilderContent={activeVersion?.builder || null}
        initialSeo={activeVersion?.seo || null}
        initialBranding={activeVersion?.branding || null}
        availableForms={availableForms}
      />
    </div>
  );
}
