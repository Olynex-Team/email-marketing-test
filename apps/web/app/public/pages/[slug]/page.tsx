import { notFound } from "next/navigation";
import { sanitizeHtml } from "@repo/validation";
import { PublicFormRenderer } from "../../../../components/forms/public-form-renderer";

const API_URL =
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:4000/api";

/** Lightweight fetch for public endpoints that don't require auth cookies. */
async function publicFetch<T>(endpoint: string): Promise<T> {
  const res = await fetch(`${API_URL}${endpoint}`, {
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
  });

  if (!res.ok) {
    throw new Error(`API Error: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();

  // Unwrap the standard { success, data } envelope
  if (json && typeof json === "object" && "success" in json && "data" in json) {
    return json.data as T;
  }

  return json as T;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = await params;

  try {
    const data = await publicFetch<any>(`/public/pages/${resolvedParams.slug}`);
    const seo = data.version?.seo || {};
    return {
      title: seo.title || data.landingPage.name,
      description: seo.description || "View our landing page.",
    };
  } catch {
    return {
      title: "Page Not Found",
    };
  }
}

export default async function PublicLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const resolvedParams = await params;
  let pageData: any;

  try {
    pageData = await publicFetch<any>(`/public/pages/${resolvedParams.slug}`);
  } catch {
    notFound();
  }

  if (!pageData?.version?.builder) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">This page is currently empty.</p>
      </div>
    );
  }

  const { sections, settings } = pageData.version.builder;
  const branding = pageData.version.branding || {};

  return (
    <div
      style={{
        backgroundColor: settings.backgroundColor || "#ffffff",
        fontFamily: branding.fontFamily || settings.fontFamily || "inherit",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column" as const,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: `${settings.contentWidth || 800}px`,
          margin: "0 auto",
          padding: "2rem 1rem",
          flex: 1,
        }}
      >
        {sections.map((section: any) => (
          <div key={section.id} style={{ marginBottom: "1.5rem" }}>
            <PublicSectionRenderer
              section={section}
              slug={pageData.landingPage.slug}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section Renderer — renders each builder block type on the public page
// ---------------------------------------------------------------------------

function PublicSectionRenderer({
  section,
  slug,
}: {
  section: any;
  slug: string;
}) {
  switch (section.type) {
    case "hero":
      return (
        <div
          style={{
            backgroundColor: section.backgroundColor || "#1e293b",
            color: section.textColor || "#ffffff",
            textAlign: (section.alignment as any) || "center",
            padding: "3rem 2rem",
            borderRadius: "8px",
          }}
        >
          <h1
            style={{
              fontSize: "2rem",
              fontWeight: 700,
              marginBottom: "0.75rem",
            }}
          >
            {section.title}
          </h1>
          {section.description && (
            <p
              style={{
                fontSize: "1rem",
                opacity: 0.9,
                marginBottom: "1.5rem",
                whiteSpace: "pre-wrap",
              }}
            >
              {section.description}
            </p>
          )}
          {section.buttonText && (
            <div style={{ textAlign: (section.alignment as any) || "center" }}>
              <a
                href={section.buttonUrl || "#"}
                style={{
                  display: "inline-block",
                  padding: "0.75rem 1.5rem",
                  fontSize: "0.875rem",
                  fontWeight: 600,
                  borderRadius: "6px",
                  backgroundColor: section.buttonBgColor || "#3b82f6",
                  color: section.buttonTextColor || "#ffffff",
                  textDecoration: "none",
                }}
              >
                {section.buttonText}
              </a>
            </div>
          )}
        </div>
      );

    case "heading": {
      const Tag = (section.level as "h1" | "h2" | "h3") || "h2";
      const fontSize =
        Tag === "h1" ? "2rem" : Tag === "h3" ? "1.25rem" : "1.5rem";
      return (
        <Tag
          style={{
            textAlign: (section.alignment as any) || "left",
            color: section.textColor || "#111827",
            fontSize,
            fontWeight: 700,
          }}
        >
          {section.text}
        </Tag>
      );
    }

    case "paragraph":
      return (
        <p
          style={{
            textAlign: (section.alignment as any) || "left",
            color: section.textColor || "#374151",
            lineHeight: 1.7,
            whiteSpace: "pre-wrap",
          }}
        >
          {section.text}
        </p>
      );

    case "button":
      return (
        <div style={{ textAlign: (section.alignment as any) || "center" }}>
          <a
            href={section.url || "#"}
            style={{
              display: "inline-block",
              padding: "0.75rem 1.5rem",
              fontSize: "0.875rem",
              fontWeight: 600,
              borderRadius: `${section.borderRadius ?? 6}px`,
              backgroundColor: section.backgroundColor || "#3b82f6",
              color: section.textColor || "#ffffff",
              textDecoration: "none",
            }}
          >
            {section.text || "Button"}
          </a>
        </div>
      );

    case "image":
      return (
        <div style={{ textAlign: (section.alignment as any) || "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={section.url}
            alt={section.alt || ""}
            style={{
              maxWidth: "100%",
              width: section.width ? `${section.width}px` : undefined,
              borderRadius: "4px",
            }}
          />
        </div>
      );

    case "divider":
      return (
        <div style={{ padding: `${(section.margin || 16) / 2}px 0` }}>
          <hr
            style={{
              border: "none",
              borderTop: `${section.thickness || 1}px solid ${section.color || "#e5e7eb"}`,
            }}
          />
        </div>
      );

    case "spacer":
      return <div style={{ height: `${section.height || 32}px` }} />;

    case "features":
      return (
        <div style={{ backgroundColor: section.backgroundColor }}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${section.columns || 3}, 1fr)`,
              gap: "1.5rem",
            }}
          >
            {(section.features || []).map(
              (
                feat: { title: string; description: string; icon?: string },
                idx: number,
              ) => (
                <div
                  key={idx}
                  style={{
                    padding: "1.5rem",
                    border: "1px solid #e5e7eb",
                    borderRadius: "8px",
                    textAlign: "center",
                    backgroundColor: "#ffffff",
                  }}
                >
                  {feat.icon && (
                    <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>
                      {feat.icon}
                    </div>
                  )}
                  <h4
                    style={{
                      fontSize: "0.875rem",
                      fontWeight: 600,
                      marginBottom: "0.25rem",
                      color: section.textColor || "#111827",
                    }}
                  >
                    {feat.title}
                  </h4>
                  <p
                    style={{
                      fontSize: "0.75rem",
                      color: "#6b7280",
                    }}
                  >
                    {feat.description}
                  </p>
                </div>
              ),
            )}
          </div>
        </div>
      );

    case "faq":
      return (
        <div style={{ backgroundColor: section.backgroundColor }}>
          {(section.faqs || []).map(
            (faq: { question: string; answer: string }, idx: number) => (
              <details
                key={idx}
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: "8px",
                  padding: "1rem",
                  marginBottom: "0.5rem",
                  backgroundColor: "#ffffff",
                }}
              >
                <summary
                  style={{
                    fontWeight: 600,
                    fontSize: "0.875rem",
                    cursor: "pointer",
                    color: section.textColor || "#111827",
                  }}
                >
                  {faq.question}
                </summary>
                <p
                  style={{
                    marginTop: "0.5rem",
                    fontSize: "0.8125rem",
                    color: "#6b7280",
                    lineHeight: 1.6,
                  }}
                >
                  {faq.answer}
                </p>
              </details>
            ),
          )}
        </div>
      );

    case "html":
      return (
        <div
          dangerouslySetInnerHTML={{
            __html: sanitizeHtml(section.content || ""),
          }}
        />
      );

    case "form":
      if (!section.formId) return null;
      return (
        <div
          style={{
            backgroundColor: section.backgroundColor,
            padding: `${section.padding || 16}px`,
            borderRadius: `${section.borderRadius || 8}px`,
            boxShadow: section.boxShadow
              ? "0 4px 6px -1px rgb(0 0 0 / 0.1)"
              : "none",
            maxWidth: section.maxWidth ? `${section.maxWidth}px` : undefined,
            margin:
              section.alignment === "center"
                ? "0 auto"
                : section.alignment === "right"
                  ? "0 0 0 auto"
                  : "0",
          }}
        >
          <EmbeddedFormLoader formId={section.formId} slug={slug} />
        </div>
      );

    case "footer":
      return (
        <div
          style={{
            padding: "2rem",
            textAlign: "center",
            backgroundColor: section.backgroundColor || "#f9fafb",
            color: section.textColor || "#6b7280",
            borderRadius: "8px",
          }}
        >
          {section.companyName && (
            <p style={{ fontWeight: 600, marginBottom: "0.25rem" }}>
              {section.companyName}
            </p>
          )}
          {section.address && (
            <p style={{ fontSize: "0.75rem", marginBottom: "0.5rem" }}>
              {section.address}
            </p>
          )}
          {section.unsubscribeText && (
            <p
              style={{
                fontSize: "0.75rem",
                textDecoration: "underline",
                opacity: 0.8,
              }}
            >
              {section.unsubscribeText}
            </p>
          )}
        </div>
      );

    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Embedded Form Loader (async Server Component)
// ---------------------------------------------------------------------------

async function EmbeddedFormLoader({
  formId,
  slug,
}: {
  formId: string;
  slug: string;
}) {
  try {
    const data = await publicFetch<any>(`/public/forms/${formId}`);

    const formShape = {
      id: data.id,
      name: data.name,
      description: data.description,
      fields: data.fields,
      status: data.status,
    };

    return (
      <PublicFormRenderer
        form={formShape}
        embed={true}
        landingPageSlug={slug}
      />
    );
  } catch {
    return (
      <div className="p-4 border rounded bg-destructive/10 text-destructive text-sm text-center">
        This form is currently unavailable.
      </div>
    );
  }
}
