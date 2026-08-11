import { z } from "zod";

export const sectionTypeSchema = z.enum([
  "hero",
  "heading",
  "paragraph",
  "button",
  "image",
  "divider",
  "spacer",
  "footer",
  "form",
  "features",
  "faq",
  "html",
]);

export type SectionType = z.infer<typeof sectionTypeSchema>;

// Hero Section
export const heroSectionSchema = z.object({
  id: z.string(),
  type: z.literal("hero"),
  title: z.string().default("Welcome to Our Newsletter"),
  description: z
    .string()
    .default(
      "We are excited to share our latest updates and stories with you.",
    ),
  backgroundColor: z.string().default("#2563eb"),
  textColor: z.string().default("#ffffff"),
  buttonText: z.string().default("Get Started"),
  buttonUrl: z.string().default("https://example.com"),
  buttonBgColor: z.string().default("#ffffff"),
  buttonTextColor: z.string().default("#2563eb"),
  alignment: z.enum(["left", "center", "right"]).default("center"),
});

// Heading Section
export const headingSectionSchema = z.object({
  id: z.string(),
  type: z.literal("heading"),
  text: z.string().default("Section Heading"),
  level: z.enum(["h1", "h2", "h3"]).default("h2"),
  alignment: z.enum(["left", "center", "right"]).default("left"),
  textColor: z.string().default("#111827"),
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
  alignment: z.enum(["left", "center", "right"]).default("left"),
  textColor: z.string().default("#374151"),
});

// Button Section
export const buttonSectionSchema = z.object({
  id: z.string(),
  type: z.literal("button"),
  text: z.string().default("Click Here"),
  url: z.string().default("https://example.com"),
  backgroundColor: z.string().default("#2563eb"),
  textColor: z.string().default("#ffffff"),
  alignment: z.enum(["left", "center", "right"]).default("center"),
  borderRadius: z.number().default(6),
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
  width: z.number().min(50).max(600).default(550),
  alignment: z.enum(["left", "center", "right"]).default("center"),
  linkUrl: z.string().optional().nullable(),
});

// Divider Section
export const dividerSectionSchema = z.object({
  id: z.string(),
  type: z.literal("divider"),
  color: z.string().default("#e2e8f0"),
  thickness: z.number().min(1).max(10).default(1),
  margin: z.number().min(8).max(64).default(24),
});

// Spacer Section
export const spacerSectionSchema = z.object({
  id: z.string(),
  type: z.literal("spacer"),
  height: z.number().min(8).max(120).default(32),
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
  unsubscribeUrl: z.string().default("{{unsubscribeUrl}}"),
  textColor: z.string().default("#64748b"),
  backgroundColor: z.string().default("#f8fafc"),
});

// Form Section (for Landing Pages)
export const formSectionSchema = z.object({
  id: z.string(),
  type: z.literal("form"),
  formId: z.string().optional().nullable(), // Reference to the Web Form
  backgroundColor: z.string().default("transparent"),
  padding: z.number().default(24),
  borderRadius: z.number().default(8),
  boxShadow: z.boolean().default(false),
  alignment: z.enum(["left", "center", "right"]).default("center"),
  maxWidth: z.number().default(600),
});

// Features Section
export const featuresSectionSchema = z.object({
  id: z.string(),
  type: z.literal("features"),
  features: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        icon: z.string().optional(),
      }),
    )
    .default([
      { title: "Feature 1", description: "Description for feature 1" },
      { title: "Feature 2", description: "Description for feature 2" },
      { title: "Feature 3", description: "Description for feature 3" },
    ]),
  columns: z.number().min(1).max(4).default(3),
  backgroundColor: z.string().default("transparent"),
  textColor: z.string().default("#111827"),
});

// FAQ Section
export const faqSectionSchema = z.object({
  id: z.string(),
  type: z.literal("faq"),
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
  heroSectionSchema,
  headingSectionSchema,
  paragraphSectionSchema,
  buttonSectionSchema,
  imageSectionSchema,
  dividerSectionSchema,
  spacerSectionSchema,
  footerSectionSchema,
  formSectionSchema,
  featuresSectionSchema,
  faqSectionSchema,
  htmlSectionSchema,
]);

export const builderSettingsSchema = z.object({
  backgroundColor: z.string().default("#f4f4f5"),
  contentWidth: z.number().min(320).max(800).default(600),
  fontFamily: z.string().default("sans-serif"),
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

export type HeroSection = z.infer<typeof heroSectionSchema>;
export type HeadingSection = z.infer<typeof headingSectionSchema>;
export type ParagraphSection = z.infer<typeof paragraphSectionSchema>;
export type ButtonSection = z.infer<typeof buttonSectionSchema>;
export type ImageSection = z.infer<typeof imageSectionSchema>;
export type DividerSection = z.infer<typeof dividerSectionSchema>;
export type SpacerSection = z.infer<typeof spacerSectionSchema>;
export type FooterSection = z.infer<typeof footerSectionSchema>;
export type FormSection = z.infer<typeof formSectionSchema>;
export type FeaturesSection = z.infer<typeof featuresSectionSchema>;
export type FaqSection = z.infer<typeof faqSectionSchema>;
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
    case "hero":
      return {
        id,
        type: "hero",
        title: "Welcome to Our Newsletter",
        description:
          "We are excited to share our latest updates, insights, and stories with you.",
        backgroundColor: "#2563eb",
        textColor: "#ffffff",
        buttonText: "Get Started",
        buttonUrl: "https://example.com",
        buttonBgColor: "#ffffff",
        buttonTextColor: "#2563eb",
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
        borderRadius: 6,
      };
    case "image":
      return {
        id,
        type: "image",
        url: "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=800&auto=format&fit=crop&q=80",
        alt: "Featured image",
        width: 550,
        alignment: "center",
        linkUrl: null,
      };
    case "divider":
      return {
        id,
        type: "divider",
        color: "#e2e8f0",
        thickness: 1,
        margin: 24,
      };
    case "spacer":
      return {
        id,
        type: "spacer",
        height: 32,
      };
    case "footer":
      return {
        id,
        type: "footer",
        companyName: "ACME Corporation",
        address: "123 Innovation Way, Suite 400, Tech City, CA 94016",
        unsubscribeText: "Unsubscribe from these emails",
        unsubscribeUrl: "{{unsubscribeUrl}}",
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
        features: [
          { title: "Feature 1", description: "Description for feature 1" },
          { title: "Feature 2", description: "Description for feature 2" },
          { title: "Feature 3", description: "Description for feature 3" },
        ],
        columns: 3,
        backgroundColor: "transparent",
        textColor: "#111827",
      };
    case "faq":
      return {
        id,
        type: "faq",
        faqs: [
          { question: "What is this?", answer: "This is an FAQ section." },
        ],
        backgroundColor: "transparent",
        textColor: "#111827",
      };
    case "html":
      return {
        id,
        type: "html",
        content: "<div>Custom HTML</div>",
      };
    default:
      throw new Error(`Unsupported section type: ${type}`);
  }
}

export function getDefaultStarterBuilderContent(): BuilderContent {
  return {
    version: 1,
    sections: [
      createDefaultSection("hero", "sec_starter_hero"),
      createDefaultSection("spacer", "sec_starter_spacer_1"),
      createDefaultSection("heading", "sec_starter_heading"),
      createDefaultSection("paragraph", "sec_starter_paragraph"),
      createDefaultSection("button", "sec_starter_button"),
      createDefaultSection("spacer", "sec_starter_spacer_2"),
      createDefaultSection("divider", "sec_starter_divider"),
      createDefaultSection("footer", "sec_starter_footer"),
    ],
    settings: {
      backgroundColor: "#f4f4f5",
      contentWidth: 600,
      fontFamily: "sans-serif",
    },
  };
}

/**
 * Generates clean, responsive HTML email markup from structured BuilderContent JSON.
 */
export function generateEmailHtml(builderContent: BuilderContent): string {
  const contentWidth = builderContent.settings?.contentWidth || 600;
  const pageBg = builderContent.settings?.backgroundColor || "#f4f4f5";
  const sections = builderContent.sections || [];

  const sectionHtmlList = sections.map((sec) => {
    switch (sec.type) {
      case "hero": {
        const align = sec.alignment || "center";
        return `
        <!-- HERO SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${sec.backgroundColor}; border-collapse: collapse;">
          <tr>
            <td align="${align}" style="padding: 40px 24px; text-align: ${align};">
              <h1 style="margin: 0 0 14px 0; color: ${sec.textColor}; font-size: 26px; font-weight: 700; line-height: 1.3;">
                ${escapeHtml(sec.title)}
              </h1>
              <p style="margin: 0 0 24px 0; color: ${sec.textColor}; opacity: 0.92; font-size: 15px; line-height: 1.6; max-width: 520px; ${align === "center" ? "margin-left: auto; margin-right: auto;" : ""}">
                ${escapeHtml(sec.description).replace(/\n/g, "<br />")}
              </p>
              ${
                sec.buttonText
                  ? `
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="border-collapse: separate; ${align === "center" ? "margin: 0 auto;" : align === "right" ? "margin-left: auto;" : ""}">
                <tr>
                  <td align="center" bgcolor="${sec.buttonBgColor}" style="border-radius: 6px;">
                    <a href="${escapeHtml(sec.buttonUrl || "#")}" target="_blank" style="display: inline-block; padding: 12px 28px; font-family: inherit; font-size: 14px; font-weight: 600; color: ${sec.buttonTextColor}; text-decoration: none; border-radius: 6px; border: 1px solid ${sec.buttonBgColor};">
                      ${escapeHtml(sec.buttonText)}
                    </a>
                  </td>
                </tr>
              </table>`
                  : ""
              }
            </td>
          </tr>
        </table>`;
      }

      case "heading": {
        const align = sec.alignment || "left";
        const fontSize =
          sec.level === "h1" ? "28px" : sec.level === "h3" ? "18px" : "22px";
        return `
        <!-- HEADING SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #ffffff; border-collapse: collapse;">
          <tr>
            <td align="${align}" style="padding: 16px 24px 8px 24px; text-align: ${align};">
              <h2 style="margin: 0; color: ${sec.textColor || "#111827"}; font-size: ${fontSize}; font-weight: 700; line-height: 1.3;">
                ${escapeHtml(sec.text)}
              </h2>
            </td>
          </tr>
        </table>`;
      }

      case "paragraph": {
        const align = sec.alignment || "left";
        return `
        <!-- PARAGRAPH SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #ffffff; border-collapse: collapse;">
          <tr>
            <td align="${align}" style="padding: 8px 24px; text-align: ${align}; color: ${sec.textColor || "#374151"}; font-size: 15px; line-height: 1.6;">
              <p style="margin: 0;">
                ${escapeHtml(sec.text).replace(/\n/g, "<br />")}
              </p>
            </td>
          </tr>
        </table>`;
      }

      case "button": {
        const align = sec.alignment || "center";
        const radius = sec.borderRadius ?? 6;
        return `
        <!-- BUTTON SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #ffffff; border-collapse: collapse;">
          <tr>
            <td align="${align}" style="padding: 16px 24px; text-align: ${align};">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="border-collapse: separate; ${align === "center" ? "margin: 0 auto;" : align === "right" ? "margin-left: auto;" : ""}">
                <tr>
                  <td align="center" bgcolor="${sec.backgroundColor || "#2563eb"}" style="border-radius: ${radius}px;">
                    <a href="${escapeHtml(sec.url || "#")}" target="_blank" style="display: inline-block; padding: 12px 28px; font-family: inherit; font-size: 14px; font-weight: 600; color: ${sec.textColor || "#ffffff"}; text-decoration: none; border-radius: ${radius}px; border: 1px solid ${sec.backgroundColor || "#2563eb"};">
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
        const width = sec.width || 550;
        const imgTag = `<img src="${escapeHtml(sec.url)}" alt="${escapeHtml(sec.alt || "")}" width="${width}" style="max-width: 100%; width: ${width}px; height: auto; display: block; border: 0; ${align === "center" ? "margin: 0 auto;" : align === "right" ? "margin-left: auto;" : ""}" />`;
        return `
        <!-- IMAGE SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #ffffff; border-collapse: collapse;">
          <tr>
            <td align="${align}" style="padding: 12px 24px; text-align: ${align};">
              ${sec.linkUrl ? `<a href="${escapeHtml(sec.linkUrl)}" target="_blank" style="text-decoration: none;">${imgTag}</a>` : imgTag}
            </td>
          </tr>
        </table>`;
      }

      case "divider": {
        const color = sec.color || "#e2e8f0";
        const thickness = sec.thickness || 1;
        const margin = sec.margin || 24;
        return `
        <!-- DIVIDER SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #ffffff; border-collapse: collapse;">
          <tr>
            <td style="padding: ${margin}px 24px;">
              <hr style="border: 0; border-top: ${thickness}px solid ${color}; margin: 0; width: 100%;" />
            </td>
          </tr>
        </table>`;
      }

      case "spacer": {
        const height = sec.height || 32;
        return `
        <!-- SPACER SECTION -->
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #ffffff; border-collapse: collapse;">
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
            <td align="center" style="padding: 32px 24px; text-align: center; font-size: 12px; line-height: 1.5; color: ${color};">
              ${sec.companyName ? `<p style="margin: 0 0 6px 0; font-weight: 600; font-size: 13px; color: #334155;">${escapeHtml(sec.companyName)}</p>` : ""}
              ${sec.address ? `<p style="margin: 0 0 12px 0; color: ${color};">${escapeHtml(sec.address)}</p>` : ""}
              <p style="margin: 0; color: ${color};">
                <a href="${escapeHtml(sec.unsubscribeUrl || "{{unsubscribeUrl}}")}" style="color: ${color}; text-decoration: underline;">
                  ${escapeHtml(sec.unsubscribeText || "Unsubscribe")}
                </a>
              </p>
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
  <title>Email</title>
  <style type="text/css">
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; height: auto; line-height: 100%; outline: none; text-decoration: none; }
    body { height: 100% !important; margin: 0 !important; padding: 0 !important; width: 100% !important; background-color: ${pageBg}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    @media only screen and (max-width: ${contentWidth}px) {
      .responsive-table { width: 100% !important; max-width: 100% !important; }
      .mobile-padding { padding-left: 16px !important; padding-right: 16px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: ${pageBg};">
  <!-- PREHEADER SPACING WRAPPER -->
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: ${pageBg};">
    <tr>
      <td align="center" style="padding: 24px 12px;">
        <!-- MAIN EMAIL CONTAINER TABLE -->
        <table role="presentation" class="responsive-table" border="0" cellpadding="0" cellspacing="0" width="${contentWidth}" style="max-width: ${contentWidth}px; width: 100%; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.08);">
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

function escapeHtml(str: string): string {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
