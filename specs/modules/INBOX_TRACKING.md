# Inbox Tracking Module

Version: 1.0

---

# Goal

Inbox Tracking provides recipient engagement tracking for delivered emails.

It is responsible for recording opens, clicks, replies (future), and related
engagement events.

Inbox Tracking extends the Tracking Event pipeline and never calculates reports
directly.

---

# Dependencies

Requires

- Campaigns
- Event Tracking
- Reports
- Automation
- Sender Identities
- Settings
- Webhooks

Provides

- Open Tracking
- Click Tracking
- Engagement Events
- Tracking Redirects

Used By

- Reports
- Automation

---

# Responsibilities

Generate tracking pixel URLs.

Rewrite links.

Track opens.

Track clicks.

Record engagement events.

Resolve recipients.

Protect against duplicate events.

Never calculate reports.

Never execute workflows directly.

---

# Open Tracking

Each email contains a unique tracking pixel.

Example

```
https://tracking.example.com/o/{token}
```

The token resolves

Tracking Token

↓

CampaignRecipient

↓

Campaign

↓

Contact

↓

Tracking Event

The endpoint returns a transparent 1×1 GIF.

Future

WebP

PNG

---

# Click Tracking

Every outgoing link is rewritten.

Original

```
https://example.com/product
```

Becomes

```
https://tracking.example.com/c/{token}
```

Flow

Click

↓

Resolve Token

↓

Create TrackingEvent

↓

302 Redirect

↓

Destination

---

# Tracking Tokens

Tracking tokens are unique.

Contain

- CampaignRecipient
- Link ID
- Tracking Type

Tokens must be signed.

Tokens must expire if required.

---

# Supported Events

MVP

OPENED

CLICKED

Future

REPLIED

FORWARDED

UNSUBSCRIBED

DEVICE_CHANGED

---

# Device Information

Capture when available

IP Address

User Agent

Operating System

Browser

Device Type

Country

Region

City

Future

Email Client

Dark Mode

Proxy Detection

Bot Detection

---

# Duplicate Protection

Repeated opens

Repeated clicks

Bot requests

Prefetch requests

must not inflate statistics.

TrackingEvent remains append-only.

Reports determine unique counts.

---

# Link Rewriting

Before sending

Builder HTML

↓

Link Processor

↓

Tracking Links

↓

Email Provider

Links remain transparent to users.

---

# Tracking Domains

Default

tracking.platform.com

Future

Custom Tracking Domains

Depends On

Settings

---

# API

GET /track/open/:token

GET /track/click/:token

Future

POST /track/reply

---

# Security

Signed tokens.

Token validation.

Rate limiting.

Replay protection.

No information leakage.

Never expose database IDs.

---

# Performance

Stateless endpoints.

Very fast lookup.

Redis cache.

Asynchronous event creation.

Immediate redirect.

---

# Business Rules

Inbox Tracking never updates Reports.

Inbox Tracking never executes Automation.

Inbox Tracking only creates TrackingEvents.

Reports consume TrackingEvents.

Automation consumes TrackingEvents.

---

# Acceptance

Emails include tracking pixels.

Links are rewritten.

Open events generated.

Click events generated.

Redirect latency remains minimal.

TrackingEvents created.

Reports reflect engagement.

Automation reacts to engagement.

---

# Not Included

Mailbox Sync

IMAP

POP3

Reply Parsing

Inbound Email

Conversation Threads

These belong to future Inbox Management.

---

# Future Expansion

Reply Tracking

Forward Detection

Custom Tracking Domains

Geo Analytics

Device Analytics

Bot Detection

Heatmaps

Per-link Analytics

AI Engagement Scoring

Inbox Placement Monitoring
