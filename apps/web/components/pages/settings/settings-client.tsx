"use client";

import { useState, useTransition } from "react";
import {
  Building2,
  Palette,
  Globe2,
  Bell,
  Eye,
  Shield,
  Send,
  Users,
  Flag,
  History,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ExternalLink,
  Sparkles,
  RefreshCw,
  Copy,
  Check,
} from "lucide-react";
import type {
  AccountSettingsResponse,
  SettingsAuditLogResponse,
  DateFormatType,
  TimeFormatType,
  NotificationChannelType,
  PasswordPolicyType,
  DashboardViewType,
  CampaignViewType,
} from "@repo/validation";
import {
  updateAccountInfo,
  updateOrganizationSettings,
  updateBrandingSettings,
  updateLocalizationSettings,
  updateNotificationSettings,
  updateTrackingSettings,
  updateSecuritySettings,
  updateDeliverySettings,
  updateTeamSettings,
  updateFeatureFlags,
  updatePreferences,
  getSettingsAuditLogs,
} from "../../../lib/actions/settings";
import Link from "next/link";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui/components/select";
import { Switch } from "@repo/ui/components/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@repo/ui/components/table";

interface SenderOption {
  id: string;
  name: string;
  email: string;
  status: string;
}

interface ProviderOption {
  id: string;
  name: string;
  type: string;
  status: string;
}

interface SettingsClientProps {
  initialSettings: AccountSettingsResponse;
  verifiedSenders: SenderOption[];
  activeProviders: ProviderOption[];
  verifiedTrackingDomains?: { id: string; domain: string }[];
  verifiedSendingDomains?: { id: string; domain: string }[];
}

type TabType =
  | "general"
  | "organization"
  | "branding"
  | "localization"
  | "notifications"
  | "tracking"
  | "security"
  | "delivery"
  | "team"
  | "features"
  | "audit";

const TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Asia/Tokyo",
  "Asia/Singapore",
  "Asia/Dubai",
  "Asia/Dhaka",
  "Australia/Sydney",
];

export function SettingsClient({
  initialSettings,
  verifiedSenders,
  activeProviders,
  verifiedTrackingDomains = [],
  verifiedSendingDomains = [],
}: SettingsClientProps) {
  const [settings, setSettings] =
    useState<AccountSettingsResponse>(initialSettings);
  const [activeTab, setActiveTab] = useState<TabType>("general");
  const [isPending, startTransition] = useTransition();
  const [toastMessage, setToastMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [auditLogs, setAuditLogs] = useState<SettingsAuditLogResponse[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);

  // Form local states
  const [accountForm, setAccountForm] = useState({
    accountName: settings.accountName || "",
    billingEmail: settings.billingEmail || "",
  });

  const [orgForm, setOrgForm] = useState({
    organizationName: settings.organizationName || "",
    logoUrl: settings.logoUrl || "",
    websiteUrl: settings.websiteUrl || "",
    supportEmail: settings.supportEmail || "",
    address: settings.address || "",
    city: settings.city || "",
    state: settings.state || "",
    postalCode: settings.postalCode || "",
    country: settings.country || "",
    industry: settings.industry || "",
  });

  const [brandingForm, setBrandingForm] = useState({
    primaryColor: settings.primaryColor || "#4f46e5",
    secondaryColor: settings.secondaryColor || "#06b6d4",
    faviconUrl: settings.faviconUrl || "",
    emailFooterText: settings.emailFooterText || "",
    emailFooterHtml: settings.emailFooterHtml || "",
    showPoweredBy: settings.showPoweredBy,
  });

  const [locForm, setLocForm] = useState({
    timezone: settings.timezone || "UTC",
    language: settings.language || "en",
    dateFormat: settings.dateFormat || "YYYY_MM_DD",
    timeFormat: settings.timeFormat || "H24",
    currency: settings.currency || "USD",
  });

  const [secForm, setSecForm] = useState({
    twoFactorRequired: settings.twoFactorRequired,
    sessionTimeoutMinutes: settings.sessionTimeoutMinutes || 1440,
    passwordPolicy: settings.passwordPolicy || "STANDARD",
    allowedIpRanges: settings.allowedIpRanges || "",
  });

  const [deliveryForm, setDeliveryForm] = useState({
    defaultSenderIdentityId: settings.defaultSenderIdentityId || "",
    defaultEmailProviderId: settings.defaultEmailProviderId || "",
    defaultSendingDomain: settings.defaultSendingDomain || "",
    warmupEnabled: settings.warmupEnabled ?? false,
    dailySendLimit: settings.dailySendLimit ? String(settings.dailySendLimit) : "",
    bounceRatePauseThreshold: settings.bounceRatePauseThreshold ?? 5,
    complaintRatePauseThreshold: settings.complaintRatePauseThreshold ?? 0.5,
  });

  const [teamForm, setTeamForm] = useState({
    defaultDashboardView: settings.defaultDashboardView || "OVERVIEW",
    defaultCampaignView: settings.defaultCampaignView || "LIST",
    defaultPageSize: settings.defaultPageSize || 10,
    allowMemberInvites: settings.allowMemberInvites,
  });

  const showToast = (type: "success" | "error", text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 4000);
  };

  const copyAccountId = () => {
    navigator.clipboard.writeText(settings.accountId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  const loadAuditLogs = async () => {
    setLoadingAudit(true);
    const res = await getSettingsAuditLogs();
    if (res.success && res.data) {
      setAuditLogs(res.data);
    }
    setLoadingAudit(false);
  };

  // Handlers for Save actions
  const handleSaveAccount = () => {
    startTransition(async () => {
      const res = await updateAccountInfo(accountForm);
      if (res.success && res.data) {
        setSettings(res.data);
        showToast("success", "Account information updated successfully.");
      } else {
        showToast(
          "error",
          res.error || "Failed to update account information.",
        );
      }
    });
  };

  const handleSaveOrg = () => {
    startTransition(async () => {
      const res = await updateOrganizationSettings(orgForm);
      if (res.success && res.data) {
        setSettings(res.data);
        showToast("success", "Organization details saved successfully.");
      } else {
        showToast("error", res.error || "Failed to save organization details.");
      }
    });
  };

  const handleSaveBranding = () => {
    startTransition(async () => {
      const res = await updateBrandingSettings(brandingForm);
      if (res.success && res.data) {
        setSettings(res.data);
        showToast("success", "Branding preferences saved successfully.");
      } else {
        showToast("error", res.error || "Failed to save branding preferences.");
      }
    });
  };

  const handleSaveLocalization = () => {
    startTransition(async () => {
      const res = await updateLocalizationSettings({
        ...locForm,
        dateFormat: locForm.dateFormat as DateFormatType,
        timeFormat: locForm.timeFormat as TimeFormatType,
      });
      if (res.success && res.data) {
        setSettings(res.data);
        showToast("success", "Localization settings saved successfully.");
      } else {
        showToast(
          "error",
          res.error || "Failed to save localization settings.",
        );
      }
    });
  };

  const handleSaveSecurity = () => {
    startTransition(async () => {
      const res = await updateSecuritySettings({
        ...secForm,
        passwordPolicy: secForm.passwordPolicy as PasswordPolicyType,
      });
      if (res.success && res.data) {
        setSettings(res.data);
        showToast("success", "Security configuration saved successfully.");
      } else {
        showToast(
          "error",
          res.error || "Failed to save security configuration.",
        );
      }
    });
  };

  const handleSaveDelivery = () => {
    startTransition(async () => {
      const res = await updateDeliverySettings({
        defaultSenderIdentityId: deliveryForm.defaultSenderIdentityId || null,
        defaultEmailProviderId: deliveryForm.defaultEmailProviderId || null,
        defaultSendingDomain: deliveryForm.defaultSendingDomain || null,
        warmupEnabled: deliveryForm.warmupEnabled,
        dailySendLimit: deliveryForm.dailySendLimit
          ? Number(deliveryForm.dailySendLimit)
          : null,
        bounceRatePauseThreshold: Number(deliveryForm.bounceRatePauseThreshold),
        complaintRatePauseThreshold: Number(
          deliveryForm.complaintRatePauseThreshold,
        ),
      });
      if (res.success && res.data) {
        setSettings(res.data);
        showToast("success", "Delivery defaults updated successfully.");
      } else {
        showToast("error", res.error || "Failed to update delivery defaults.");
      }
    });
  };

  const handleSaveTeam = () => {
    startTransition(async () => {
      const res = await updateTeamSettings({
        defaultDashboardView:
          teamForm.defaultDashboardView as DashboardViewType,
        defaultCampaignView: teamForm.defaultCampaignView as CampaignViewType,
        defaultPageSize: Number(teamForm.defaultPageSize),
        allowMemberInvites: teamForm.allowMemberInvites,
      });
      if (res.success && res.data) {
        setSettings(res.data);
        showToast("success", "Team preferences saved successfully.");
      } else {
        showToast("error", res.error || "Failed to save team preferences.");
      }
    });
  };

  // Autosave handlers for toggles
  const handleToggleNotification = (
    key: keyof AccountSettingsResponse,
    value: boolean,
  ) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    startTransition(async () => {
      const res = await updateNotificationSettings({ [key]: value });
      if (!res.success) {
        showToast("error", "Failed to update notification setting");
        setSettings(settings); // rollback
      }
    });
  };

  const handleNotificationChannelChange = (
    channel: NotificationChannelType,
  ) => {
    const updated = { ...settings, notificationChannel: channel };
    setSettings(updated);
    startTransition(async () => {
      const res = await updateNotificationSettings({
        notificationChannel: channel,
      });
      if (!res.success) {
        showToast("error", "Failed to update notification channel");
        setSettings(settings);
      }
    });
  };

  const handleToggleTracking = (
    key: keyof AccountSettingsResponse,
    value: boolean,
  ) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    startTransition(async () => {
      const res = await updateTrackingSettings({ [key]: value });
      if (!res.success) {
        showToast("error", "Failed to update tracking preference");
        setSettings(settings);
      }
    });
  };

  const handleToggleFeatureFlag = (key: string, value: boolean) => {
    const updatedFlags = { ...(settings.featureFlags || {}), [key]: value };
    setSettings({ ...settings, featureFlags: updatedFlags });
    startTransition(async () => {
      const res = await updateFeatureFlags({ featureFlags: updatedFlags });
      if (!res.success) {
        showToast("error", "Failed to update feature flag");
        setSettings(settings);
      }
    });
  };

  const tabs = [
    { id: "general", label: "General & Account", icon: Building2 },
    { id: "organization", label: "Organization", icon: Building2 },
    { id: "branding", label: "Branding", icon: Palette },
    { id: "localization", label: "Localization", icon: Globe2 },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "tracking", label: "Tracking", icon: Eye },
    { id: "security", label: "Security", icon: Shield },
    { id: "delivery", label: "Delivery Defaults", icon: Send },
    { id: "team", label: "Team", icon: Users },
    { id: "features", label: "Feature Flags", icon: Flag },
    { id: "audit", label: "Audit Logs", icon: History },
  ];

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`flex items-center gap-2 p-3 rounded-lg text-sm font-medium transition-all ${
            toastMessage.type === "success"
              ? "bg-success-subtle text-success-text border border-success/25"
              : "bg-destructive-subtle text-destructive-text border border-destructive/25"
          }`}
        >
          {toastMessage.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Secondary Settings Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border/60 pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as TabType);
                if (tab.id === "audit") loadAuditLogs();
              }}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Contents */}
      <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
        {/* 1. GENERAL & ACCOUNT TAB */}
        {activeTab === "general" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-border/60 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Account Identity & Billing
                </h2>
                <p className="text-sm text-muted-foreground">
                  Core account details separated from organization profile for
                  billing and subscription management.
                </p>
              </div>
              <button
                onClick={handleSaveAccount}
                disabled={isPending}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-base font-medium rounded-lg hover:bg-primary/90 transition-opacity disabled:opacity-50"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Changes
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-muted-foreground mb-1.5">
                  Account Identifier (Tenant ID)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={settings.accountId}
                    className="w-full px-3 py-2 bg-muted/40 border border-border rounded-lg text-base font-mono text-muted-foreground"
                  />
                  <button
                    onClick={copyAccountId}
                    className="p-2 border border-border rounded-lg bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                    title="Copy Account ID"
                  >
                    {copiedId ? (
                      <Check className="h-4 w-4 text-success-text" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Account Name
                </label>
                <input
                  type="text"
                  value={accountForm.accountName}
                  onChange={(e) =>
                    setAccountForm({
                      ...accountForm,
                      accountName: e.target.value,
                    })
                  }
                  placeholder="e.g. Acme Production"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Billing Contact Email
                </label>
                <input
                  type="email"
                  value={accountForm.billingEmail}
                  onChange={(e) =>
                    setAccountForm({
                      ...accountForm,
                      billingEmail: e.target.value,
                    })
                  }
                  placeholder="billing@example.com"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-border/60">
              <h3 className="text-base font-medium text-foreground mb-3">
                Quick Navigation
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Link
                  href="/settings/email-providers"
                  className="flex items-center justify-between p-4 bg-muted/30 border border-border rounded-lg hover:border-primary/50 transition-colors"
                >
                  <div>
                    <h4 className="text-base font-medium text-foreground">
                      Email Providers
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      Configure AWS SES, SMTP, and delivery credentials.
                    </p>
                  </div>
                  <ExternalLink className="h-4 w-4 text-muted-foreground" />
                </Link>

                <Link
                  href="/settings/sender-identities"
                  className="flex items-center justify-between p-4 bg-muted/30 border border-border rounded-lg hover:border-primary/50 transition-colors"
                >
                  <div>
                    <h4 className="text-base font-medium text-foreground">
                      Sender Identities
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      Manage verified From addresses and reply-to routes.
                    </p>
                  </div>
                  <ExternalLink className="h-4 w-4 text-muted-foreground" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* 2. ORGANIZATION TAB */}
        {activeTab === "organization" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-border/60 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Organization Profile
                </h2>
                <p className="text-sm text-muted-foreground">
                  Company details displayed in compliance footers and public
                  receipts.
                </p>
              </div>
              <button
                onClick={handleSaveOrg}
                disabled={isPending}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-base font-medium rounded-lg hover:bg-primary/90 transition-opacity disabled:opacity-50"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Changes
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Organization Name *
                </label>
                <input
                  type="text"
                  value={orgForm.organizationName}
                  onChange={(e) =>
                    setOrgForm({ ...orgForm, organizationName: e.target.value })
                  }
                  placeholder="Acme Corp"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Company Website
                </label>
                <input
                  type="url"
                  value={orgForm.websiteUrl}
                  onChange={(e) =>
                    setOrgForm({ ...orgForm, websiteUrl: e.target.value })
                  }
                  placeholder="https://example.com"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Support Email
                </label>
                <input
                  type="email"
                  value={orgForm.supportEmail}
                  onChange={(e) =>
                    setOrgForm({ ...orgForm, supportEmail: e.target.value })
                  }
                  placeholder="support@example.com"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Logo URL
                </label>
                <input
                  type="url"
                  value={orgForm.logoUrl}
                  onChange={(e) =>
                    setOrgForm({ ...orgForm, logoUrl: e.target.value })
                  }
                  placeholder="https://example.com/logo.png"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Physical Address (Anti-Spam CAN-SPAM Compliance)
                </label>
                <input
                  type="text"
                  value={orgForm.address}
                  onChange={(e) =>
                    setOrgForm({ ...orgForm, address: e.target.value })
                  }
                  placeholder="123 Market St, Suite 400"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  City
                </label>
                <input
                  type="text"
                  value={orgForm.city}
                  onChange={(e) =>
                    setOrgForm({ ...orgForm, city: e.target.value })
                  }
                  placeholder="San Francisco"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  State / Province
                </label>
                <input
                  type="text"
                  value={orgForm.state}
                  onChange={(e) =>
                    setOrgForm({ ...orgForm, state: e.target.value })
                  }
                  placeholder="CA"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Postal / Zip Code
                </label>
                <input
                  type="text"
                  value={orgForm.postalCode}
                  onChange={(e) =>
                    setOrgForm({ ...orgForm, postalCode: e.target.value })
                  }
                  placeholder="94105"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Country
                </label>
                <input
                  type="text"
                  value={orgForm.country}
                  onChange={(e) =>
                    setOrgForm({ ...orgForm, country: e.target.value })
                  }
                  placeholder="United States"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
          </div>
        )}

        {/* 3. BRANDING TAB */}
        {activeTab === "branding" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-border/60 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Branding & Styles
                </h2>
                <p className="text-sm text-muted-foreground">
                  Customize themes, color accents, and default email template
                  signatures.
                </p>
              </div>
              <button
                onClick={handleSaveBranding}
                disabled={isPending}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-base font-medium rounded-lg hover:bg-primary/90 transition-opacity disabled:opacity-50"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Changes
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Primary Brand Color
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={brandingForm.primaryColor}
                    onChange={(e) =>
                      setBrandingForm({
                        ...brandingForm,
                        primaryColor: e.target.value,
                      })
                    }
                    className="h-9 w-12 rounded border border-border cursor-pointer bg-background"
                  />
                  <input
                    type="text"
                    value={brandingForm.primaryColor}
                    onChange={(e) =>
                      setBrandingForm({
                        ...brandingForm,
                        primaryColor: e.target.value,
                      })
                    }
                    className="w-32 px-3 py-2 bg-background border border-border rounded-lg text-base font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Secondary Accent Color
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={brandingForm.secondaryColor}
                    onChange={(e) =>
                      setBrandingForm({
                        ...brandingForm,
                        secondaryColor: e.target.value,
                      })
                    }
                    className="h-9 w-12 rounded border border-border cursor-pointer bg-background"
                  />
                  <input
                    type="text"
                    value={brandingForm.secondaryColor}
                    onChange={(e) =>
                      setBrandingForm({
                        ...brandingForm,
                        secondaryColor: e.target.value,
                      })
                    }
                    className="w-32 px-3 py-2 bg-background border border-border rounded-lg text-base font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Custom Email Footer Text
                </label>
                <textarea
                  rows={3}
                  value={brandingForm.emailFooterText}
                  onChange={(e) =>
                    setBrandingForm({
                      ...brandingForm,
                      emailFooterText: e.target.value,
                    })
                  }
                  placeholder="You are receiving this email because you subscribed to updates..."
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Email Footer (HTML Compliance Snippet)
                </label>
                <textarea
                  rows={4}
                  value={brandingForm.emailFooterHtml}
                  onChange={(e) =>
                    setBrandingForm({
                      ...brandingForm,
                      emailFooterHtml: e.target.value,
                    })
                  }
                  placeholder="<p>Sent by {{company_name}} • {{company_address}}</p><p><a href='{{unsubscribe_url}}'>Unsubscribe</a></p>"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <p className="text-sm text-muted-foreground mt-1">
                  Optional custom HTML footer injected before the closing body tag (variables: {"{{company_name}}"}, {"{{company_address}}"}, {"{{unsubscribe_url}}"}).
                </p>
              </div>

              <div className="md:col-span-2 flex items-center justify-between p-4 bg-muted/20 border border-border rounded-lg">
                <div>
                  <label
                    htmlFor="setting-show-powered-by"
                    className="text-base font-medium text-foreground cursor-pointer"
                  >
                    Show Powered by Branding
                  </label>
                  <p className="text-sm text-muted-foreground">
                    Display badge in email footers and public forms.
                  </p>
                </div>
                <Switch
                  id="setting-show-powered-by"
                  checked={brandingForm.showPoweredBy}
                  onCheckedChange={(checked) =>
                    setBrandingForm({
                      ...brandingForm,
                      showPoweredBy: checked,
                    })
                  }
                />
              </div>
            </div>
          </div>
        )}

        {/* 4. LOCALIZATION TAB */}
        {activeTab === "localization" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-border/60 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Regional & Localization Settings
                </h2>
                <p className="text-sm text-muted-foreground">
                  Timezones, date formatting, and regional preferences applied
                  across reports and schedules.
                </p>
              </div>
              <button
                onClick={handleSaveLocalization}
                disabled={isPending}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-base font-medium rounded-lg hover:bg-primary/90 transition-opacity disabled:opacity-50"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Changes
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="setting-timezone"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Primary Timezone
                </label>
                <Select
                  value={locForm.timezone}
                  onValueChange={(value) =>
                    setLocForm({ ...locForm, timezone: value })
                  }
                >
                  <SelectTrigger id="setting-timezone">
                    <SelectValue placeholder="Select timezone" />
                  </SelectTrigger>
                  <SelectContent>
                    {TIMEZONES.map((tz) => (
                      <SelectItem key={tz} value={tz}>
                        {tz}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label
                  htmlFor="setting-language"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Language
                </label>
                <Select
                  value={locForm.language}
                  onValueChange={(value) =>
                    setLocForm({ ...locForm, language: value })
                  }
                >
                  <SelectTrigger id="setting-language">
                    <SelectValue placeholder="Select language" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English (US)</SelectItem>
                    <SelectItem value="en-GB">English (UK)</SelectItem>
                    <SelectItem value="es">Español</SelectItem>
                    <SelectItem value="fr">Français</SelectItem>
                    <SelectItem value="de">Deutsch</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Date Format
                </label>
                <div className="flex gap-4">
                  {[
                    { label: "YYYY-MM-DD", value: "YYYY_MM_DD" },
                    { label: "MM/DD/YYYY", value: "MM_DD_YYYY" },
                    { label: "DD/MM/YYYY", value: "DD_MM_YYYY" },
                  ].map((fmt) => (
                    <label
                      key={fmt.value}
                      className="flex items-center gap-2 text-base cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="dateFormat"
                        value={fmt.value}
                        checked={locForm.dateFormat === fmt.value}
                        onChange={(e) =>
                          setLocForm({
                            ...locForm,
                            dateFormat: e.target.value as DateFormatType,
                          })
                        }
                        className="text-primary focus:ring-primary"
                      />
                      {fmt.label}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Time Format
                </label>
                <div className="flex gap-4">
                  {[
                    { label: "24-hour (14:30)", value: "H24" },
                    { label: "12-hour (2:30 PM)", value: "H12" },
                  ].map((fmt) => (
                    <label
                      key={fmt.value}
                      className="flex items-center gap-2 text-base cursor-pointer"
                    >
                      <input
                        type="radio"
                        name="timeFormat"
                        value={fmt.value}
                        checked={locForm.timeFormat === fmt.value}
                        onChange={(e) =>
                          setLocForm({
                            ...locForm,
                            timeFormat: e.target.value as TimeFormatType,
                          })
                        }
                        className="text-primary focus:ring-primary"
                      />
                      {fmt.label}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Currency
                </label>
                <input
                  type="text"
                  value={locForm.currency}
                  onChange={(e) =>
                    setLocForm({
                      ...locForm,
                      currency: e.target.value.toUpperCase(),
                    })
                  }
                  maxLength={4}
                  className="w-32 px-3 py-2 bg-background border border-border rounded-lg text-base font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>
          </div>
        )}

        {/* 5. NOTIFICATIONS TAB */}
        {activeTab === "notifications" && (
          <div className="space-y-6">
            <div className="border-b border-border/60 pb-4">
              <h2 className="text-lg font-semibold text-foreground">
                Notification Preferences
              </h2>
              <p className="text-sm text-muted-foreground">
                Control system alerts, background job completions, and delivery
                channels (instant autosave).
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="setting-notification-channel"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Notification Delivery Channel
                </label>
                <Select
                  value={settings.notificationChannel}
                  onValueChange={(value) =>
                    handleNotificationChannelChange(
                      value as NotificationChannelType,
                    )
                  }
                >
                  <SelectTrigger id="setting-notification-channel">
                    <SelectValue placeholder="Select notification channel" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EMAIL">Email Only</SelectItem>
                    <SelectItem value="IN_APP">In-App Only</SelectItem>
                    <SelectItem value="BOTH">Both Email &amp; In-App</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Recipient Notification Email
                </label>
                <input
                  type="email"
                  defaultValue={settings.notificationEmail || ""}
                  onBlur={(e) => {
                    if (e.target.value !== (settings.notificationEmail || "")) {
                      startTransition(async () => {
                        const res = await updateNotificationSettings({
                          notificationEmail: e.target.value,
                        });
                        if (res.success && res.data) {
                          setSettings(res.data);
                          showToast("success", "Notification email updated.");
                        }
                      });
                    }
                  }}
                  placeholder="alerts@example.com"
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-border/60">
              <h3 className="text-base font-medium text-foreground mb-2">
                Event Triggers
              </h3>
              {[
                {
                  key: "notifyCampaignCompleted",
                  label: "Campaign Dispatch Completed",
                  desc: "Notify when all recipient chunks are sent.",
                },
                {
                  key: "notifyCampaignFailed",
                  label: "Campaign Delivery Failures",
                  desc: "Notify if a campaign encounters severe sending errors.",
                },
                {
                  key: "notifyImportFinished",
                  label: "Contact Import Finished",
                  desc: "Notify when CSV background import jobs complete.",
                },
                {
                  key: "notifyExportFinished",
                  label: "Contact/Report Export Finished",
                  desc: "Notify when CSV reports are ready for download.",
                },
                {
                  key: "notifyAutomationFailed",
                  label: "Automation Execution Failure",
                  desc: "Notify when an automation node fails after max retries.",
                },
                {
                  key: "notifyDomainVerification",
                  label: "Domain Verification Status",
                  desc: "Notify when DNS or SES verification changes.",
                },
                {
                  key: "notifySecurityAlerts",
                  label: "Security & Policy Alerts",
                  desc: "Notify on password updates or unusual logins.",
                },
              ].map((item) => {
                const isChecked =
                  !!settings[item.key as keyof AccountSettingsResponse];
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between p-3.5 bg-muted/20 border border-border rounded-lg"
                  >
                    <div>
                      <label
                        htmlFor={`setting-notif-${item.key}`}
                        className="text-base font-medium text-foreground cursor-pointer"
                      >
                        {item.label}
                      </label>
                      <div className="text-sm text-muted-foreground">
                        {item.desc}
                      </div>
                    </div>
                    <Switch
                      id={`setting-notif-${item.key}`}
                      checked={isChecked}
                      onCheckedChange={(checked) =>
                        handleToggleNotification(
                          item.key as keyof AccountSettingsResponse,
                          checked,
                        )
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 6. TRACKING TAB */}
        {activeTab === "tracking" && (
          <div className="space-y-6">
            <div className="border-b border-border/60 pb-4">
              <h2 className="text-lg font-semibold text-foreground">
                Engagement Tracking Defaults
              </h2>
              <p className="text-sm text-muted-foreground">
                Configure default tracking behaviors applied to newly created
                campaigns and automation steps.
              </p>
            </div>

            <div className="space-y-3">
              {[
                {
                  key: "trackOpens",
                  label: "Track Email Opens",
                  desc: "Appends 1x1 transparent tracking pixel in email bodies.",
                },
                {
                  key: "trackClicks",
                  label: "Track Link Clicks",
                  desc: "Rewrites email hyperlinks through the tracking redirect service.",
                },
                {
                  key: "trackReplies",
                  label: "Track Recipient Replies",
                  desc: "Routes reply-to tracking if supported by the provider.",
                },
                {
                  key: "trackBounces",
                  label: "Track Bounces",
                  desc: "Processes bounce notifications from delivery providers.",
                },
                {
                  key: "trackComplaints",
                  label: "Track Spam Complaints",
                  desc: "Marks contacts complained when spam flags are raised.",
                },
                {
                  key: "trackUnsubscribes",
                  label: "Track Unsubscribes",
                  desc: "Appends one-click unsubscribe links and headers.",
                },
              ].map((item) => {
                const isChecked =
                  !!settings[item.key as keyof AccountSettingsResponse];
                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between p-3.5 bg-muted/20 border border-border rounded-lg"
                  >
                    <div>
                      <label
                        htmlFor={`setting-track-${item.key}`}
                        className="text-base font-medium text-foreground cursor-pointer"
                      >
                        {item.label}
                      </label>
                      <div className="text-sm text-muted-foreground">
                        {item.desc}
                      </div>
                    </div>
                    <Switch
                      id={`setting-track-${item.key}`}
                      checked={isChecked}
                      onCheckedChange={(checked) =>
                        handleToggleTracking(
                          item.key as keyof AccountSettingsResponse,
                          checked,
                        )
                      }
                    />
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-border/60">
              <label className="block text-sm font-medium text-foreground mb-1.5">
                Tracking Domain
              </label>

              <div className="flex flex-col md:flex-row gap-4">
                <div className="w-full md:w-1/2">
                  <Select
                    value={settings.trackingDomainId || "__none__"}
                    onValueChange={(value) => {
                      const newId = value === "__none__" ? null : value;
                      const updated = { ...settings, trackingDomainId: newId };
                      setSettings(updated);
                      startTransition(async () => {
                        const res = await updateTrackingSettings({
                          trackingDomainId: newId,
                        });
                        if (res.success && res.data) {
                          setSettings(res.data);
                          showToast("success", "Tracking domain updated.");
                        } else {
                          showToast(
                            "error",
                            res.error || "Failed to update tracking domain.",
                          );
                          setSettings(settings); // rollback
                        }
                      });
                    }}
                  >
                    <SelectTrigger id="setting-tracking-domain">
                      <SelectValue placeholder="-- No Tracking Domain --" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">
                        -- No Tracking Domain --
                      </SelectItem>
                      {verifiedTrackingDomains.map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.domain}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-sm text-muted-foreground mt-1">
                    Select a verified domain with TRACKING purpose to improve
                    deliverability and trust.
                  </p>
                </div>

                <div className="w-full md:w-1/2">
                  <label className="block text-sm font-medium text-muted-foreground mb-1">
                    Computed CNAME Target
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={settings.customTrackingDomain || "N/A"}
                    className="w-full px-3 py-2 bg-muted/40 border border-border rounded-lg text-base font-mono text-muted-foreground"
                  />
                  <p className="text-sm text-muted-foreground mt-1">
                    This value is automatically computed by the system based on
                    your selection.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 7. SECURITY TAB */}
        {activeTab === "security" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-border/60 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Security Policies
                </h2>
                <p className="text-sm text-muted-foreground">
                  Account session security, password rules, and IP access
                  constraints.
                </p>
              </div>
              <button
                onClick={handleSaveSecurity}
                disabled={isPending}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-base font-medium rounded-lg hover:bg-primary/90 transition-opacity disabled:opacity-50"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Changes
              </button>
            </div>

            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 bg-muted/20 border border-border rounded-lg">
                <div>
                  <label
                    htmlFor="setting-2fa-required"
                    className="text-base font-medium text-foreground cursor-pointer"
                  >
                    Require Two-Factor Authentication (2FA)
                  </label>
                  <p className="text-sm text-muted-foreground">
                    Enforce TOTP authenticator app verification for all team
                    members.
                  </p>
                </div>
                <Switch
                  id="setting-2fa-required"
                  checked={secForm.twoFactorRequired}
                  onCheckedChange={(checked) =>
                    setSecForm({
                      ...secForm,
                      twoFactorRequired: checked,
                    })
                  }
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Session Timeout (Minutes)
                  </label>
                  <input
                    type="number"
                    min={15}
                    max={10080}
                    value={secForm.sessionTimeoutMinutes}
                    onChange={(e) =>
                      setSecForm({
                        ...secForm,
                        sessionTimeoutMinutes: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-base tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <p className="text-sm text-muted-foreground mt-1">
                    Default 1440 min (24 hours). Minimum 15 min.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="setting-password-policy"
                    className="block text-sm font-medium text-foreground mb-1.5"
                  >
                    Password Complexity Policy
                  </label>
                  <Select
                    value={secForm.passwordPolicy}
                    onValueChange={(value) =>
                      setSecForm({
                        ...secForm,
                        passwordPolicy: value as PasswordPolicyType,
                      })
                    }
                  >
                    <SelectTrigger id="setting-password-policy">
                      <SelectValue placeholder="Select password policy" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="STANDARD">
                        Standard (Min 8 chars, 1 number)
                      </SelectItem>
                      <SelectItem value="STRONG">
                        Strong (Min 10 chars, uppercase, lowercase, numbers)
                      </SelectItem>
                      <SelectItem value="STRICT">
                        Strict (Min 12 chars, uppercase, lowercase, numbers,
                        symbols)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Allowed IP Ranges (Optional)
                  </label>
                  <input
                    type="text"
                    value={secForm.allowedIpRanges}
                    onChange={(e) =>
                      setSecForm({
                        ...secForm,
                        allowedIpRanges: e.target.value,
                      })
                    }
                    placeholder="e.g. 192.168.1.0/24, 10.0.0.0/8"
                    className="w-full px-3 py-2 bg-background border border-border rounded-lg text-base font-mono focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <p className="text-sm text-muted-foreground mt-1">
                    Comma-separated list of IPv4/IPv6 CIDRs. Leave blank to
                    allow any IP.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 8. DELIVERY DEFAULTS TAB */}
        {activeTab === "delivery" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-border/60 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Default Delivery Infrastructure
                </h2>
                <p className="text-sm text-muted-foreground">
                  Select the default sender identity and email provider
                  preselected on new campaigns and workflows.
                </p>
              </div>
              <button
                onClick={handleSaveDelivery}
                disabled={isPending}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-base font-medium rounded-lg hover:bg-primary/90 transition-opacity disabled:opacity-50"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Changes
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="setting-default-sender"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Default Sender Identity
                </label>
                <Select
                  value={deliveryForm.defaultSenderIdentityId || "__none__"}
                  onValueChange={(value) =>
                    setDeliveryForm({
                      ...deliveryForm,
                      defaultSenderIdentityId:
                        value === "__none__" ? "" : value,
                    })
                  }
                >
                  <SelectTrigger id="setting-default-sender">
                    <SelectValue placeholder="-- No Default Sender Identity --" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">
                      -- No Default Sender Identity --
                    </SelectItem>
                    {verifiedSenders.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name} ({s.email}) — [{s.status}]
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex items-center justify-between mt-1.5">
                  <span className="text-sm text-muted-foreground">
                    Only verified sender identities are listed.
                  </span>
                  <Link
                    href="/settings/sender-identities"
                    className="text-sm text-primary hover:underline"
                  >
                    Manage Senders &rarr;
                  </Link>
                </div>
              </div>

              <div>
                <label
                  htmlFor="setting-default-provider"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Default Email Provider
                </label>
                <Select
                  value={deliveryForm.defaultEmailProviderId || "__none__"}
                  onValueChange={(value) =>
                    setDeliveryForm({
                      ...deliveryForm,
                      defaultEmailProviderId: value === "__none__" ? "" : value,
                    })
                  }
                >
                  <SelectTrigger id="setting-default-provider">
                    <SelectValue placeholder="-- No Default Email Provider --" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">
                      -- No Default Email Provider --
                    </SelectItem>
                    {activeProviders.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name} ({p.type}) — [{p.status}]
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex items-center justify-between mt-1.5">
                  <span className="text-sm text-muted-foreground">
                    Only active delivery providers are listed.
                  </span>
                  <Link
                    href="/settings/email-providers"
                    className="text-sm text-primary hover:underline"
                  >
                    Manage Providers &rarr;
                  </Link>
                </div>
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="setting-default-domain"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Default Sending Domain
                </label>
                <div className="w-full md:w-1/2">
                  <Select
                    value={deliveryForm.defaultSendingDomain || "__none__"}
                    onValueChange={(value) =>
                      setDeliveryForm({
                        ...deliveryForm,
                        defaultSendingDomain: value === "__none__" ? "" : value,
                      })
                    }
                  >
                    <SelectTrigger id="setting-default-domain">
                      <SelectValue placeholder="-- No Default Sending Domain --" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">
                        -- No Default Sending Domain --
                      </SelectItem>
                      {verifiedSendingDomains.map((d) => (
                        <SelectItem key={d.id} value={d.domain}>
                          {d.domain}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center justify-between w-full md:w-1/2 mt-1.5">
                  <span className="text-sm text-muted-foreground">
                    Verified sending domain used for DKIM signature alignment.
                  </span>
                  <Link
                    href="/settings/domains"
                    className="text-sm text-primary hover:underline ml-4"
                  >
                    Manage Domains &rarr;
                  </Link>
                </div>
              </div>

              <div className="pt-4 border-t border-border/60 space-y-4">
                <div>
                  <h3 className="text-base font-medium text-foreground">
                    IP Warmup &amp; Reputation Guardrails
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Throttle daily outbound campaign volume and automatically pause campaigns that exceed bounce or complaint thresholds.
                  </p>
                </div>

                <div className="flex items-center justify-between p-4 bg-muted/20 border border-border rounded-lg">
                  <div>
                    <label
                      htmlFor="setting-warmup-enabled"
                      className="text-base font-medium text-foreground cursor-pointer"
                    >
                      Enable Daily Warmup Cap
                    </label>
                    <p className="text-sm text-muted-foreground">
                      Enforce a maximum number of campaign emails sent per UTC day across this workspace.
                    </p>
                  </div>
                  <Switch
                    id="setting-warmup-enabled"
                    checked={deliveryForm.warmupEnabled}
                    onCheckedChange={(checked) =>
                      setDeliveryForm({
                        ...deliveryForm,
                        warmupEnabled: checked,
                      })
                    }
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Daily Send Limit
                    </label>
                    <input
                      type="number"
                      min={1}
                      placeholder="e.g. 5000"
                      value={deliveryForm.dailySendLimit}
                      onChange={(e) =>
                        setDeliveryForm({
                          ...deliveryForm,
                          dailySendLimit: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 bg-background border border-border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Auto-Pause Bounce Rate (%)
                    </label>
                    <input
                      type="number"
                      min={0.5}
                      max={50}
                      step={0.5}
                      value={deliveryForm.bounceRatePauseThreshold}
                      onChange={(e) =>
                        setDeliveryForm({
                          ...deliveryForm,
                          bounceRatePauseThreshold: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 bg-background border border-border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">
                      Auto-Pause Complaint Rate (%)
                    </label>
                    <input
                      type="number"
                      min={0.05}
                      max={10}
                      step={0.05}
                      value={deliveryForm.complaintRatePauseThreshold}
                      onChange={(e) =>
                        setDeliveryForm({
                          ...deliveryForm,
                          complaintRatePauseThreshold: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 bg-background border border-border rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 9. TEAM TAB */}
        {activeTab === "team" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/20 bg-primary/5 p-4">
              <div>
                <h3 className="text-base font-semibold text-foreground">
                  Manage Workspace Team &amp; Invitations
                </h3>
                <p className="text-sm text-muted-foreground">
                  Invite teammates, assign Admin or Member roles, and revoke pending invitations.
                </p>
              </div>
              <Link
                href="/settings/team"
                className="px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90"
              >
                Manage Team Members &amp; Invites &rarr;
              </Link>
            </div>
            <div className="flex items-center justify-between border-b border-border/60 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Team & Workspace Defaults
                </h2>
                <p className="text-sm text-muted-foreground">
                  Default views, pagination thresholds, and collaboration
                  settings for your workspace.
                </p>
              </div>
              <button
                onClick={handleSaveTeam}
                disabled={isPending}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground text-base font-medium rounded-lg hover:bg-primary/90 transition-opacity disabled:opacity-50"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Changes
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label
                  htmlFor="setting-dashboard-view"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Default Dashboard View
                </label>
                <Select
                  value={teamForm.defaultDashboardView}
                  onValueChange={(value) =>
                    setTeamForm({
                      ...teamForm,
                      defaultDashboardView: value as DashboardViewType,
                    })
                  }
                >
                  <SelectTrigger id="setting-dashboard-view">
                    <SelectValue placeholder="Select dashboard view" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OVERVIEW">
                      Overview &amp; KPI Cards
                    </SelectItem>
                    <SelectItem value="CAMPAIGNS">Campaigns Feed</SelectItem>
                    <SelectItem value="AUDIENCE">
                      Audience &amp; Contacts
                    </SelectItem>
                    <SelectItem value="REPORTS">Analytics Reports</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label
                  htmlFor="setting-campaign-view"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Default Campaign View
                </label>
                <Select
                  value={teamForm.defaultCampaignView}
                  onValueChange={(value) =>
                    setTeamForm({
                      ...teamForm,
                      defaultCampaignView: value as CampaignViewType,
                    })
                  }
                >
                  <SelectTrigger id="setting-campaign-view">
                    <SelectValue placeholder="Select campaign view" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LIST">List View</SelectItem>
                    <SelectItem value="GRID">Grid Cards</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label
                  htmlFor="setting-page-size"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Default Page Size
                </label>
                <Select
                  value={String(teamForm.defaultPageSize)}
                  onValueChange={(value) =>
                    setTeamForm({
                      ...teamForm,
                      defaultPageSize: Number(value),
                    })
                  }
                >
                  <SelectTrigger id="setting-page-size">
                    <SelectValue placeholder="Select page size" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10 items per page</SelectItem>
                    <SelectItem value="25">25 items per page</SelectItem>
                    <SelectItem value="50">50 items per page</SelectItem>
                    <SelectItem value="100">100 items per page</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between p-4 bg-muted/20 border border-border rounded-lg md:col-span-2">
                <div>
                  <label
                    htmlFor="setting-allow-invites"
                    className="text-base font-medium text-foreground cursor-pointer"
                  >
                    Allow Member Invitations
                  </label>
                  <p className="text-sm text-muted-foreground">
                    Permit administrators and managers to invite new team
                    members.
                  </p>
                </div>
                <Switch
                  id="setting-allow-invites"
                  checked={teamForm.allowMemberInvites}
                  onCheckedChange={(checked) =>
                    setTeamForm({
                      ...teamForm,
                      allowMemberInvites: checked,
                    })
                  }
                />
              </div>
            </div>
          </div>
        )}

        {/* 10. FEATURE FLAGS TAB */}
        {activeTab === "features" && (
          <div className="space-y-6">
            <div className="border-b border-border/60 pb-4">
              <h2 className="text-lg font-semibold text-foreground">
                Feature Flags & Beta Capabilities
              </h2>
              <p className="text-sm text-muted-foreground">
                Staged capability rollouts and plan-based features enabled on
                this account.
              </p>
            </div>

            <div className="space-y-3">
              {[
                {
                  key: "enableAiAssistant",
                  label: "AI Copywriting Assistant",
                  desc: "Enable AI-powered subject line and email body suggestions.",
                },
                {
                  key: "enableCustomDomains",
                  label: "Branded Custom Tracking Domains",
                  desc: "Support white-label DNS tracking CNAME records.",
                },
                {
                  key: "enableAdvancedAutomation",
                  label: "Advanced Workflow Canvas",
                  desc: "Unlock multi-branch automation triggers and condition evaluators.",
                },
                {
                  key: "enableSso",
                  label: "Enterprise Single Sign-On (SAML/SSO)",
                  desc: "Enforce enterprise SAML or OIDC login flows.",
                },
              ].map((flag) => {
                const isChecked = !!(settings.featureFlags || {})[flag.key];
                return (
                  <div
                    key={flag.key}
                    className="flex items-center justify-between p-3.5 bg-muted/20 border border-border rounded-lg"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Sparkles className="h-3.5 w-3.5 text-primary" />
                        <label
                          htmlFor={`setting-flag-${flag.key}`}
                          className="text-base font-medium text-foreground cursor-pointer"
                        >
                          {flag.label}
                        </label>
                      </div>
                      <div className="text-sm text-muted-foreground mt-0.5">
                        {flag.desc}
                      </div>
                    </div>
                    <Switch
                      id={`setting-flag-${flag.key}`}
                      checked={isChecked}
                      onCheckedChange={(checked) =>
                        handleToggleFeatureFlag(flag.key, checked)
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 11. AUDIT LOGS TAB */}
        {activeTab === "audit" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-border/60 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  Settings Audit Trail
                </h2>
                <p className="text-sm text-muted-foreground">
                  Complete history of configuration updates, timestamps, and
                  actors.
                </p>
              </div>
              <button
                onClick={loadAuditLogs}
                disabled={loadingAudit}
                className="flex items-center gap-2 px-3 py-1.5 bg-muted hover:bg-muted/80 text-foreground text-sm font-medium rounded-lg transition-colors"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loadingAudit ? "animate-spin" : ""}`}
                />
                Refresh
              </button>
            </div>

            {loadingAudit ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : auditLogs.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-base">
                No audit logs recorded yet. Changes to settings will appear
                here.
              </div>
            ) : (
              <div className="overflow-hidden border border-border rounded-lg">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Timestamp</TableHead>
                      <TableHead>Section</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Changed By</TableHead>
                      <TableHead>IP Address</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {auditLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="text-sm text-muted-foreground whitespace-nowrap tabular-nums">
                          {new Date(log.createdAt).toLocaleString()}
                        </TableCell>
                        <TableCell className="font-mono text-sm text-primary font-medium">
                          {log.section}
                        </TableCell>
                        <TableCell className="text-sm font-semibold">
                          {log.action}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {log.changedBy || "System"}
                        </TableCell>
                        <TableCell className="text-sm font-mono text-muted-foreground tabular-nums">
                          {log.ipAddress || "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
