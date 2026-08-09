# Domain Verification

Version: 1.0

---

# Goal

Provide a centralized domain verification and email authentication system that
allows accounts to verify ownership of sending and tracking domains and ensures
that only verified domains can be used by the email delivery infrastructure.

The Domain Verification module is the authoritative source of truth for domain
ownership and authentication status.

It must integrate with:

- Email Providers
- Sender Identities
- Campaigns
- Settings
- Inbox Tracking
- Reports
- Public API

The module must not create a separate email sending system.

---

# Dependencies

Requires

- Authentication
- Settings
- Email Providers
- Sender Identities
- Campaigns
- Inbox Tracking
- Audit Logs

Provides

- Domain Ownership Verification
- DKIM Verification
- SPF Detection
- DMARC Detection
- Custom Tracking Domain Verification
- Optional Custom MAIL FROM Configuration
- Verified Domain Status

Used By

- Sender Identities
- Campaigns
- Settings
- Inbox Tracking
- Public API
- Future Transactional Email API

---

# Scope

The module is responsible for:

- Adding domains
- Normalizing domains
- Verifying domain ownership
- Generating/displaying required DNS records
- Checking DNS records
- Tracking verification status
- Tracking DKIM status
- Detecting SPF configuration
- Detecting DMARC configuration
- Supporting provider-specific domain verification
- Supporting custom tracking domains
- Supporting provider-specific MAIL FROM configuration
- Preventing unverified domains from being used for sending
- Maintaining domain verification audit history

---

# Not Included

The following are intentionally NOT included in Version 1:

- Automatic DNS provider integration
- Automatic DNS record creation
- Domain purchasing
- Domain registration
- AI deliverability analysis
- Deliverability scoring
- Billing restrictions
- Dedicated DNS management platform
- Email sending implementation
- Provider credential management
- Custom domain website hosting
- Advanced DNS recommendations
- Automatic SPF record modification
- Automatic DMARC policy modification

---

# Domain Types

The platform supports these domain purposes:

- SENDING
- TRACKING
- MAIL_FROM

A single verified domain may support more than one purpose.

Example:

example.com

can be used for:

- Sending
- DKIM authentication
- SPF authentication
- DMARC alignment

A subdomain may separately be used for:

track.example.com bounce.example.com

---

# Domain Lifecycle

A domain follows an explicit lifecycle.

Possible states:

- PENDING
- VERIFYING
- VERIFIED
- ACTIVE
- FAILED
- SUSPENDED
- ARCHIVED

Typical lifecycle:

Add Domain

↓

PENDING

↓

DNS Records Generated

↓

VERIFYING

↓

DNS Check

↓

VERIFIED

↓

ACTIVE

If verification fails:

VERIFYING

↓

FAILED

The user may retry verification.

---

# Domain Ownership

A domain must be verified before it can become active for sending or tracking.

Verification must be performed server-side.

The browser must never be trusted to determine whether a domain is verified.

A successful verification requires the expected DNS records to be detected.

---

# Domain Normalization

Domains must be normalized before storage and comparison.

Examples:

Example.COM example.com

must resolve to the same normalized domain.

Trailing dots should be handled correctly.

Protocol prefixes must not be accepted:

https://example.com

should not be stored as a domain.

Paths must not be accepted:

example.com/path

must be rejected.

Email addresses must not be accepted as domains:

user@example.com

must be rejected.

---

# DNS Records

The module must represent DNS requirements independently from the frontend.

Supported record types:

- TXT
- CNAME
- MX

Each DNS record should contain:

- type
- host/name
- value/target
- purpose
- required
- status
- lastCheckedAt

Possible purposes:

- DOMAIN_VERIFICATION
- DKIM
- SPF
- DMARC
- MAIL_FROM
- TRACKING

Example:

| Type  | Host                 | Value              | Purpose             | Status   |
| ----- | -------------------- | ------------------ | ------------------- | -------- |
| TXT   | @                    | verification-value | DOMAIN_VERIFICATION | VERIFIED |
| CNAME | selector.\_domainkey | provider-value     | DKIM                | VERIFIED |
| TXT   | @                    | v=spf1 ...         | SPF                 | DETECTED |
| TXT   | \_dmarc              | v=DMARC1 ...       | DMARC               | DETECTED |

---

# DKIM

DKIM verification must be provider-aware.

Different email providers may generate different:

- selectors
- CNAME records
- number of records
- record values

The module must not hardcode AWS SES-specific assumptions into the core domain
model.

Provider adapters should generate the appropriate DKIM configuration.

Private signing keys must never be exposed through the API or frontend.

The UI should display:

- DKIM status
- required DNS records
- verification status
- last checked time

---

# SPF

The platform should detect SPF records and determine whether the expected
provider configuration is present.

The system must not blindly create or overwrite SPF records.

A domain should not be instructed to create multiple SPF records.

The UI should clearly distinguish:

Current SPF configuration

and

Required SPF configuration

If the customer already has an SPF record, the platform should provide guidance
rather than automatically replacing it.

---

# DMARC

The platform should detect DMARC configuration.

DMARC records are normally located at:

\_dmarc.example.com

The UI should display:

- DMARC detected/not detected
- current policy
- last checked time

The platform must not automatically replace an existing DMARC policy.

Recommended configuration may be shown as guidance but must remain
informational.

---

# Custom MAIL FROM

Some providers support custom MAIL FROM / return-path domains.

Example:

bounce.example.com

When supported, the platform should display the required:

- MX record
- SPF record

The architecture must distinguish:

From domain

from

MAIL FROM domain

Not every provider supports custom MAIL FROM.

Provider capabilities must determine whether this feature is available.

---

# Custom Tracking Domain

The module integrates with Inbox Tracking.

The existing tracking configuration must remain the source of configuration.

Existing fields such as:

- AccountSettings.trackingDomainId
- AccountSettings.customTrackingDomain

must not be duplicated.

The relationship becomes:

Domain Verification

↓

Verified Tracking Domain

↓

AccountSettings.trackingDomainId

↓

Inbox Tracking

↓

Tracking URLs

A tracking domain cannot become active until its required DNS configuration has
been verified.

If no custom tracking domain is configured, the existing platform fallback
behavior must continue working.

---

# Sender Identity Integration

Sender identities must respect domain verification.

Example:

marketing@example.com

requires:

example.com

to be authorized according to the platform's domain verification rules.

The SenderIdentity model must not maintain a duplicate verification state.

Domain Verification remains the source of truth.

The system must validate the sender domain before:

- creating a sender identity
- activating a sender identity
- using a sender identity for campaign delivery

---

# Campaign Integration

Campaign delivery must never knowingly send from an unverified domain.

The relationship is:

Campaign

↓

Sender Identity

↓

Verified Domain

↓

Email Provider

The existing Campaign and Campaign Operations architecture must remain
responsible for delivery orchestration.

Domain Verification only provides eligibility validation.

Do not duplicate campaign sending logic.

---

# Settings Integration

Settings already contains domain-related configuration.

Existing settings must be reused.

Relevant configuration includes:

- defaultSendingDomain
- trackingDomainId
- customTrackingDomain

Settings should only allow selecting valid verified domains.

Example:

Default Sending Domain

example.com ✓ Verified

Custom Tracking Domain

track.example.com ✓ Verified

Unverified domains must not be selectable as active defaults.

---

# Email Provider Integration

Domain verification must work with the existing Email Provider abstraction.

Do not hardcode a single provider into the Domain Verification module.

The architecture should support provider-specific capabilities such as:

- domain verification
- DKIM generation
- DKIM verification
- custom MAIL FROM
- provider verification status

Example conceptual capability:

Provider

↓

Domain Verification Adapter

↓

DNS Requirements

↓

DNS Verification

The existing Email Provider architecture must be reused whenever possible.

---

# DNS Verification

DNS verification must happen server-side.

The system must support:

- TXT lookup
- CNAME lookup
- MX lookup

Verification must compare the DNS result against expected records.

Possible outcomes:

- VERIFIED
- MISSING
- INVALID
- PARTIAL
- ERROR

DNS propagation delays must be handled gracefully.

The UI must show:

"DNS changes may take time to propagate."

The user must be able to retry verification.

Repeated verification must be idempotent.

---

# Verification Flow

User adds domain

↓

Normalize domain

↓

Create domain record

↓

Determine provider requirements

↓

Generate DNS requirements

↓

Display DNS records

↓

User configures DNS

↓

User clicks Verify

↓

Server performs DNS lookup

↓

Compare records

↓

Update verification state

↓

If successful:

VERIFIED

↓

Domain can be activated

If unsuccessful:

FAILED / VERIFYING

↓

User can retry

---

# API

Use the project's existing REST conventions.

Suggested endpoints:

GET /domains

GET /domains/:id

POST /domains

DELETE /domains/:id

POST /domains/:id/verify

POST /domains/:id/check-dns

GET /domains/:id/dns-records

PATCH /domains/:id

Only expose endpoints that are required by the final implementation.

All dashboard endpoints require authentication.

Public API endpoints must never expose internal domain configuration or provider
secrets.

---

# API Validation

All API inputs must use the existing validation architecture.

Validate:

- domain format
- domain purpose
- provider reference
- configuration fields
- supported capabilities

Never accept:

- accountId
- tenantId

from the client.

The authenticated account context must determine ownership.

---

# Database

Create a domain verification model.

Suggested fields:

- id
- publicId
- accountId
- domain
- normalizedDomain
- status
- verificationStatus
- purposes
- providerId
- dnsRecords
- lastCheckedAt
- verifiedAt
- failureReason
- createdAt
- updatedAt
- deletedAt

Use the project's existing conventions for IDs, timestamps, soft deletion, and
relations.

---

# Database Rules

Domain uniqueness must be account-scoped.

An account cannot have duplicate active domains.

Example:

Account A

example.com ✓ allowed

Account A

example.com ✗ duplicate

Account B

example.com ✓ allowed

Cross-account access must never be possible.

If soft deletion is used, determine how deleted domains can safely be recreated.

---

# Public IDs

Public-facing APIs must use a public identifier where appropriate.

Do not expose internal database IDs unnecessarily.

The public identifier must not be used as a substitute for authorization.

Authorization must always remain account-scoped.

---

# Security

Requirements:

- strict account isolation
- server-side verification
- normalized domains
- no provider secret exposure
- no arbitrary DNS modification
- no trusting frontend verification status
- no cross-account domain access
- rate-limit verification operations where appropriate
- audit important domain changes

A domain must not become verified because the frontend claims verification
succeeded.

---

# Audit Logging

Use the existing audit logging infrastructure.

Record important events:

- DOMAIN_CREATED
- DOMAIN_VERIFICATION_STARTED
- DOMAIN_VERIFIED
- DOMAIN_VERIFICATION_FAILED
- DOMAIN_DELETED
- TRACKING_DOMAIN_ASSIGNED
- DEFAULT_SENDING_DOMAIN_CHANGED
- DOMAIN_CONFIGURATION_CHANGED

Do not create a second unrelated audit system.

---

# UI

The primary dashboard location should fit the existing Settings architecture.

Recommended:

Settings → Domains

The page should include:

- Add Domain
- Domain list
- Domain status
- Authentication status
- DKIM status
- SPF status
- DMARC status
- Tracking status
- Actions

---

# Add Domain

User enters:

Domain

Example:

example.com

Optional purpose:

- Sending
- Tracking
- Mail From

The platform should determine supported capabilities based on the configured
provider.

---

# Domain Details

Display:

Domain

example.com

Status

✓ Verified

Authentication

DKIM ✓ Verified

SPF ✓ Detected

DMARC ✓ Detected

Tracking

✓ Active

DNS Records

Type | Host | Value | Status

Provide copy-to-clipboard controls.

---

# Verification UX

During DNS propagation:

Show:

"DNS changes can take time to propagate. Check again after updating your DNS
records."

Actions:

- Check Again
- Copy Record
- View Instructions

Do not use browser:

alert() confirm()

Use the existing UI components and notification system.

---

# Loading / Error / Empty States

The UI must handle:

- no domains
- loading domains
- loading DNS records
- verification in progress
- verification failure
- DNS propagation
- provider unavailable
- deleted domain
- unauthorized access

---

# Permissions

All domain operations must be scoped to the authenticated account.

If the platform later introduces roles, domain management should be restricted
to appropriate account administrators.

Do not implement a new RBAC system in this milestone unless the existing
platform already requires it.

---

# Reports Integration

No new analytics tables are required.

Domain verification itself does not belong in campaign engagement analytics.

Operational domain status may be surfaced in Settings.

---

# Automation Integration

Domain verification does not create workflow automation triggers in Version 1.

Do not introduce domain-specific automation paths.

---

# Event Tracking

Domain verification events should not be treated as campaign engagement events.

Use audit logging for operational changes.

Do not pollute TrackingEvent with domain-management events unless a future
specification explicitly requires it.

---

# Performance

DNS verification must not block campaign API requests.

DNS checks should be isolated from campaign delivery operations.

Avoid unnecessary repeated DNS lookups.

Persist:

- lastCheckedAt
- verification status

Use appropriate caching or cooldown behavior if required.

---

# Error Handling

Handle:

- invalid domain
- duplicate domain
- DNS lookup timeout
- DNS resolver error
- missing DNS record
- incorrect DNS record
- provider API error
- unsupported provider capability
- unauthorized domain access

Errors must be safe and user-readable.

Do not expose:

- provider credentials
- internal stack traces
- internal database details

---

# Testing

## Domain Service

Test:

- create domain
- normalize domain
- duplicate domain
- account isolation
- delete domain
- restore/recreate behavior if applicable
- verification lifecycle
- failed verification
- retry verification

## DNS

Test:

- valid TXT record
- missing TXT
- invalid TXT
- valid CNAME
- missing CNAME
- valid MX
- missing MX
- multiple records
- DNS resolver failure
- propagation/retry behavior

## Provider

Test:

- provider supports DKIM
- provider does not support DKIM
- provider supports MAIL FROM
- provider does not support MAIL FROM
- provider-specific DNS records

## Sender Identity

Test:

- unverified domain rejected
- verified domain accepted
- cross-account domain rejected

## Campaign

Test:

- campaign cannot send using unverified sender domain
- verified sender domain accepted

## Settings

Test:

- unverified default sending domain rejected
- verified default sending domain accepted
- unverified tracking domain rejected

## API

Test:

- authentication
- validation
- tenant isolation
- authorization
- verification
- rate limiting

## Frontend

Test:

- empty state
- domain creation
- verification status
- DNS record display
- copy action
- retry
- failure state
- propagation state

---

# Acceptance

Users can:

✓ Add a sending domain

✓ Normalize and validate the domain

✓ See required DNS records

✓ Verify DNS records server-side

✓ See verification status

✓ Retry verification

✓ Verify DKIM configuration

✓ Detect SPF configuration

✓ Detect DMARC configuration

✓ Configure a verified tracking domain

✓ Use verified domains with Sender Identities

✓ Prevent unverified domains from campaign sending

✓ Use verified domains in Settings

✓ Safely remove domains

✓ Maintain tenant isolation

✓ Maintain an audit trail

✓ Keep provider credentials private

---

# Non-Functional Acceptance

The module must:

✓ Preserve existing Email Provider architecture

✓ Preserve existing Campaign architecture

✓ Preserve existing Sender Identity architecture

✓ Preserve existing Inbox Tracking architecture

✓ Preserve existing Settings architecture

✓ Avoid duplicate sending logic

✓ Avoid duplicate tracking logic

✓ Avoid duplicate analytics tables

✓ Avoid provider-specific logic in shared domain business logic

✓ Pass pnpm lint

✓ Pass pnpm check-types

✓ Pass pnpm build

✓ Pass module tests

---

# Future Extensions

The architecture should allow future support for:

- AWS SES domain verification
- Additional email providers
- Automatic DNS provider integrations
- Custom DNS management
- Provider failover
- Deliverability monitoring
- Domain reputation
- DMARC reporting
- BIMI
- Transactional Email API
- Custom tracking domains
- Dedicated sending domains
- Account-level domain policies

AI-related functionality is intentionally excluded from this milestone.
