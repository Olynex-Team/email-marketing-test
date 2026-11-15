import {
  type BuilderContent,
  generateEmailHtml,
  generatePlainTextFromBuilder,
} from "./builder";

export type TemplatePresetCategory =
  | "promotional"
  | "announcement"
  | "newsletter"
  | "onboarding"
  | "event"
  | "engagement"
  | "retention"
  | "minimal";

export interface EmailTemplatePreset {
  id: string;
  name: string;
  category: TemplatePresetCategory;
  badge: string;
  description: string;
  estimatedReadTime: string;
  accentColor: string;
  subject: string;
  previewText: string;
  builderContent: BuilderContent;
}

export interface CompiledTemplatePreset extends EmailTemplatePreset {
  htmlContent: string;
  textContent: string;
}

const RAW_PRESETS: EmailTemplatePreset[] = [
  {
    id: "saas-product-launch",
    name: "SaaS Product Launch — 2.0 Spotlight",
    category: "announcement",
    badge: "Modern SaaS",
    description:
      "Crisp editorial product reveal with eyebrow hero, preview showcase, 3-column bento highlights, customer quote, and conversion footer.",
    estimatedReadTime: "2 min read",
    accentColor: "#2563eb",
    subject: "Introducing Release 2.0 — Faster workflows, zero clutter",
    previewText:
      "Built with engineering leaders to cut campaign shipping time in half.",
    builderContent: {
      version: 1,
      settings: {
        backgroundColor: "#eef2ff",
        contentBackgroundColor: "#ffffff",
        contentWidth: 600,
        fontFamily: "modern",
        accentColor: "#2563eb",
        borderRadius: 14,
        borderColor: "#dbeafe",
      },
      sections: [
        {
          id: "preset_saas_header",
          type: "header",
          brandName: "Acme Cloud",
          logoUrl: null,
          logoAlt: "Acme Cloud",
          tagline: "v2.0 Release",
          links: [
            { label: "Changelog", url: "https://example.com/changelog" },
            { label: "Docs", url: "https://example.com/docs" },
          ],
          backgroundColor: "#ffffff",
          textColor: "#0f172a",
          accentColor: "#2563eb",
          alignment: "left",
          showBorderBottom: true,
        },
        {
          id: "preset_saas_hero",
          type: "hero",
          eyebrow: "MAJOR PRODUCT UPDATE",
          title: "Design, automate & ship at lightning speed.",
          description:
            "Meet the redesigned studio built for high-output marketing and product teams. Direct canvas editing, unified analytics, and instant deliverability checks.",
          imageUrl:
            "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=900&auto=format&fit=crop&q=80",
          imageAlt: "Release 2.0 dashboard preview",
          backgroundColor: "#0f172a",
          gradientEndColor: "#1d4ed8",
          textColor: "#ffffff",
          buttonText: "Explore Release 2.0",
          buttonUrl: "https://example.com/release",
          buttonBgColor: "#ffffff",
          buttonTextColor: "#0f172a",
          buttonBorderRadius: 8,
          paddingY: 44,
          alignment: "center",
        },
        {
          id: "preset_saas_features",
          type: "features",
          sectionTitle: "What is new inside your workspace",
          features: [
            {
              icon: "01",
              title: "Visual Canvas",
              description:
                "Click directly on any headline, copy block, or CTA to refine on the spot.",
            },
            {
              icon: "02",
              title: "Inbox Guardrails",
              description:
                "Real-time weight, preheader, and deliverability checks before every send.",
            },
            {
              icon: "03",
              title: "Liquid Personalization",
              description:
                "Tailor every campaign dynamically using contact fields and attributes.",
            },
          ],
          columns: 3,
          backgroundColor: "#f8fafc",
          textColor: "#0f172a",
          accentColor: "#2563eb",
        },
        {
          id: "preset_saas_testimonial",
          type: "testimonial",
          quote:
            "We cut our campaign production cycle from four hours to twenty minutes and saw our highest click rate of the year.",
          authorName: "Maya Lin",
          authorRole: "Director of Lifecycle, Northbeam",
          avatarUrl: null,
          rating: 5,
          backgroundColor: "#eff6ff",
          textColor: "#0f172a",
          accentColor: "#2563eb",
        },
        {
          id: "preset_saas_cta",
          type: "button",
          text: "Open Visual Studio",
          url: "https://example.com/studio",
          backgroundColor: "#2563eb",
          textColor: "#ffffff",
          alignment: "center",
          borderRadius: 8,
        },
        {
          id: "preset_saas_footer",
          type: "footer",
          companyName: "Acme Cloud Inc.",
          address: "548 Market Street, Suite 41200, San Francisco, CA 94104",
          secondaryText:
            "You are receiving this product announcement as an active workspace member.",
          unsubscribeText: "Unsubscribe from product updates",
          unsubscribeUrl: "{{unsubscribe_url}}",
          textColor: "#64748b",
          backgroundColor: "#f8fafc",
        },
      ],
    },
  },
  {
    id: "black-friday-vip",
    name: "Black Friday VIP — Bold Flash Offer",
    category: "promotional",
    badge: "High Converting",
    description:
      "High-contrast luxury promotional email featuring gradient urgency hero, dashed discount coupon card, featured spotlight split, and trust guarantees.",
    estimatedReadTime: "1 min read",
    accentColor: "#7c3aed",
    subject:
      "Hi {{firstName | default: 'there'}}, unlock your private 10% Black Friday pass",
    previewText:
      "Early VIP access is live — apply code BF10VIP at checkout before Sunday.",
    builderContent: {
      version: 1,
      settings: {
        backgroundColor: "#09090b",
        contentBackgroundColor: "#ffffff",
        contentWidth: 600,
        fontFamily: "modern",
        accentColor: "#7c3aed",
        borderRadius: 16,
        borderColor: "#27272a",
      },
      sections: [
        {
          id: "preset_bf_header",
          type: "header",
          brandName: "MockupHive",
          logoUrl: null,
          logoAlt: "Brand Logo",
          tagline: "VIP Early Access",
          links: [
            { label: "New Drops", url: "https://example.com/new" },
            { label: "All Bundles", url: "https://example.com/bundles" },
          ],
          backgroundColor: "#111827",
          textColor: "#f8fafc",
          accentColor: "#a78bfa",
          alignment: "left",
          showBorderBottom: false,
        },
        {
          id: "preset_bf_hero",
          type: "hero",
          eyebrow: "BLACK FRIDAY EXCLUSIVE",
          title: "10% OFF Everything — Before Public Launch",
          description:
            "Thank you for being part of our community. Enjoy member-only early savings across every single digital asset, bundle, and Pro tier.",
          imageUrl: null,
          imageAlt: null,
          backgroundColor: "#1e1b4b",
          gradientEndColor: "#6d28d9",
          textColor: "#ffffff",
          buttonText: "Shop VIP Sale Now",
          buttonUrl: "https://example.com/black-friday",
          buttonBgColor: "#facc15",
          buttonTextColor: "#0f172a",
          buttonBorderRadius: 999,
          paddingY: 48,
          alignment: "center",
        },
        {
          id: "preset_bf_coupon",
          type: "coupon",
          eyebrow: "YOUR PERSONAL CODE",
          headline: "Take 10% Off Sitewide",
          code: "BF10VIP",
          description:
            "Enter your private member code at checkout for an instant 10% discount across your entire cart.",
          expiresText: "Offer expires Sunday at 11:59 PM UTC",
          buttonText: "Apply Code Automatically",
          buttonUrl: "https://example.com/checkout?code=BF10VIP",
          backgroundColor: "#faf5ff",
          borderColor: "#7c3aed",
          accentColor: "#6d28d9",
          textColor: "#1e1b4b",
        },
        {
          id: "preset_bf_split",
          type: "columns",
          mediaPosition: "left",
          imageUrl:
            "https://images.unsplash.com/photo-1558655146-d09347e92766?w=700&auto=format&fit=crop&q=80",
          imageAlt: "All-access studio bundle",
          eyebrow: "MOST POPULAR PICK",
          title: "Complete Creator Library Bundle",
          description:
            "Every layered mockup, high-res scene, and commercial license bundled together with lifetime free updates.",
          buttonText: "View Bundle",
          buttonUrl: "https://example.com/bundle",
          backgroundColor: "#ffffff",
          textColor: "#0f172a",
          buttonBgColor: "#111827",
          buttonTextColor: "#ffffff",
        },
        {
          id: "preset_bf_features",
          type: "features",
          sectionTitle: null,
          features: [
            {
              icon: "4K",
              title: "Studio Resolution",
              description: "Print-sharp PSD & Figma scenes ready in seconds.",
            },
            {
              icon: "100%",
              title: "Commercial Rights",
              description: "Licensed for client work, ads, and storefronts.",
            },
            {
              icon: "24/7",
              title: "Instant Download",
              description: "Lifetime cloud access immediately after checkout.",
            },
          ],
          columns: 3,
          backgroundColor: "#f8fafc",
          textColor: "#0f172a",
          accentColor: "#7c3aed",
        },
        {
          id: "preset_bf_footer",
          type: "footer",
          companyName: "MockupHive Studio",
          address: "240 Design District Blvd, Austin, TX 78701",
          secondaryText:
            "You received this VIP notice because you joined our customer list.",
          unsubscribeText: "Unsubscribe from promotional offers",
          unsubscribeUrl: "{{unsubscribe_url}}",
          textColor: "#64748b",
          backgroundColor: "#f8fafc",
        },
      ],
    },
  },
  {
    id: "curated-digest",
    name: "Weekly Editorial Digest — Clean Magazine",
    category: "newsletter",
    badge: "Editorial",
    description:
      "Refined magazine-style newsletter featuring masthead, cover article, alternating story splits, social community pills, and compliance footer.",
    estimatedReadTime: "4 min read",
    accentColor: "#0f766e",
    subject: "Issue #42: Designing calmer systems that scale gracefully",
    previewText:
      "This week: architecture notes, design critique, and 3 handpicked reads.",
    builderContent: {
      version: 1,
      settings: {
        backgroundColor: "#f0fdfa",
        contentBackgroundColor: "#ffffff",
        contentWidth: 620,
        fontFamily: "serif",
        accentColor: "#0f766e",
        borderRadius: 10,
        borderColor: "#ccfbf1",
      },
      sections: [
        {
          id: "preset_dig_header",
          type: "header",
          brandName: "The Friday Brief",
          logoUrl: null,
          logoAlt: "The Friday Brief",
          tagline: "Issue #42",
          links: [
            { label: "Archive", url: "https://example.com/archive" },
            { label: "Podcast", url: "https://example.com/podcast" },
          ],
          backgroundColor: "#ffffff",
          textColor: "#134e4a",
          accentColor: "#0f766e",
          alignment: "left",
          showBorderBottom: true,
        },
        {
          id: "preset_dig_hero",
          type: "hero",
          eyebrow: "COVER ESSAY",
          title: "Why High-Craft Teams Obsess Over Defaults",
          description:
            "Great tools feel effortless not because they have fewer features, but because the right path sits directly beneath your fingertips.",
          imageUrl: null,
          imageAlt: null,
          backgroundColor: "#115e59",
          gradientEndColor: "#0f766e",
          textColor: "#ffffff",
          buttonText: "Read Full Essay (4 min)",
          buttonUrl: "https://example.com/essay",
          buttonBgColor: "#ffffff",
          buttonTextColor: "#115e59",
          buttonBorderRadius: 6,
          paddingY: 42,
          alignment: "left",
        },
        {
          id: "preset_dig_col1",
          type: "columns",
          mediaPosition: "right",
          imageUrl:
            "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=700&auto=format&fit=crop&q=80",
          imageAlt: "Design engineering team collaborating",
          eyebrow: "DEEP DIVE #01",
          title: "Inside Modern Lifecycle Orchestration",
          description:
            "How fast-moving teams structure trigger delays, suppression hygiene, and warm-up pacing without overwhelming recipients.",
          buttonText: "Read Guide",
          buttonUrl: "https://example.com/orchestration",
          backgroundColor: "#ffffff",
          textColor: "#0f172a",
          buttonBgColor: "#0f766e",
          buttonTextColor: "#ffffff",
        },
        {
          id: "preset_dig_div",
          type: "divider",
          color: "#e2e8f0",
          thickness: 1,
          margin: 12,
        },
        {
          id: "preset_dig_col2",
          type: "columns",
          mediaPosition: "left",
          imageUrl:
            "https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=700&auto=format&fit=crop&q=80",
          imageAlt: "Writer desk setup",
          eyebrow: "BOOKMARK OF THE WEEK",
          title: "Typography Rules for Inbox Dark Mode",
          description:
            "Five quick contrast tricks that keep body copy sharp across Apple Mail, Gmail Android, and Outlook Desktop.",
          buttonText: "View Checklist",
          buttonUrl: "https://example.com/dark-mode",
          backgroundColor: "#ffffff",
          textColor: "#0f172a",
          buttonBgColor: "#0f172a",
          buttonTextColor: "#ffffff",
        },
        {
          id: "preset_dig_social",
          type: "social",
          title: "Follow The Friday Brief",
          links: [
            { platform: "website", label: "Web Edition", url: "https://example.com" },
            { platform: "twitter", label: "X / Twitter", url: "https://x.com" },
            { platform: "linkedin", label: "LinkedIn", url: "https://linkedin.com" },
          ],
          backgroundColor: "#f8fafc",
          textColor: "#475569",
          iconBgColor: "#ffffff",
          iconColor: "#134e4a",
          alignment: "center",
        },
        {
          id: "preset_dig_footer",
          type: "footer",
          companyName: "The Friday Brief Media",
          address: "88 Mercer Street, Floor 3, New York, NY 10012",
          secondaryText: "Curated every Friday morning with zero ad clutter.",
          unsubscribeText: "Unsubscribe anytime",
          unsubscribeUrl: "{{unsubscribe_url}}",
          textColor: "#64748b",
          backgroundColor: "#f8fafc",
        },
      ],
    },
  },
  {
    id: "welcome-onboarding",
    name: "Welcome & Guided Onboarding",
    category: "onboarding",
    badge: "Lifecycle",
    description:
      "Warm, personalized welcome sequence template with {{firstName}} merge tag, 3-step quickstart roadmap, helpful FAQ block, and support CTA.",
    estimatedReadTime: "2 min read",
    accentColor: "#4f46e5",
    subject:
      "Welcome aboard, {{firstName | default: 'friend'}} — let's get you started",
    previewText:
      "Three quick steps to launch your first campaign with confidence.",
    builderContent: {
      version: 1,
      settings: {
        backgroundColor: "#f4f4f5",
        contentBackgroundColor: "#ffffff",
        contentWidth: 600,
        fontFamily: "sans-serif",
        accentColor: "#4f46e5",
        borderRadius: 12,
        borderColor: "#e4e4e7",
      },
      sections: [
        {
          id: "preset_onb_header",
          type: "header",
          brandName: "Northstar",
          logoUrl: null,
          logoAlt: "Northstar Logo",
          tagline: "Getting Started",
          links: [{ label: "Dashboard", url: "https://example.com/app" }],
          backgroundColor: "#ffffff",
          textColor: "#111827",
          accentColor: "#4f46e5",
          alignment: "left",
          showBorderBottom: true,
        },
        {
          id: "preset_onb_hero",
          type: "hero",
          eyebrow: "WELCOME ABOARD",
          title: "So glad you're here, {{firstName | default: 'there'}}.",
          description:
            "Your account is active and ready. Follow this 3-minute roadmap to authenticate your domain, import contacts cleanly, and send your first campaign.",
          imageUrl: null,
          imageAlt: null,
          backgroundColor: "#4338ca",
          gradientEndColor: "#6366f1",
          textColor: "#ffffff",
          buttonText: "Complete Your Setup",
          buttonUrl: "https://example.com/onboarding",
          buttonBgColor: "#ffffff",
          buttonTextColor: "#4338ca",
          buttonBorderRadius: 8,
          paddingY: 42,
          alignment: "center",
        },
        {
          id: "preset_onb_steps",
          type: "features",
          sectionTitle: "Your 3-step launch checklist",
          features: [
            {
              icon: "STEP 1",
              title: "Verify Domain",
              description: "Add DKIM & SPF DNS records so your emails hit the primary inbox.",
            },
            {
              icon: "STEP 2",
              title: "Import Audience",
              description: "Upload clean opted-in CSV lists and organize with smart segments.",
            },
            {
              icon: "STEP 3",
              title: "Send Test Mail",
              description: "Preview desktop & mobile views, then send yourself a live test.",
            },
          ],
          columns: 3,
          backgroundColor: "#f8fafc",
          textColor: "#0f172a",
          accentColor: "#4f46e5",
        },
        {
          id: "preset_onb_faq",
          type: "faq",
          sectionTitle: "Common onboarding questions",
          faqs: [
            {
              question: "How long does DNS verification usually take?",
              answer:
                "Most Cloudflare and Route53 records verify within 1 to 5 minutes once saved without orange proxy.",
            },
            {
              question: "Can I invite teammates to collaborate?",
              answer:
                "Yes — head to Settings -> Team & Members to assign workspace roles anytime.",
            },
          ],
          backgroundColor: "#ffffff",
          textColor: "#111827",
        },
        {
          id: "preset_onb_footer",
          type: "footer",
          companyName: "Northstar Workspace",
          address: "100 Congress Ave, Austin, TX 78701",
          secondaryText: "Reply directly to this email anytime if you need help.",
          unsubscribeText: "Manage email preferences",
          unsubscribeUrl: "{{unsubscribe_url}}",
          textColor: "#64748b",
          backgroundColor: "#f8fafc",
        },
      ],
    },
  },
  {
    id: "webinar-event",
    name: "Live Workshop & Event Invite",
    category: "event",
    badge: "Events",
    description:
      "Modern event invitation with date/time spotlight hero, speaker column showcase, agenda highlights, and seat registration button.",
    estimatedReadTime: "2 min read",
    accentColor: "#db2777",
    subject:
      "You're invited: Mastering Inbox Deliverability Live Workshop",
    previewText:
      "Thursday at 11:00 AM EST • Live Q&A + downloadable deliverability playbook.",
    builderContent: {
      version: 1,
      settings: {
        backgroundColor: "#fdf2f8",
        contentBackgroundColor: "#ffffff",
        contentWidth: 600,
        fontFamily: "modern",
        accentColor: "#db2777",
        borderRadius: 14,
        borderColor: "#fbcfe8",
      },
      sections: [
        {
          id: "preset_ev_hero",
          type: "hero",
          eyebrow: "LIVE WORKSHOP • THURSDAY 11:00 AM EST",
          title: "Scaling from 1k to 100k Emails Without Landing in Spam",
          description:
            "Join our deliverability architects for a hands-on 45-minute walkthrough covering domain alignment, warm-up schedules, and high-engagement design.",
          imageUrl: null,
          imageAlt: null,
          backgroundColor: "#831843",
          gradientEndColor: "#db2777",
          textColor: "#ffffff",
          buttonText: "Reserve My Free Seat",
          buttonUrl: "https://example.com/webinar",
          buttonBgColor: "#ffffff",
          buttonTextColor: "#9d174d",
          buttonBorderRadius: 8,
          paddingY: 44,
          alignment: "center",
        },
        {
          id: "preset_ev_speaker",
          type: "columns",
          mediaPosition: "left",
          imageUrl:
            "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=700&auto=format&fit=crop&q=80",
          imageAlt: "Keynote speaker portrait",
          eyebrow: "HOSTED BY",
          title: "Claire Vance, Principal Deliverability Lead",
          description:
            "Claire has guided over 400 SaaS brands through custom MAIL-FROM configuration, DMARC enforcement, and Gmail bulk-sender compliance.",
          buttonText: "Add to Calendar",
          buttonUrl: "https://example.com/calendar",
          backgroundColor: "#ffffff",
          textColor: "#111827",
          buttonBgColor: "#db2777",
          buttonTextColor: "#ffffff",
        },
        {
          id: "preset_ev_topics",
          type: "features",
          sectionTitle: "What you will walk away with",
          features: [
            {
              icon: "LIVE",
              title: "DNS & Alignment Audit",
              description: "Checklist for SPF, DKIM, DMARC, and bounce subdomains.",
            },
            {
              icon: "GUIDE",
              title: "Warm-up Pacing",
              description: "Daily ramp schedules proven for cold domains.",
            },
            {
              icon: "Q&A",
              title: "Live Architecture Review",
              description: "Submit your campaign for live teardown & feedback.",
            },
          ],
          columns: 3,
          backgroundColor: "#fff1f2",
          textColor: "#0f172a",
          accentColor: "#db2777",
        },
        {
          id: "preset_ev_cta",
          type: "button",
          text: "Claim Your Spot (Limited Seats)",
          url: "https://example.com/register",
          backgroundColor: "#db2777",
          textColor: "#ffffff",
          alignment: "center",
          borderRadius: 8,
        },
        {
          id: "preset_ev_footer",
          type: "footer",
          companyName: "Olynex Events",
          address: "500 Boylston Street, Boston, MA 02116",
          secondaryText: "Can't attend live? Register anyway to receive the recording.",
          unsubscribeText: "Unsubscribe from event invitations",
          unsubscribeUrl: "{{unsubscribe_url}}",
          textColor: "#64748b",
          backgroundColor: "#f8fafc",
        },
      ],
    },
  },
  {
    id: "customer-spotlight",
    name: "Customer Case Study & ROI Proof",
    category: "engagement",
    badge: "Social Proof",
    description:
      "Data-backed customer story showcasing measurable ROI stats, verified 5-star executive quote, and deep-dive story column.",
    estimatedReadTime: "3 min read",
    accentColor: "#059669",
    subject: "How Lattice Studio boosted open rates from 21% to 48%",
    previewText:
      "A closer look at how clean segmentation and visual templates drove 3.2x revenue.",
    builderContent: {
      version: 1,
      settings: {
        backgroundColor: "#ecfdf5",
        contentBackgroundColor: "#ffffff",
        contentWidth: 600,
        fontFamily: "modern",
        accentColor: "#059669",
        borderRadius: 12,
        borderColor: "#d1fae5",
      },
      sections: [
        {
          id: "preset_cs_header",
          type: "header",
          brandName: "Growth Ledger",
          logoUrl: null,
          logoAlt: "Growth Ledger",
          tagline: "Case Study",
          links: [{ label: "All Stories", url: "https://example.com/cases" }],
          backgroundColor: "#ffffff",
          textColor: "#064e3b",
          accentColor: "#059669",
          alignment: "left",
          showBorderBottom: true,
        },
        {
          id: "preset_cs_hero",
          type: "hero",
          eyebrow: "CUSTOMER SPOTLIGHT",
          title: "48% Open Rate. Zero Spam Complaints.",
          description:
            "See how Lattice Studio transformed messy weekly blasts into high-converting segmented product stories.",
          imageUrl: null,
          imageAlt: null,
          backgroundColor: "#065f46",
          gradientEndColor: "#059669",
          textColor: "#ffffff",
          buttonText: "Read Full Case Study",
          buttonUrl: "https://example.com/case-study",
          buttonBgColor: "#ffffff",
          buttonTextColor: "#065f46",
          buttonBorderRadius: 8,
          paddingY: 40,
          alignment: "left",
        },
        {
          id: "preset_cs_metrics",
          type: "features",
          sectionTitle: "Measured impact over 90 days",
          features: [
            {
              icon: "+128%",
              title: "Unique Open Lift",
              description: "Jumped from 21% average to 48% consistently.",
            },
            {
              icon: "3.2x",
              title: "Attributed Revenue",
              description: "Driven by tailored segmented feature spotlights.",
            },
            {
              icon: "0.02%",
              title: "Spam Rate",
              description: "Strict alignment + pre-flight checks kept domain healthy.",
            },
          ],
          columns: 3,
          backgroundColor: "#f8fafc",
          textColor: "#0f172a",
          accentColor: "#059669",
        },
        {
          id: "preset_cs_quote",
          type: "testimonial",
          quote:
            "Moving to reusable modular templates let our tiny two-person team look like an enterprise design studio on every single campaign.",
          authorName: "Daniel Brooks",
          authorRole: "Co-Founder, Lattice Studio",
          avatarUrl: null,
          rating: 5,
          backgroundColor: "#ecfdf5",
          textColor: "#064e3b",
          accentColor: "#059669",
        },
        {
          id: "preset_cs_footer",
          type: "footer",
          companyName: "Growth Ledger",
          address: "712 Congress Ave, Austin, TX 78701",
          secondaryText: "Real metrics audited directly inside customer workspace telemetry.",
          unsubscribeText: "Unsubscribe",
          unsubscribeUrl: "{{unsubscribe_url}}",
          textColor: "#64748b",
          backgroundColor: "#f8fafc",
        },
      ],
    },
  },
  {
    id: "winback-special",
    name: "Exclusive Comeback Offer",
    category: "retention",
    badge: "Win-Back",
    description:
      "Warm customer retention email pairing friendly check-in copy with an exclusive comeback voucher and recent improvements.",
    estimatedReadTime: "1 min read",
    accentColor: "#ea580c",
    subject:
      "We miss you, {{firstName | default: 'friend'}} — here is 15% back on us",
    previewText:
      "A lot has changed recently. Take a look inside with a personal welcome-back credit.",
    builderContent: {
      version: 1,
      settings: {
        backgroundColor: "#fff7ed",
        contentBackgroundColor: "#ffffff",
        contentWidth: 600,
        fontFamily: "sans-serif",
        accentColor: "#ea580c",
        borderRadius: 12,
        borderColor: "#fed7aa",
      },
      sections: [
        {
          id: "preset_wb_hero",
          type: "hero",
          eyebrow: "WE SAVED YOU SOMETHING",
          title: "Still thinking it over, {{firstName | default: 'there'}}?",
          description:
            "We have shipped huge upgrades over the past few weeks and would love to welcome you back with an exclusive personal credit.",
          imageUrl: null,
          imageAlt: null,
          backgroundColor: "#9a3412",
          gradientEndColor: "#ea580c",
          textColor: "#ffffff",
          buttonText: "See What Changed",
          buttonUrl: "https://example.com/whats-new",
          buttonBgColor: "#ffffff",
          buttonTextColor: "#9a3412",
          buttonBorderRadius: 8,
          paddingY: 40,
          alignment: "center",
        },
        {
          id: "preset_wb_coupon",
          type: "coupon",
          eyebrow: "WELCOME BACK PASS",
          headline: "15% Off Your Next Month or Order",
          code: "COMEBACK15",
          description:
            "Valid for returning members only. Activate anytime within the next 7 days.",
          expiresText: "Single-use personal voucher • No minimums",
          buttonText: "Claim 15% Credit",
          buttonUrl: "https://example.com/claim",
          backgroundColor: "#fff7ed",
          borderColor: "#ea580c",
          accentColor: "#c2410c",
          textColor: "#431407",
        },
        {
          id: "preset_wb_footer",
          type: "footer",
          companyName: "MockupHive Team",
          address: "240 Design District Blvd, Austin, TX 78701",
          secondaryText:
            "Prefer fewer emails? You can always opt out with one click below.",
          unsubscribeText: "Unsubscribe from check-ins",
          unsubscribeUrl: "{{unsubscribe_url}}",
          textColor: "#64748b",
          backgroundColor: "#f8fafc",
        },
      ],
    },
  },
  {
    id: "founder-minimal-note",
    name: "Executive Founder Note — Plain Feel",
    category: "minimal",
    badge: "High Inbox Placement",
    description:
      "Ultra-clean, low-markup executive letter crafted for maximum Primary tab inbox placement and authentic 1:1 tone.",
    estimatedReadTime: "2 min read",
    accentColor: "#18181b",
    subject:
      "Quick note from our founder, {{firstName | default: 'there'}}",
    previewText:
      "Thank you for trusting us this quarter — here is what we are building next.",
    builderContent: {
      version: 1,
      settings: {
        backgroundColor: "#f4f4f5",
        contentBackgroundColor: "#ffffff",
        contentWidth: 560,
        fontFamily: "sans-serif",
        accentColor: "#18181b",
        borderRadius: 8,
        borderColor: "#e4e4e7",
      },
      sections: [
        {
          id: "preset_fn_heading",
          type: "heading",
          text: "A quick personal update.",
          level: "h2",
          alignment: "left",
          textColor: "#09090b",
          paddingY: 24,
        },
        {
          id: "preset_fn_p1",
          type: "paragraph",
          text: "Hi {{firstName | default: 'there'}},\n\nI wanted to personally thank you for being with us this quarter. Listening to real customer feedback is still the single biggest driver behind every release we ship.",
          alignment: "left",
          textColor: "#27272a",
          fontSize: 15,
          lineHeight: 1.7,
        },
        {
          id: "preset_fn_p2",
          type: "paragraph",
          text: "Over the next 30 days, we are rolling out faster audience imports, granular domain diagnostics, and our new Figma-inspired visual email studio — included automatically in your workspace.",
          alignment: "left",
          textColor: "#27272a",
          fontSize: 15,
          lineHeight: 1.7,
        },
        {
          id: "preset_fn_p3",
          type: "paragraph",
          text: "If there is one feature that would save your team hours each week, just hit Reply — I read every response personally.\n\nWarm regards,\nNayeem — Founder",
          alignment: "left",
          textColor: "#27272a",
          fontSize: 15,
          lineHeight: 1.7,
        },
        {
          id: "preset_fn_div",
          type: "divider",
          color: "#e4e4e7",
          thickness: 1,
          margin: 16,
        },
        {
          id: "preset_fn_footer",
          type: "footer",
          companyName: "Olynex",
          address: "Sent from our team headquarters",
          secondaryText:
            "You received this note because you have an active relationship with us.",
          unsubscribeText: "Unsubscribe anytime",
          unsubscribeUrl: "{{unsubscribe_url}}",
          textColor: "#71717a",
          backgroundColor: "#ffffff",
        },
      ],
    },
  },
];

function cloneBuilderContent(content: BuilderContent): BuilderContent {
  return JSON.parse(JSON.stringify(content)) as BuilderContent;
}

export function getTemplatePresets(options?: {
  category?: TemplatePresetCategory | "all";
  search?: string;
}): CompiledTemplatePreset[] {
  const category = options?.category || "all";
  const search = (options?.search || "").trim().toLowerCase();

  return RAW_PRESETS.filter((preset) => {
    const matchesCategory = category === "all" || preset.category === category;
    const matchesSearch =
      !search ||
      preset.name.toLowerCase().includes(search) ||
      preset.description.toLowerCase().includes(search) ||
      preset.badge.toLowerCase().includes(search) ||
      preset.category.toLowerCase().includes(search);
    return matchesCategory && matchesSearch;
  }).map((preset) => {
    const clonedBuilder = cloneBuilderContent(preset.builderContent);
    return {
      ...preset,
      builderContent: clonedBuilder,
      htmlContent: generateEmailHtml(clonedBuilder, {
        previewText: preset.previewText,
      }),
      textContent: generatePlainTextFromBuilder(clonedBuilder),
    };
  });
}

export function getTemplatePresetById(
  presetId: string,
): CompiledTemplatePreset | null {
  const preset = RAW_PRESETS.find((item) => item.id === presetId);
  if (!preset) return null;
  const clonedBuilder = cloneBuilderContent(preset.builderContent);
  return {
    ...preset,
    builderContent: clonedBuilder,
    htmlContent: generateEmailHtml(clonedBuilder, {
      previewText: preset.previewText,
    }),
    textContent: generatePlainTextFromBuilder(clonedBuilder),
  };
}
