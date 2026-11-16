import { z } from "zod";
import { sanitizeHtml } from "./sanitize-html";

export const sectionTypeSchema = z.enum([
  "header",
  "hero",
  "heading",
  "paragraph",
  "button",
  "image",
  "columns",
  "coupon",
  "features",
  "testimonial",
  "faq",
  "social",
  "divider",
  "spacer",
  "footer",
  "form",
  "html",
]);

export type SectionType = z.infer<typeof sectionTypeSchema>;

const alignmentSchema = z.enum(["left", "center", "right"]);

// Brand Header Section
export const headerSectionSchema = z.object({
  id: z.string(),
  type: z.literal("header"),
  brandName: z.string().default("Olynex"),
  logoUrl: z.string().optional().nullable(),
  logoAlt: z.string().default("Brand Logo"),
  tagline: z.string().optional().nullable(),
  links: z
    .array(
      z.object({
        label: z.string(),
        url: z.string(),
      }),
    )
    .default([
      { label: "Features", url: "https://example.com" },
      { label: "Pricing", url: "https://example.com" },
    ]),
  backgroundColor: z.string().default("#ffffff"),
  textColor: z.string().default("#0f172a"),
  accentColor: z.string().default("#2563eb"),
  alignment: alignmentSchema.default("left"),
  showBorderBottom: z.boolean().default(true),
});

// Hero Section (supports modern gradient, eyebrow pill, inline image, and CTA)
export const heroSectionSchema = z.object({
  id: z.string(),
  type: z.literal("hero"),
  eyebrow: z.string().optional().nullable(),
  title: z.string().default("Welcome to Our Newsletter"),
  description: z
    .string()
    .default(
      "We are excited to share our latest updates and stories with you.",
    ),
  imageUrl: z.string().optional().nullable(),
  imageAlt: z.string().optional().nullable(),
  backgroundColor: z.string().default("#2563eb"),
  gradientEndColor: z.string().optional().nullable(),
  textColor: z.string().default("#ffffff"),
  buttonText: z.string().default("Get Started"),
  buttonUrl: z.string().default("https://example.com"),
  buttonBgColor: z.string().default("#ffffff"),
  buttonTextColor: z.string().default("#2563eb"),
  buttonBorderRadius: z.number().min(0).max(50).optional(),
  paddingY: z.number().min(16).max(96).optional(),
  alignment: alignmentSchema.default("center"),
});

// Heading Section
export const headingSectionSchema = z.object({
  id: z.string(),
  type: z.literal("heading"),
  text: z.string().default("Section Heading"),
  level: z.enum(["h1", "h2", "h3"]).default("h2"),
  alignment: alignmentSchema.default("left"),
  textColor: z.string().default("#111827"),
  backgroundColor: z.string().optional(),
  paddingY: z.number().min(0).max(64).optional(),
});

// Paragraph Section
export const paragraphSectionSchema = z.object({
  id: z.string(),
  type: z.literal("paragraph"),
  text: z
    .string()
    .default(
      "This is a paragraph section. You can customize the message, formatting, and details to fit your audience.",
    ),
  alignment: alignmentSchema.default("left"),
  textColor: z.string().default("#374151"),
  backgroundColor: z.string().optional(),
  fontSize: z.number().min(12).max(24).optional(),
  lineHeight: z.number().min(1.1).max(2.4).optional(),
  paddingY: z.number().min(0).max(64).optional(),
});

// Button Section
export const buttonSectionSchema = z.object({
  id: z.string(),
  type: z.literal("button"),
  text: z.string().default("Click Here"),
  url: z.string().default("https://example.com"),
  backgroundColor: z.string().default("#2563eb"),
  textColor: z.string().default("#ffffff"),
  containerBgColor: z.string().optional(),
  alignment: alignmentSchema.default("center"),
  borderRadius: z.number().default(6),
  fullWidth: z.boolean().optional(),
  paddingY: z.number().min(4).max(64).optional(),
});

// Image Section
export const imageSectionSchema = z.object({
  id: z.string(),
  type: z.literal("image"),
  url: z
    .string()
    .default(
      "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=800&auto=format&fit=crop&q=80",
    ),
  alt: z.string().default("Email Image"),
  width: z.number().min(50).max(680).default(550),
  alignment: alignmentSchema.default("center"),
  linkUrl: z.string().optional().nullable(),
  caption: z.string().optional().nullable(),
  borderRadius: z.number().min(0).max(32).optional(),
  backgroundColor: z.string().optional(),
});

// 2-Column Split Card (Media + Copy + CTA)
export const columnsSectionSchema = z.object({
  id: z.string(),
  type: z.literal("columns"),
  mediaPosition: z.enum(["left", "right"]).default("left"),
  imageUrl: z
    .string()
    .default(
      "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=700&auto=format&fit=crop&q=80",
    ),
  imageAlt: z.string().default("Product spotlight"),
  eyebrow: z.string().optional().nullable(),
  title: z.string().default("Built for modern teams"),
  description: z
    .string()
    .default(
      "Showcase an editorial story, product update, or curated offer alongside crisp responsive imagery.",
    ),
  buttonText: z.string().optional().nullable(),
  buttonUrl: z.string().optional().nullable(),
  backgroundColor: z.string().default("#ffffff"),
  textColor: z.string().default("#0f172a"),
  buttonBgColor: z.string().default("#2563eb"),
  buttonTextColor: z.string().default("#ffffff"),
});

// Promo Coupon / Offer Card Section
export const couponSectionSchema = z.object({
  id: z.string(),
  type: z.literal("coupon"),
  eyebrow: z.string().default("LIMITED TIME OFFER"),
  headline: z.string().default("Save 20% on your next upgrade"),
  code: z.string().default("WELCOME20"),
  description: z
    .string()
    .default("Enter this code at checkout before the offer expires."),
  expiresText: z.string().optional().nullable(),
  buttonText: z.string().default("Claim Discount"),
  buttonUrl: z.string().default("https://example.com"),
  backgroundColor: z.string().default("#f8fafc"),
  borderColor: z.string().default("#2563eb"),
  accentColor: z.string().default("#2563eb"),
  textColor: z.string().default("#0f172a"),
});

// Divider Section
export const dividerSectionSchema = z.object({
  id: z.string(),
  type: z.literal("divider"),
  color: z.string().default("#e2e8f0"),
  thickness: z.number().min(1).max(10).default(1),
  margin: z.number().min(8).max(64).default(24),
  backgroundColor: z.string().optional(),
});

// Spacer Section
export const spacerSectionSchema = z.object({
  id: z.string(),
  type: z.literal("spacer"),
  height: z.number().min(8).max(120).default(32),
  backgroundColor: z.string().optional(),
});

// Footer Section
export const footerSectionSchema = z.object({
  id: z.string(),
  type: z.literal("footer"),
  companyName: z.string().default("ACME Corporation"),
  address: z
    .string()
    .default("123 Innovation Way, Suite 400, Tech City, CA 94016"),
  unsubscribeText: z.string().default("Unsubscribe from these emails"),
  unsubscribeUrl: z.string().default("{{unsubscribe_url}}"),
  secondaryText: z.string().optional().nullable(),
  textColor: z.string().default("#64748b"),
  backgroundColor: z.string().default("#f8fafc"),
});

// Form Section (for Landing Pages)
export const formSectionSchema = z.object({
  id: z.string(),
  type: z.literal("form"),
  formId: z.string().optional().nullable(),
  backgroundColor: z.string().default("transparent"),
  padding: z.number().default(24),
  borderRadius: z.number().default(8),
  boxShadow: z.boolean().default(false),
  alignment: alignmentSchema.default("center"),
  maxWidth: z.number().default(600),
});

// Features Section
export const featuresSectionSchema = z.object({
  id: z.string(),
  type: z.literal("features"),
  sectionTitle: z.string().optional().nullable(),
  features: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        icon: z.string().optional(),
      }),
    )
    .default([
      { title: "Fast Delivery", description: "Launch campaigns in seconds." },
      { title: "High Inbox Rate", description: "Built for verified domains." },
      { title: "Live Analytics", description: "Track opens and clicks live." },
    ]),
  columns: z.number().min(1).max(4).default(3),
  backgroundColor: z.string().default("transparent"),
  textColor: z.string().default("#111827"),
  accentColor: z.string().optional(),
});

// Testimonial / Social Proof Quote Section
export const testimonialSectionSchema = z.object({
  id: z.string(),
  type: z.literal("testimonial"),
  quote: z
    .string()
    .default(
      "Switching our product launches to these templates doubled our click-through rate within the very first month.",
    ),
  authorName: z.string().default("Sarah Jenkins"),
  authorRole: z.string().default("VP of Growth, Acme Labs"),
  avatarUrl: z.string().optional().nullable(),
  rating: z.number().min(1).max(5).default(5),
  backgroundColor: z.string().default("#f8fafc"),
  textColor: z.string().default("#0f172a"),
  accentColor: z.string().default("#2563eb"),
});

// Social Links Bar Section
export const socialSectionSchema = z.object({
  id: z.string(),
  type: z.literal("social"),
  title: z.string().optional().nullable(),
  links: z
    .array(
      z.object({
        platform: z.enum([
          "website",
          "twitter",
          "linkedin",
          "instagram",
          "youtube",
          "github",
        ]),
        label: z.string(),
        url: z.string(),
      }),
    )
    .default([
      { platform: "website", label: "Website", url: "https://example.com" },
      { platform: "twitter", label: "X / Twitter", url: "https://x.com" },
      { platform: "linkedin", label: "LinkedIn", url: "https://linkedin.com" },
    ]),
  backgroundColor: z.string().default("#ffffff"),
  textColor: z.string().default("#475569"),
  iconBgColor: z.string().default("#f1f5f9"),
  iconColor: z.string().default("#0f172a"),
  alignment: alignmentSchema.default("center"),
});

// FAQ Section
export const faqSectionSchema = z.object({
  id: z.string(),
  type: z.literal("faq"),
  sectionTitle: z.string().optional().nullable(),
  faqs: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string(),
      }),
    )
    .default([
      { question: "What is this?", answer: "This is an FAQ section." },
    ]),
  backgroundColor: z.string().default("transparent"),
  textColor: z.string().default("#111827"),
});

// HTML Section
export const htmlSectionSchema = z.object({
  id: z.string(),
  type: z.literal("html"),
  content: z.string().default("<div>Custom HTML</div>"),
});

export const builderSectionSchema = z.discriminatedUnion("type", [
  headerSectionSchema,
  heroSectionSchema,
  headingSectionSchema,
  paragraphSectionSchema,
  buttonSectionSchema,
  imageSectionSchema,
  columnsSectionSchema,
  couponSectionSchema,
  dividerSectionSchema,
  spacerSectionSchema,
  footerSectionSchema,
  formSectionSchema,
  featuresSectionSchema,
  testimonialSectionSchema,
  faqSectionSchema,
  socialSectionSchema,
  htmlSectionSchema,
]);

export const builderSettingsSchema = z.object({
  backgroundColor: z.string().default("#f4f4f5"),
  contentBackgroundColor: z.string().default("#ffffff").optional(),
  contentWidth: z.number().min(320).max(800).default(600),
  fontFamily: z.string().default("sans-serif"),
  accentColor: z.string().default("#2563eb").optional(),
  borderRadius: z.number().min(0).max(32).default(12).optional(),
  borderColor: z.string().default("#e2e8f0").optional(),
});

export const builderContentSchema = z.object({
  version: z.number().default(1),
  sections: z.array(builderSectionSchema).default([]),
  settings: builderSettingsSchema.default({
    backgroundColor: "#f4f4f5",
    contentWidth: 600,
    fontFamily: "sans-serif",
  }),
});

export const updateTemplateBuilderSchema = z.object({
  builderContent: builderContentSchema,
});

export type HeaderSection = z.infer<typeof headerSectionSchema>;
export type HeroSection = z.infer<typeof heroSectionSchema>;
export type HeadingSection = z.infer<typeof headingSectionSchema>;
export type ParagraphSection = z.infer<typeof paragraphSectionSchema>;
export type ButtonSection = z.infer<typeof buttonSectionSchema>;
export type ImageSection = z.infer<typeof imageSectionSchema>;
export type ColumnsSection = z.infer<typeof columnsSectionSchema>;
export type CouponSection = z.infer<typeof couponSectionSchema>;
export type DividerSection = z.infer<typeof dividerSectionSchema>;
export type SpacerSection = z.infer<typeof spacerSectionSchema>;
export type FooterSection = z.infer<typeof footerSectionSchema>;
export type FormSection = z.infer<typeof formSectionSchema>;
export type FeaturesSection = z.infer<typeof featuresSectionSchema>;
export type TestimonialSection = z.infer<typeof testimonialSectionSchema>;
export type FaqSection = z.infer<typeof faqSectionSchema>;
export type SocialSection = z.infer<typeof socialSectionSchema>;
export type HtmlSection = z.infer<typeof htmlSectionSchema>;
export type BuilderSection = z.infer<typeof builderSectionSchema>;
export type BuilderSettings = z.infer<typeof builderSettingsSchema>;
export type BuilderContent = z.infer<typeof builderContentSchema>;
export type UpdateTemplateBuilderInput = z.infer<
  typeof updateTemplateBuilderSchema
>;

export function createDefaultSection(
  type: SectionType,
  customId?: string,
): BuilderSection {
  const id =
    customId ||
    `sec_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  switch (type) {
    case "header":
      return {
        id,
        type: "header",
        brandName: "MockupHive",
        logoUrl: null,
        logoAlt: "Brand Logo",
        tagline: "Weekly Dispatch",
        links: [
          { label: "Explore", url: "https://example.com" },
          { label: "Docs", url: "https://example.com/docs" },
        ],
        backgroundColor: "#ffffff",
        textColor: "#0f172a",
        accentColor: "#2563eb",
        alignment: "left",
        showBorderBottom: true,
      };
    case "hero":
      return {
        id,
        type: "hero",
        eyebrow: "NEW RELEASE",
        title: "Welcome to Our Newsletter",
        description:
          "We are excited to share our latest updates, insights, and stories with you.",
        imageUrl: null,
        imageAlt: null,
        backgroundColor: "#2563eb",
        gradientEndColor: "#4f46e5",
        textColor: "#ffffff",
        buttonText: "Get Started",
        buttonUrl: "https://example.com",
        buttonBgColor: "#ffffff",
        buttonTextColor: "#1d4ed8",
        buttonBorderRadius: 8,
        paddingY: 44,
        alignment: "center",
      };
    case "heading":
      return {
        id,
        type: "heading",
        text: "Section Heading",
        level: "h2",
        alignment: "left",
        textColor: "#111827",
      };
    case "paragraph":
      return {
        id,
        type: "paragraph",
        text: "This is a customizable paragraph text. Add your message, announcements, or details here for your recipients.",
        alignment: "left",
        textColor: "#374151",
        fontSize: 15,
        lineHeight: 1.65,
      };
    case "button":
      return {
        id,
        type: "button",
        text: "Learn More",
        url: "https://example.com",
        backgroundColor: "#2563eb",
        textColor: "#ffffff",
        alignment: "center",
        borderRadius: 8,
      };
    case "image":
      return {
        id,
        type: "image",
        url: "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=800&auto=format&fit=crop&q=80",
        alt: "Featured banner",
        width: 552,
        alignment: "center",
        linkUrl: null,
        caption: null,
        borderRadius: 10,
      };
    case "columns":
      return {
        id,
        type: "columns",
        mediaPosition: "left",
        imageUrl:
          "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=700&auto=format&fit=crop&q=80",
        imageAlt: "Spotlight preview",
        eyebrow: "SPOTLIGHT",
        title: "Built for speed and clarity",
        description:
          "Pair clean visual storytelling with crisp copy and a focused call to action.",
        buttonText: "Read Story",
        buttonUrl: "https://example.com",
        backgroundColor: "#ffffff",
        textColor: "#0f172a",
        buttonBgColor: "#2563eb",
        buttonTextColor: "#ffffff",
      };
    case "coupon":
      return {
        id,
        type: "coupon",
        eyebrow: "EXCLUSIVE MEMBER OFFER",
        headline: "Take 10% off your next order",
        code: "SAVE10NOW",
        description:
          "Apply this promo code at checkout to unlock your instant savings.",
        expiresText: "Valid through Sunday at midnight",
        buttonText: "Redeem Offer",
        buttonUrl: "https://example.com",
        backgroundColor: "#f8fafc",
        borderColor: "#2563eb",
        accentColor: "#2563eb",
        textColor: "#0f172a",
      };
    case "divider":
      return {
        id,
        type: "divider",
        color: "#e2e8f0",
        thickness: 1,
        margin: 20,
      };
    case "spacer":
      return {
        id,
        type: "spacer",
        height: 28,
      };
    case "footer":
      return {
        id,
        type: "footer",
        companyName: "ACME Corporation",
        address: "123 Innovation Way, Suite 400, Tech City, CA 94016",
        unsubscribeText: "Unsubscribe from these emails",
        unsubscribeUrl: "{{unsubscribe_url}}",
        secondaryText:
          "You received this email because you subscribed to updates.",
        textColor: "#64748b",
        backgroundColor: "#f8fafc",
      };
    case "form":
      return {
        id,
        type: "form",
        formId: null,
        backgroundColor: "transparent",
        padding: 24,
        borderRadius: 8,
        boxShadow: false,
        alignment: "center",
        maxWidth: 600,
      };
    case "features":
      return {
        id,
        type: "features",
        sectionTitle: null,
        features: [
          {
            title: "Instant Setup",
            description: "Ready in minutes with zero coding.",
            icon: "01",
          },
          {
            title: "Verified Delivery",
            description: "Engineered for inbox placement.",
            icon: "02",
          },
          {
            title: "Real-Time Tracking",
            description: "Measure clicks and conversions live.",
            icon: "03",
          },
        ],
        columns: 3,
        backgroundColor: "#f8fafc",
        textColor: "#0f172a",
        accentColor: "#2563eb",
      };
    case "testimonial":
      return {
        id,
        type: "testimonial",
        quote:
          "Our engagement jumped 42% right after upgrading to cleaner modular templates.",
        authorName: "Elena Rostova",
        authorRole: "Head of Marketing, Northstar Studio",
        avatarUrl: null,
        rating: 5,
        backgroundColor: "#f8fafc",
        textColor: "#0f172a",
        accentColor: "#2563eb",
      };
    case "social":
      return {
        id,
        type: "social",
        title: "Connect with us",
        links: [
          { platform: "website", label: "Website", url: "https://example.com" },
          { platform: "twitter", label: "X / Twitter", url: "https://x.com" },
          {
            platform: "linkedin",
            label: "LinkedIn",
            url: "https://linkedin.com",
          },
        ],
        backgroundColor: "#ffffff",
        textColor: "#475569",
        iconBgColor: "#f1f5f9",
        iconColor: "#0f172a",
        alignment: "center",
      };
    case "faq":
      return {
        id,
        type: "faq",
        sectionTitle: "Frequently Asked Questions",
        faqs: [
          {
            question: "How do I claim this offer?",
            answer:
              "Click the primary CTA button above and enter your code at checkout.",
          },
          {
            question: "Can I update my preferences later?",
            answer:
              "Yes, you can manage or unsubscribe anytime from the link in the footer.",
          },
        ],
        backgroundColor: "#ffffff",
        textColor: "#0f172a",
      };
    case "html":
      return {
        id,
        type: "html",
        content:
          '<div style="padding:16px;border-radius:8px;background:#f8fafc;border:1px solid #e2e8f0;font-size:14px;color:#334155;">Custom HTML block — supports Liquid tags like {{firstName}}</div>',
      };
    default:
      throw new Error(`Unsupported section type: ${type}`);
  }
}

export function getDefaultStarterBuilderContent(): BuilderContent {
  return {
    version: 1,
    sections: [
      createDefaultSection("header", "sec_starter_header"),
      createDefaultSection("hero", "sec_starter_hero"),
      createDefaultSection("heading", "sec_starter_heading"),
      createDefaultSection("paragraph", "sec_starter_paragraph"),
      createDefaultSection("features", "sec_starter_features"),
      createDefaultSection("button", "sec_starter_button"),
      createDefaultSection("divider", "sec_starter_divider"),
      createDefaultSection("footer", "sec_starter_footer"),
    ],
    settings: {
      backgroundColor: "#f1f5f9",
      contentBackgroundColor: "#ffffff",
      contentWidth: 600,
      fontFamily: "sans-serif",
      accentColor: "#2563eb",
      borderRadius: 12,
      borderColor: "#e2e8f0",
    },
  };
}

/**
 * Resolves a builder font setting into an email-client-safe font stack.
 */
export function resolveBuilderFontStack(fontFamily?: string): string {
  switch (fontFamily) {
    case "serif":
      return "Georgia, 'Times New Roman', Times, serif";
    case "monospace":
      return "'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace";
    case "modern":
      return "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
    default:
      return "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
  }
}

/**
 * Generates clean, responsive HTML email markup from structured BuilderContent JSON.
 * Compiled using nested presentation tables compatible with Gmail, Apple Mail, and Outlook.
 */
export function generateEmailHtml(
  builderContent: BuilderContent,
  options?: { previewText?: string | null },
): string {
  const contentWidth = builderContent.settings?.contentWidth || 600;
  const pageBg = builderContent.settings?.backgroundColor || "#f4f4f5";
  const surfaceBg =
    builderContent.settings?.contentBackgroundColor || "#ffffff";
  const containerRadius = builderContent.settings?.borderRadius ?? 12;
  const containerBorder = builderContent.settings?.borderColor || "#e2e8f0";
  const fontStack = resolveBuilderFontStack(builderContent.settings?.fontFamily);
  const sections = builderContent.sections || [];
  const trimmedPreheader = (options?.previewText || "").trim();
  const preheaderHtml = trimmedPreheader
    ? `<div data-olynex-preheader="true" style="display:none;font-size:1px;color:${pageBg};line-height:1px;max-height:0px;max-width:0px;opacity:0;overflow:hidden;">${escapeHtml(trimmedPreheader)}${"&nbsp;&zwnj;".repeat(40)}</div>`
    : "";

  const sectionHtmlList = sections.map((sec) => {
    switch (sec.type) {
      case "header": {
        const bg = sec.backgroundColor || surfaceBg;
        const textColor = sec.textColor || "#0f172a";
        const accentColor = sec.accentColor || "#2563eb";
        const borderCss = sec.showBorderBottom
          ? "border-bottom: 1px solid #e2e8f0;"
          : "";
        const navHtml = (sec.links || [])
          .filter((l) => l.label.trim())
          .map(
            (l) =>
              `<a href="${escapeHtmlAttr(l.url || "#")}" target="_blank" style="color: ${textColor}; opacity: 0.78; font-size: 13px; font-weight: 500; text-decoration: none; margin-left: 16px;">${escapeHtml(l.label)}</a>`,
          )
          .join("");
        const logoOrBrand = sec.logoUrl
          ? `<img src="${escapeHtmlAttr(sec.logoUrl)}" alt="${escapeHtmlAttr(sec.logoAlt || sec.brandName)}" height="28" style="height: 28px; width: auto; display: inline-block; vertical-align: middle; border: 0;" />`
          : `<span style="display: inline-block; font-size: 17px; font-weight: 800; letter-spacing: -0.02em; color: ${textColor};">${escapeHtml(sec.brandName)}</span>`;

        return `
        <!-- HEADER SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${bg}; ${borderCss} border-collapse: collapse;">
          <tr>
            <td style="padding: 18px 28px;">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="border-collapse: collapse;">
                <tr>
                  <td align="left" valign="middle" style="vertical-align: middle;">
                    ${logoOrBrand}
                    ${sec.tagline ? `<span style="display: inline-block; margin-left: 10px; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 600; color: ${accentColor}; background-color: ${hexWithAlpha(accentColor, 0.1)};">${escapeHtml(sec.tagline)}</span>` : ""}
                  </td>
                  ${
                    navHtml
                      ? `<td align="right" valign="middle" style="vertical-align: middle; text-align: right;">${navHtml}</td>`
                      : ""
                  }
                </tr>
              </table>
            </td>
          </tr>
        </table>`;
      }

      case "hero": {
        const align = sec.alignment || "center";
        const paddingY = sec.paddingY ?? 44;
        const btnRadius = sec.buttonBorderRadius ?? 8;
        const bgStyle = sec.gradientEndColor
          ? `background-color: ${sec.backgroundColor}; background-image: linear-gradient(135deg, ${sec.backgroundColor} 0%, ${sec.gradientEndColor} 100%);`
          : `background-color: ${sec.backgroundColor};`;
        const heroImgHtml = sec.imageUrl
          ? `<div style="margin: 24px auto 0 auto; text-align: ${align};"><img src="${escapeHtmlAttr(sec.imageUrl)}" alt="${escapeHtmlAttr(sec.imageAlt || sec.title)}" width="520" style="max-width: 100%; width: 520px; height: auto; border-radius: 10px; display: ${align === "center" ? "inline-block" : "block"}; border: 0; box-shadow: 0 12px 30px rgba(0,0,0,0.18);" /></div>`
          : "";

        return `
        <!-- HERO SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="${bgStyle} border-collapse: collapse;">
          <tr>
            <td align="${align}" class="mobile-padding" style="padding: ${paddingY}px 32px; text-align: ${align};">
              ${
                sec.eyebrow
                  ? `<div style="margin: 0 0 14px 0;"><span style="display: inline-block; padding: 5px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: ${sec.textColor}; background-color: rgba(255,255,255,0.16); border: 1px solid rgba(255,255,255,0.28);">${escapeHtml(sec.eyebrow)}</span></div>`
                  : ""
              }
              <h1 style="margin: 0 0 14px 0; color: ${sec.textColor}; font-size: 30px; font-weight: 800; line-height: 1.22; letter-spacing: -0.02em;">
                ${escapeHtml(sec.title)}
              </h1>
              <p style="margin: 0 0 26px 0; color: ${sec.textColor}; opacity: 0.92; font-size: 16px; line-height: 1.6; max-width: 500px; ${align === "center" ? "margin-left: auto; margin-right: auto;" : align === "right" ? "margin-left: auto;" : ""}">
                ${escapeHtml(sec.description).replace(/\n/g, "<br />")}
              </p>
              ${
                sec.buttonText
                  ? `
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="border-collapse: separate; ${align === "center" ? "margin: 0 auto;" : align === "right" ? "margin-left: auto;" : ""}">
                <tr>
                  <td align="center" bgcolor="${sec.buttonBgColor}" style="border-radius: ${btnRadius}px;">
                    <a href="${escapeHtmlAttr(sec.buttonUrl || "#")}" target="_blank" style="display: inline-block; padding: 13px 28px; font-family: inherit; font-size: 14px; font-weight: 700; color: ${sec.buttonTextColor}; text-decoration: none; border-radius: ${btnRadius}px; border: 1px solid ${sec.buttonBgColor};">
                      ${escapeHtml(sec.buttonText)}
                    </a>
                  </td>
                </tr>
              </table>`
                  : ""
              }
              ${heroImgHtml}
            </td>
          </tr>
        </table>`;
      }

      case "heading": {
        const align = sec.alignment || "left";
        const bg = sec.backgroundColor || surfaceBg;
        const paddingY = sec.paddingY ?? 14;
        const tag =
          sec.level === "h1" ? "h1" : sec.level === "h3" ? "h3" : "h2";
        const fontSize =
          sec.level === "h1" ? "28px" : sec.level === "h3" ? "18px" : "22px";
        return `
        <!-- HEADING SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${bg}; border-collapse: collapse;">
          <tr>
            <td align="${align}" class="mobile-padding" style="padding: ${paddingY}px 28px 8px 28px; text-align: ${align};">
              <${tag} style="margin: 0; color: ${sec.textColor || "#111827"}; font-size: ${fontSize}; font-weight: 700; line-height: 1.3; letter-spacing: -0.015em;">
                ${escapeHtml(sec.text)}
              </${tag}>
            </td>
          </tr>
        </table>`;
      }

      case "paragraph": {
        const align = sec.alignment || "left";
        const bg = sec.backgroundColor || surfaceBg;
        const fontSize = sec.fontSize ?? 15;
        const lineHeight = sec.lineHeight ?? 1.65;
        const paddingY = sec.paddingY ?? 10;
        return `
        <!-- PARAGRAPH SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${bg}; border-collapse: collapse;">
          <tr>
            <td align="${align}" class="mobile-padding" style="padding: ${paddingY}px 28px; text-align: ${align}; color: ${sec.textColor || "#374151"}; font-size: ${fontSize}px; line-height: ${lineHeight};">
              <p style="margin: 0;">
                ${escapeHtml(sec.text).replace(/\n/g, "<br />")}
              </p>
            </td>
          </tr>
        </table>`;
      }

      case "button": {
        const align = sec.alignment || "center";
        const radius = sec.borderRadius ?? 8;
        const bg = sec.containerBgColor || surfaceBg;
        const paddingY = sec.paddingY ?? 16;
        const widthAttr = sec.fullWidth ? 'width="100%"' : "";
        const linkDisplay = sec.fullWidth ? "block" : "inline-block";
        return `
        <!-- BUTTON SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${bg}; border-collapse: collapse;">
          <tr>
            <td align="${align}" class="mobile-padding" style="padding: ${paddingY}px 28px; text-align: ${align};">
              <table role="presentation" ${widthAttr} border="0" cellpadding="0" cellspacing="0" style="border-collapse: separate; ${!sec.fullWidth && align === "center" ? "margin: 0 auto;" : !sec.fullWidth && align === "right" ? "margin-left: auto;" : ""}">
                <tr>
                  <td align="center" bgcolor="${sec.backgroundColor || "#2563eb"}" style="border-radius: ${radius}px;">
                    <a href="${escapeHtmlAttr(sec.url || "#")}" target="_blank" style="display: ${linkDisplay}; padding: 13px 30px; font-family: inherit; font-size: 14px; font-weight: 700; color: ${sec.textColor || "#ffffff"}; text-decoration: none; text-align: center; border-radius: ${radius}px; border: 1px solid ${sec.backgroundColor || "#2563eb"};">
                      ${escapeHtml(sec.text)}
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>`;
      }

      case "image": {
        const align = sec.alignment || "center";
        const bg = sec.backgroundColor || surfaceBg;
        const width = sec.width || 544;
        const radius = sec.borderRadius ?? 10;
        const imgTag = `<img src="${escapeHtmlAttr(sec.url)}" alt="${escapeHtmlAttr(sec.alt || "")}" width="${width}" style="max-width: 100%; width: ${width}px; height: auto; display: block; border: 0; border-radius: ${radius}px; ${align === "center" ? "margin: 0 auto;" : align === "right" ? "margin-left: auto;" : ""}" />`;
        return `
        <!-- IMAGE SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${bg}; border-collapse: collapse;">
          <tr>
            <td align="${align}" class="mobile-padding" style="padding: 12px 28px; text-align: ${align};">
              ${sec.linkUrl ? `<a href="${escapeHtmlAttr(sec.linkUrl)}" target="_blank" style="text-decoration: none;">${imgTag}</a>` : imgTag}
              ${sec.caption ? `<p style="margin: 8px 0 0 0; font-size: 12px; color: #64748b; text-align: ${align};">${escapeHtml(sec.caption)}</p>` : ""}
            </td>
          </tr>
        </table>`;
      }

      case "columns": {
        const bg = sec.backgroundColor || surfaceBg;
        const textColor = sec.textColor || "#0f172a";
        const mediaTd = `
          <td class="stack-col" width="46%" valign="middle" style="padding: 10px; vertical-align: middle;">
            <img src="${escapeHtmlAttr(sec.imageUrl)}" alt="${escapeHtmlAttr(sec.imageAlt || sec.title)}" width="240" style="width: 100%; max-width: 240px; height: auto; display: block; border-radius: 10px; border: 0;" />
          </td>`;
        const copyTd = `
          <td class="stack-col" width="54%" valign="middle" style="padding: 10px 14px; vertical-align: middle; text-align: left;">
            ${sec.eyebrow ? `<div style="margin: 0 0 6px 0; font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: ${sec.buttonBgColor};">${escapeHtml(sec.eyebrow)}</div>` : ""}
            <h3 style="margin: 0 0 8px 0; font-size: 18px; font-weight: 700; line-height: 1.3; color: ${textColor};">${escapeHtml(sec.title)}</h3>
            <p style="margin: 0 0 16px 0; font-size: 14px; line-height: 1.55; color: ${textColor}; opacity: 0.85;">${escapeHtml(sec.description).replace(/\n/g, "<br />")}</p>
            ${
              sec.buttonText
                ? `<a href="${escapeHtmlAttr(sec.buttonUrl || "#")}" target="_blank" style="display: inline-block; padding: 9px 18px; background-color: ${sec.buttonBgColor}; color: ${sec.buttonTextColor}; text-decoration: none; font-size: 13px; font-weight: 600; border-radius: 6px;">${escapeHtml(sec.buttonText)}</a>`
                : ""
            }
          </td>`;

        const rowCells =
          sec.mediaPosition === "right" ? `${copyTd}${mediaTd}` : `${mediaTd}${copyTd}`;

        return `
        <!-- TWO-COLUMN SPLIT SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${bg}; border-collapse: collapse;">
          <tr>
            <td class="mobile-padding" style="padding: 18px 20px;">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="border-collapse: collapse;">
                <tr>${rowCells}</tr>
              </table>
            </td>
          </tr>
        </table>`;
      }

      case "coupon": {
        const bg = sec.backgroundColor || "#f8fafc";
        const borderColor = sec.borderColor || "#2563eb";
        const accentColor = sec.accentColor || "#2563eb";
        const textColor = sec.textColor || "#0f172a";
        return `
        <!-- COUPON / PROMO OFFER SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${surfaceBg}; border-collapse: collapse;">
          <tr>
            <td class="mobile-padding" style="padding: 18px 28px;">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${bg}; border: 2px dashed ${borderColor}; border-radius: 12px; border-collapse: separate;">
                <tr>
                  <td align="center" style="padding: 28px 24px; text-align: center;">
                    ${sec.eyebrow ? `<div style="margin: 0 0 8px 0; font-size: 11px; font-weight: 700; letter-spacing: 0.1em; text-transform: uppercase; color: ${accentColor};">${escapeHtml(sec.eyebrow)}</div>` : ""}
                    <h2 style="margin: 0 0 12px 0; font-size: 22px; font-weight: 800; color: ${textColor}; line-height: 1.25;">${escapeHtml(sec.headline)}</h2>
                    <p style="margin: 0 0 18px 0; font-size: 14px; line-height: 1.55; color: ${textColor}; opacity: 0.85; max-width: 440px; margin-left: auto; margin-right: auto;">
                      ${escapeHtml(sec.description)}
                    </p>
                    <div style="display: inline-block; padding: 10px 24px; margin: 0 auto 14px auto; background-color: #ffffff; border: 1px solid ${hexWithAlpha(borderColor, 0.35)}; border-radius: 8px; font-family: 'SFMono-Regular', Consolas, monospace; font-size: 20px; font-weight: 800; letter-spacing: 0.12em; color: ${accentColor};">
                      ${escapeHtml(sec.code)}
                    </div>
                    ${sec.expiresText ? `<p style="margin: 0 0 18px 0; font-size: 12px; color: ${textColor}; opacity: 0.7;">${escapeHtml(sec.expiresText)}</p>` : ""}
                    ${
                      sec.buttonText
                        ? `
                    <div>
                      <a href="${escapeHtmlAttr(sec.buttonUrl || "#")}" target="_blank" style="display: inline-block; padding: 12px 26px; background-color: ${accentColor}; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 700; border-radius: 8px;">
                        ${escapeHtml(sec.buttonText)}
                      </a>
                    </div>`
                        : ""
                    }
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>`;
      }

      case "divider": {
        const bg = sec.backgroundColor || surfaceBg;
        const color = sec.color || "#e2e8f0";
        const thickness = sec.thickness || 1;
        const margin = sec.margin || 20;
        return `
        <!-- DIVIDER SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${bg}; border-collapse: collapse;">
          <tr>
            <td class="mobile-padding" style="padding: ${margin}px 28px;">
              <hr style="border: 0; border-top: ${thickness}px solid ${color}; margin: 0; width: 100%;" />
            </td>
          </tr>
        </table>`;
      }

      case "spacer": {
        const bg = sec.backgroundColor || surfaceBg;
        const height = sec.height || 28;
        return `
        <!-- SPACER SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${bg}; border-collapse: collapse;">
          <tr>
            <td height="${height}" style="height: ${height}px; line-height: ${height}px; font-size: 1px;">&nbsp;</td>
          </tr>
        </table>`;
      }

      case "footer": {
        const color = sec.textColor || "#64748b";
        const bg = sec.backgroundColor || "#f8fafc";
        return `
        <!-- FOOTER SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${bg}; border-top: 1px solid #e2e8f0; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 30px 28px; text-align: center; font-size: 12px; line-height: 1.55; color: ${color};">
              ${sec.companyName ? `<p style="margin: 0 0 6px 0; font-weight: 700; font-size: 13px; color: #334155;">${escapeHtml(sec.companyName)}</p>` : ""}
              ${sec.address ? `<p style="margin: 0 0 10px 0; color: ${color};">${escapeHtml(sec.address)}</p>` : ""}
              ${sec.secondaryText ? `<p style="margin: 0 0 12px 0; color: ${color}; opacity: 0.85;">${escapeHtml(sec.secondaryText)}</p>` : ""}
              <p style="margin: 0; color: ${color};">
                <a href="${escapeHtmlAttr(sec.unsubscribeUrl || "{{unsubscribe_url}}")}" style="color: ${color}; text-decoration: underline; font-weight: 500;">
                  ${escapeHtml(sec.unsubscribeText || "Unsubscribe")}
                </a>
              </p>
            </td>
          </tr>
        </table>`;
      }

      case "features": {
        const bg =
          sec.backgroundColor && sec.backgroundColor !== "transparent"
            ? sec.backgroundColor
            : surfaceBg;
        const textColor = sec.textColor || "#111827";
        const accentColor = sec.accentColor || "#2563eb";
        const cols = Math.min(Math.max(sec.columns || 3, 1), 4);
        const colWidth = `${Math.floor(100 / cols)}%`;
        const cells = (sec.features || [])
          .map(
            (feat, idx) => `
                <td class="stack-col" valign="top" width="${colWidth}" style="padding: 10px; vertical-align: top;">
                  <div style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; height: 100%;">
                    <div style="display: inline-block; padding: 3px 9px; margin: 0 0 10px 0; border-radius: 6px; font-size: 11px; font-weight: 700; color: ${accentColor}; background-color: ${hexWithAlpha(accentColor, 0.1)};">${escapeHtml(feat.icon || `0${idx + 1}`)}</div>
                    <div style="font-size: 14px; font-weight: 700; margin: 0 0 6px 0; color: ${textColor};">${escapeHtml(feat.title)}</div>
                    <div style="font-size: 13px; line-height: 1.5; color: ${textColor}; opacity: 0.82;">${escapeHtml(feat.description).replace(/\n/g, "<br />")}</div>
                  </div>
                </td>`,
          )
          .join("\n");
        return `
        <!-- FEATURES SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${bg}; border-collapse: collapse;">
          <tr>
            <td class="mobile-padding" style="padding: 20px 18px;">
              ${sec.sectionTitle ? `<h2 style="margin: 0 0 12px 10px; font-size: 19px; font-weight: 700; color: ${textColor};">${escapeHtml(sec.sectionTitle)}</h2>` : ""}
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="border-collapse: collapse;">
                <tr>${cells}</tr>
              </table>
            </td>
          </tr>
        </table>`;
      }

      case "testimonial": {
        const bg = sec.backgroundColor || "#f8fafc";
        const textColor = sec.textColor || "#0f172a";
        const accentColor = sec.accentColor || "#2563eb";
        const stars = "&#9733;".repeat(Math.min(Math.max(sec.rating || 5, 1), 5));
        return `
        <!-- TESTIMONIAL SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${surfaceBg}; border-collapse: collapse;">
          <tr>
            <td class="mobile-padding" style="padding: 18px 28px;">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${bg}; border-left: 4px solid ${accentColor}; border-radius: 10px; border-collapse: collapse;">
                <tr>
                  <td style="padding: 22px 24px;">
                    <div style="color: #f59e0b; font-size: 14px; letter-spacing: 2px; margin: 0 0 10px 0;">${stars}</div>
                    <p style="margin: 0 0 14px 0; font-size: 16px; line-height: 1.6; font-style: italic; color: ${textColor};">
                      &ldquo;${escapeHtml(sec.quote)}&rdquo;
                    </p>
                    <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="border-collapse: collapse;">
                      <tr>
                        ${
                          sec.avatarUrl
                            ? `<td valign="middle" style="padding-right: 10px;"><img src="${escapeHtmlAttr(sec.avatarUrl)}" alt="${escapeHtmlAttr(sec.authorName)}" width="36" height="36" style="width: 36px; height: 36px; border-radius: 999px; display: block; object-fit: cover;" /></td>`
                            : ""
                        }
                        <td valign="middle">
                          <div style="font-size: 13px; font-weight: 700; color: ${textColor};">${escapeHtml(sec.authorName)}</div>
                          ${sec.authorRole ? `<div style="font-size: 12px; color: ${textColor}; opacity: 0.72;">${escapeHtml(sec.authorRole)}</div>` : ""}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>`;
      }

      case "faq": {
        const bg =
          sec.backgroundColor && sec.backgroundColor !== "transparent"
            ? sec.backgroundColor
            : surfaceBg;
        const textColor = sec.textColor || "#111827";
        const items = (sec.faqs || [])
          .map(
            (item) => `
              <div style="padding: 14px 0; border-bottom: 1px solid #e2e8f0;">
                <p style="margin: 0 0 6px 0; font-size: 15px; font-weight: 700; color: ${textColor};">${escapeHtml(item.question)}</p>
                <p style="margin: 0; font-size: 14px; line-height: 1.6; color: ${textColor}; opacity: 0.85;">${escapeHtml(item.answer).replace(/\n/g, "<br />")}</p>
              </div>`,
          )
          .join("\n");
        return `
        <!-- FAQ SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${bg}; border-collapse: collapse;">
          <tr>
            <td class="mobile-padding" style="padding: 18px 28px;">
              ${sec.sectionTitle ? `<h2 style="margin: 0 0 8px 0; font-size: 19px; font-weight: 700; color: ${textColor};">${escapeHtml(sec.sectionTitle)}</h2>` : ""}
              ${items}
            </td>
          </tr>
        </table>`;
      }

      case "social": {
        const align = sec.alignment || "center";
        const bg = sec.backgroundColor || surfaceBg;
        const textColor = sec.textColor || "#475569";
        const iconBg = sec.iconBgColor || "#f1f5f9";
        const iconColor = sec.iconColor || "#0f172a";
        const pills = (sec.links || [])
          .map(
            (link) =>
              `<a href="${escapeHtmlAttr(link.url || "#")}" target="_blank" style="display: inline-block; margin: 4px; padding: 7px 14px; background-color: ${iconBg}; color: ${iconColor}; border-radius: 999px; font-size: 12px; font-weight: 600; text-decoration: none;">${escapeHtml(link.label)}</a>`,
          )
          .join(" ");

        return `
        <!-- SOCIAL SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${bg}; border-collapse: collapse;">
          <tr>
            <td align="${align}" class="mobile-padding" style="padding: 18px 28px; text-align: ${align};">
              ${sec.title ? `<p style="margin: 0 0 10px 0; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: ${textColor};">${escapeHtml(sec.title)}</p>` : ""}
              <div>${pills}</div>
            </td>
          </tr>
        </table>`;
      }

      case "html": {
        const cleanHtml = sanitizeHtml(sec.content || "");
        return `
        <!-- CUSTOM HTML SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${surfaceBg}; border-collapse: collapse;">
          <tr>
            <td class="mobile-padding" style="padding: 14px 28px;">
              ${cleanHtml}
            </td>
          </tr>
        </table>`;
      }

      default:
        return "";
    }
  });

  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" lang="en">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <meta name="supported-color-schemes" content="light dark" />
  <title>Email</title>
  <style type="text/css">
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    body { height: 100% !important; margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: ${pageBg}; font-family: ${fontStack}; }
    @media only screen and (max-width: ${contentWidth}px) {
      .responsive-table { width: 100% !important; max-width: 100% !important; border-radius: 0 !important; }
      .mobile-padding { padding-left: 16px !important; padding-right: 16px !important; }
      .stack-col { display: block !important; width: 100% !important; max-width: 100% !important; box-sizing: border-box !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: ${pageBg}; font-family: ${fontStack};">
  ${preheaderHtml}
  <!-- PREHEADER SPACING WRAPPER -->
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${pageBg};">
    <tr>
      <td align="center" style="padding: 24px 12px;">
        <!-- MAIN EMAIL CONTAINER TABLE -->
        <table role="presentation" class="responsive-table" border="0" cellpadding="0" cellspacing="0" width="${contentWidth}" style="max-width: ${contentWidth}px; width: 100%; background-color: ${surfaceBg}; border: 1px solid ${containerBorder}; border-radius: ${containerRadius}px; overflow: hidden; box-shadow: 0 4px 20px rgba(15,23,42,0.06);">
          <tr>
            <td style="padding: 0;">
              ${sectionHtmlList.join("\n")}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Extracts a clean plain-text email fallback directly from BuilderContent.
 */
export function generatePlainTextFromBuilder(
  builderContent: BuilderContent,
): string {
  const parts: string[] = [];
  for (const sec of builderContent.sections || []) {
    switch (sec.type) {
      case "header":
        if (sec.brandName) {
          parts.push(
            sec.tagline ? `${sec.brandName} — ${sec.tagline}` : sec.brandName,
          );
        }
        break;
      case "hero":
        if (sec.eyebrow) parts.push(`[${sec.eyebrow}]`);
        if (sec.title) parts.push(sec.title.toUpperCase());
        if (sec.description) parts.push(sec.description);
        if (sec.buttonText && sec.buttonUrl)
          parts.push(`${sec.buttonText}: ${sec.buttonUrl}`);
        break;
      case "heading":
        if (sec.text) parts.push(sec.text);
        break;
      case "paragraph":
        if (sec.text) parts.push(sec.text);
        break;
      case "button":
        if (sec.text && sec.url) parts.push(`${sec.text}: ${sec.url}`);
        break;
      case "columns":
        if (sec.title) parts.push(sec.title);
        if (sec.description) parts.push(sec.description);
        if (sec.buttonText && sec.buttonUrl)
          parts.push(`${sec.buttonText}: ${sec.buttonUrl}`);
        break;
      case "coupon":
        if (sec.headline) parts.push(sec.headline);
        if (sec.code) parts.push(`PROMO CODE: ${sec.code}`);
        if (sec.description) parts.push(sec.description);
        if (sec.expiresText) parts.push(sec.expiresText);
        if (sec.buttonText && sec.buttonUrl)
          parts.push(`${sec.buttonText}: ${sec.buttonUrl}`);
        break;
      case "divider":
        parts.push("---");
        break;
      case "features":
        if (sec.sectionTitle) parts.push(sec.sectionTitle);
        for (const f of sec.features || []) {
          parts.push(`* ${f.title}: ${f.description}`);
        }
        break;
      case "testimonial":
        if (sec.quote) {
          parts.push(
            `"${sec.quote}" — ${sec.authorName}${sec.authorRole ? `, ${sec.authorRole}` : ""}`,
          );
        }
        break;
      case "faq":
        if (sec.sectionTitle) parts.push(sec.sectionTitle);
        for (const q of sec.faqs || []) {
          parts.push(`Q: ${q.question}\nA: ${q.answer}`);
        }
        break;
      case "social":
        if (sec.links?.length) {
          parts.push(
            sec.links.map((l) => `${l.label}: ${l.url}`).join(" | "),
          );
        }
        break;
      case "footer":
        if (sec.companyName) parts.push(sec.companyName);
        if (sec.address) parts.push(sec.address);
        if (sec.secondaryText) parts.push(sec.secondaryText);
        parts.push(
          `${sec.unsubscribeText || "Unsubscribe"}: ${sec.unsubscribeUrl || "{{unsubscribe_url}}"}`,
        );
        break;
      default:
        break;
    }
  }
  return parts.filter(Boolean).join("\n\n");
}

const LIQUID_TOKEN_PATTERN = /(\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\})/g;

function escapeRawHtml(
  str: string,
  mode: "full" | "liquid-text" | "liquid-attr",
): string {
  const base = str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  if (mode === "full") {
    return base.replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }
  if (mode === "liquid-attr") {
    // Double-quoted attributes must keep `"` escaped while keeping `'` valid for Liquid string literals.
    return base.replace(/"/g, "&quot;");
  }
  return base;
}

/**
 * Escapes HTML text while preserving quotes inside Liquid delimiters (`{{ ... }}` / `{% ... %}`).
 */
function escapeHtml(str: string): string {
  if (!str) return "";
  return str
    .split(LIQUID_TOKEN_PATTERN)
    .map((segment, index) =>
      escapeRawHtml(segment, index % 2 === 1 ? "liquid-text" : "full"),
    )
    .join("");
}

/**
 * Escapes double-quoted HTML attribute values while preserving single quotes inside Liquid expressions.
 */
function escapeHtmlAttr(str: string): string {
  if (!str) return "";
  return str
    .split(LIQUID_TOKEN_PATTERN)
    .map((segment, index) =>
      escapeRawHtml(segment, index % 2 === 1 ? "liquid-attr" : "full"),
    )
    .join("");
}

function hexWithAlpha(hex: string, alpha: number): string {
  const clean = (hex || "").replace("#", "");
  if (clean.length !== 6) return `rgba(37, 99, 235, ${alpha})`;
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  if ([r, g, b].some(Number.isNaN)) return `rgba(37, 99, 235, ${alpha})`;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
