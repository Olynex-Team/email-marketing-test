import { getAccountSettings } from '../../../lib/actions/settings';
import { getSenderIdentities } from '../../../lib/actions/sender-identities';
import { getEmailProviders } from '../../../lib/actions/email-providers';
import { getDomains } from '../../../lib/actions/domains';
import { SettingsClient } from './settings-client';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const [settingsRes, sendersRes, providersRes, domainsRes] = await Promise.all([
    getAccountSettings(),
    getSenderIdentities({ limit: 100 }),
    getEmailProviders({ limit: 100 }),
    getDomains(),
  ]);

  const defaultFallbackSettings = {
    id: '',
    accountId: 'default',
    accountName: 'Default Account',
    billingEmail: null,
    organizationName: 'My Organization',
    logoUrl: null,
    websiteUrl: null,
    supportEmail: null,
    address: null,
    city: null,
    state: null,
    postalCode: null,
    country: null,
    industry: null,
    primaryColor: '#4f46e5',
    secondaryColor: '#06b6d4',
    faviconUrl: null,
    emailFooterText: null,
    emailFooterHtml: null,
    showPoweredBy: true,
    timezone: 'UTC',
    language: 'en',
    dateFormat: 'YYYY_MM_DD' as const,
    timeFormat: 'H24' as const,
    currency: 'USD',
    notifyCampaignCompleted: true,
    notifyCampaignFailed: true,
    notifyImportFinished: true,
    notifyExportFinished: true,
    notifyAutomationFailed: true,
    notifyDomainVerification: true,
    notifySecurityAlerts: true,
    notificationEmail: null,
    notificationChannel: 'EMAIL' as const,
    trackOpens: true,
    trackClicks: true,
    trackReplies: false,
    trackBounces: true,
    trackComplaints: true,
    trackUnsubscribes: true,
    trackingDomainId: null,
    customTrackingDomain: null,
    twoFactorRequired: false,
    sessionTimeoutMinutes: 1440,
    passwordPolicy: 'STANDARD' as const,
    allowedIpRanges: null,
    defaultSenderIdentityId: null,
    defaultEmailProviderId: null,
    defaultSendingDomain: null,
    defaultDashboardView: 'OVERVIEW' as const,
    defaultCampaignView: 'LIST' as const,
    defaultPageSize: 10,
    allowMemberInvites: true,
    featureFlags: {},
    preferences: {},
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const initialSettings = settingsRes.success && settingsRes.data ? settingsRes.data : defaultFallbackSettings;

  const verifiedSenders =
    sendersRes.success && sendersRes.data?.items
      ? sendersRes.data.items
          .filter((s) => s.status === 'VERIFIED')
          .map((s) => ({
            id: s.id,
            name: s.name,
            email: s.email,
            status: s.status,
          }))
      : [];

  const activeProviders =
    providersRes.success && providersRes.data?.items
      ? providersRes.data.items
          .filter((p) => p.status === 'ACTIVE')
          .map((p) => ({
            id: p.id,
            name: p.name,
            type: p.type,
            status: p.status,
          }))
      : [];

  const verifiedTrackingDomains =
    domainsRes.success && domainsRes.data
      ? domainsRes.data
          .filter(
            (d) =>
              d.status === 'ACTIVE' &&
              d.verificationStatus === 'VERIFIED' &&
              d.purposes.includes('TRACKING')
          )
          .map((d) => ({
            id: d.id,
            domain: d.domain,
          }))
      : [];

  const verifiedSendingDomains =
    domainsRes.success && domainsRes.data
      ? domainsRes.data
          .filter(
            (d) =>
              d.status === 'ACTIVE' &&
              d.verificationStatus === 'VERIFIED' &&
              d.purposes.includes('SENDING')
          )
          .map((d) => ({
            id: d.id,
            domain: d.domain,
          }))
      : [];

  return (
    <div className="container max-w-6xl mx-auto py-6">
      <SettingsClient
        initialSettings={initialSettings}
        verifiedSenders={verifiedSenders}
        activeProviders={activeProviders}
        verifiedTrackingDomains={verifiedTrackingDomains}
        verifiedSendingDomains={verifiedSendingDomains}
      />
    </div>
  );
}
