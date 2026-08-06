# Webhooks Module

Version: 1.0

---

# Goal

The Webhooks module provides secure inbound endpoints that receive events from
external Email Providers.

These events are normalized into platform Tracking Events and consumed by
Reports, Automation, Inbox Tracking, and future analytics.

The Webhooks module never performs business logic itself.

It validates incoming requests, authenticates providers, normalizes payloads,
and forwards events into the platform.

---

# Dependencies

Requires

- Authentication
- Event Tracking
- Email Providers
- Campaigns
- Sender Identities

Provides

- Provider Event Ingestion
- Event Normalization
- Provider Verification
- Webhook Security

Used By

- Event Tracking
- Reports
- Automation
- Inbox Tracking

---

# Supported Providers

MVP

- Amazon SES
- SMTP Relay (future generic)
- Resend
- Postmark

Future

- SendGrid
- Mailgun
- SparkPost
- Mailjet
- Brevo
- Elastic Email

---

# Supported Events

Delivery

- Delivered

Failures

- Failed
- Deferred
- Dropped

Bounce

- Soft Bounce
- Hard Bounce

Complaints

- Complaint
- Spam Report

Subscription

- Unsubscribe

Future

Engagement

- Open
- Click

Inbox

- Reply

---

# Responsibilities

Validate provider requests.

Verify webhook signatures.

Normalize provider payloads.

Resolve platform entities.

Generate Tracking Events.

Never update Reports directly.

Never execute Automation directly.

Never update Campaign statistics directly.

---

# Provider Normalization

Each provider maps its payload into a common event structure.

Normalized Event

Provider

Provider Event ID

Provider Message ID

Tracking Event Type

Campaign

Recipient

Contact

Metadata

Timestamp

---

# Provider Verification

Each provider implements its own verification strategy.

Examples

Amazon SES

SNS Signature Verification

Postmark

Webhook Secret

Resend

Authorization Token

Future Providers

Provider-specific verification.

---

# Message Resolution

Incoming provider events are matched using

Provider Message ID

↓

CampaignRecipient

↓

Campaign

↓

Contact

↓

Tracking Event

---

# Security

Reject unsigned requests.

Reject invalid signatures.

Reject replay attacks.

Reject unknown providers.

Reject malformed payloads.

Audit failed webhook attempts.

Rate limit endpoints.

---

# API

POST /webhooks/aws-ses

POST /webhooks/postmark

POST /webhooks/resend

Future

POST /webhooks/sendgrid

POST /webhooks/mailgun

GET /webhooks/health

---

# Business Rules

Webhooks are append-only.

Webhooks never modify Tracking Events.

Tracking Events remain immutable.

Reports consume Tracking Events.

Automation consumes Tracking Events.

Inbox Tracking consumes Tracking Events.

---

# Error Handling

Invalid Signature

401

Malformed Payload

400

Unknown Message

202

Unknown Provider

404

Internal Error

500

Webhook endpoints should always acknowledge provider retries appropriately.

---

# Performance

Stateless processing.

Minimal validation.

Batch normalization where supported.

Queue long-running work.

Avoid synchronous processing.

---

# Acceptance

Platform receives provider events.

Signatures verified.

Payload normalized.

Tracking Event created.

Reports automatically consume events.

Automation automatically reacts.

Inbox Tracking automatically reacts.

No duplicated events.

---

# Not Included

Open Tracking Pixel

Click Tracking Redirect

Reply Parsing

Inbound Email Processing

These belong to Inbox Tracking.

---

# Future Expansion

Additional Providers

Webhook Retry Dashboard

Webhook Replay

Webhook Inspector

Webhook Logs

Developer Webhooks

Outbound Webhooks

Webhook Testing Console
