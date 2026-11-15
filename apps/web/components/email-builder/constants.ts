import {
  Sparkles,
  Heading,
  Type,
  SquareCheck,
  Image as ImageIcon,
  Minus,
  Maximize2,
  LayoutTemplate,
  PanelTop,
  Columns2,
  Tag,
  LayoutGrid,
  Quote,
  HelpCircle,
  Share2,
  Code2,
} from "lucide-react";
import type { BuilderSection, SectionType } from "@repo/validation";
import type React from "react";

export type StudioBlockCategory =
  | "all"
  | "headers"
  | "content"
  | "offers"
  | "media"
  | "structure";

export interface EmailCatalogItem {
  type: SectionType;
  label: string;
  category: Exclude<StudioBlockCategory, "all">;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const EMAIL_SECTION_CATALOG: EmailCatalogItem[] = [
  {
    type: "header",
    label: "Brand Header",
    category: "headers",
    description: "Logo, brand wordmark, tagline badge & nav links",
    icon: PanelTop,
  },
  {
    type: "hero",
    label: "Hero Banner",
    category: "headers",
    description: "Gradient headline banner with eyebrow pill & CTA",
    icon: Sparkles,
  },
  {
    type: "heading",
    label: "Heading",
    category: "content",
    description: "Editorial H1, H2, or H3 section title",
    icon: Heading,
  },
  {
    type: "paragraph",
    label: "Paragraph",
    category: "content",
    description: "Body copy with custom line-height & font size",
    icon: Type,
  },
  {
    type: "columns",
    label: "Split Card",
    category: "media",
    description: "2-column image showcase + copy + CTA button",
    icon: Columns2,
  },
  {
    type: "coupon",
    label: "Promo Coupon",
    category: "offers",
    description: "Dashed discount code card with expiry & CTA",
    icon: Tag,
  },
  {
    type: "features",
    label: "Feature Grid",
    category: "offers",
    description: "Multi-column bento cards for highlights or metrics",
    icon: LayoutGrid,
  },
  {
    type: "testimonial",
    label: "Testimonial",
    category: "offers",
    description: "5-star customer quote with author & role card",
    icon: Quote,
  },
  {
    type: "button",
    label: "CTA Button",
    category: "media",
    description: "High-contrast button with radius & full-width toggle",
    icon: SquareCheck,
  },
  {
    type: "image",
    label: "Image",
    category: "media",
    description: "Responsive photo, graphic, or product banner",
    icon: ImageIcon,
  },
  {
    type: "faq",
    label: "FAQ List",
    category: "content",
    description: "Clean Q&A list to resolve buyer questions",
    icon: HelpCircle,
  },
  {
    type: "social",
    label: "Social Links",
    category: "structure",
    description: "Pill bar linking website, X, LinkedIn & socials",
    icon: Share2,
  },
  {
    type: "divider",
    label: "Divider",
    category: "structure",
    description: "Crisp horizontal separator rule",
    icon: Minus,
  },
  {
    type: "spacer",
    label: "Spacer",
    category: "structure",
    description: "Adjustable vertical breathing room (8–120px)",
    icon: Maximize2,
  },
  {
    type: "footer",
    label: "Footer",
    category: "structure",
    description: "Address, legal note & mandatory unsubscribe link",
    icon: LayoutTemplate,
  },
  {
    type: "html",
    label: "Custom HTML",
    category: "content",
    description: "Sanitized custom markup snippet with Liquid tags",
    icon: Code2,
  },
];

export const STUDIO_BLOCK_CATEGORIES: Array<{
  id: StudioBlockCategory;
  label: string;
}> = [
  { id: "all", label: "All" },
  { id: "headers", label: "Headers" },
  { id: "content", label: "Text" },
  { id: "offers", label: "Offers & Proof" },
  { id: "media", label: "Media" },
  { id: "structure", label: "Layout" },
];

export const MERGE_TAGS: Array<{
  label: string;
  tag: string;
  hint: string;
}> = [
  {
    label: "First Name (safe)",
    tag: "{{firstName | default: 'there'}}",
    hint: "Falls back to 'there' if blank",
  },
  { label: "First Name", tag: "{{firstName}}", hint: "Contact first name" },
  { label: "Last Name", tag: "{{lastName}}", hint: "Contact last name" },
  { label: "Email", tag: "{{email}}", hint: "Recipient email address" },
  { label: "Company", tag: "{{company}}", hint: "Organization / brand name" },
  {
    label: "Unsubscribe URL",
    tag: "{{unsubscribe_url}}",
    hint: "Signed 1-click opt-out link",
  },
];

export const COLOR_SWATCHES = [
  "#0f172a",
  "#1e1b4b",
  "#2563eb",
  "#4f46e5",
  "#7c3aed",
  "#059669",
  "#0f766e",
  "#db2777",
  "#ea580c",
  "#facc15",
  "#64748b",
  "#f8fafc",
  "#ffffff",
];

export function getSectionLabel(type: SectionType): string {
  const item = EMAIL_SECTION_CATALOG.find((c) => c.type === type);
  return item?.label || type;
}

export function getSectionSummary(section: BuilderSection): string {
  switch (section.type) {
    case "header":
      return section.brandName || "Brand Header";
    case "hero":
      return section.title || "Hero Banner";
    case "heading":
      return section.text || "Heading";
    case "paragraph":
      return section.text || "Paragraph copy";
    case "button":
      return section.text || "Button";
    case "image":
      return section.alt || section.caption || "Image block";
    case "columns":
      return section.title || "2-Column Spotlight";
    case "coupon":
      return `${section.code || "CODE"} — ${section.headline || "Offer"}`;
    case "features":
      return section.sectionTitle || `${section.features.length} Feature Cards`;
    case "testimonial":
      return section.authorName || "Customer Quote";
    case "faq":
      return section.sectionTitle || `${section.faqs.length} FAQ Items`;
    case "social":
      return section.title || `${section.links.length} Social Links`;
    case "divider":
      return `${section.thickness}px Rule`;
    case "spacer":
      return `${section.height}px Gap`;
    case "footer":
      return section.companyName || "Email Footer";
    case "html":
      return "Custom HTML Block";
    default:
      return "Section";
  }
}
