# Suppression Lists Module

Version: 1.0

---

# Goal

The Suppression Lists module provides centralized email suppression management
for the platform.

It prevents emails from being sent to recipients who should no longer receive
messages due to unsubscribe requests, hard bounces, spam complaints, manual
suppression, or future compliance rules.

Suppression Lists acts as the final delivery gate before an email leaves the
platform.

---

# Dependencies

Requires

- Contacts
- Campaigns
- Email Providers
- Event Tracking
- Webhooks
- Settings

Provides

- Global Suppression
- Delivery Eligibility
- Compliance Enforcement

Used By

- Campaigns
- Automation
- Web Forms
- Public API

---

# Responsibilities

Store suppressed recipients.

Determine delivery eligibility.

Record suppression reasons.

Support manual suppression.

Support automatic suppression.

Maintain suppression history.

Never delete suppression records.

Never calculate reports.

---

# Suppression Types

Automatic

- Unsubscribed
- Hard Bounce
- Spam Complaint

Manual

- Administrator Suppressed

Future

- Domain Suppression
- Global Platform Suppression
- Temporary Suppression
- Legal Hold

---

# Suppression Reasons

UNSUBSCRIBED

HARD_BOUNCE

COMPLAINT

MANUAL

DOMAIN

SYSTEM

---

# Scope

Account Scope

Each account owns its own suppression list.

Future

Platform-wide suppression list.

---

# Delivery Flow

Campaign

↓

CampaignRecipient

↓

Suppression Engine

↓

Eligible?

├── YES │ ▼ Queue

└── NO

↓

Skip Delivery

↓

Tracking Event

↓

Campaign Event

---

# Automatic Suppression

When Event Tracking receives:

Hard Bounce

↓

Suppress Contact

When Webhooks receive:

Complaint

↓

Suppress Contact

When User clicks:

Unsubscribe

↓

Suppress Contact

---

# Manual Suppression

Users may:

Add Email

Remove Email

Restore Contact

View History

Bulk Import

Bulk Export

---

# Suppression Record

Contains

Email

Contact

Reason

Source

Notes

Suppressed At

Created By

Restored At

Restored By

Metadata

---

# Business Rules

Suppression records are immutable.

Restoring creates a restoration record.

Historical suppression remains visible.

Delivery always checks suppression before sending.

Suppression overrides Campaign eligibility.

Automation must respect suppression.

Web Forms may optionally reactivate suppressed contacts based on account
settings.

---

# API

GET /suppressions

GET /suppressions/:id

POST /suppressions

POST /suppressions/import

POST /suppressions/export

POST /suppressions/:id/restore

DELETE /suppressions/:id

(Note: DELETE only removes the active suppression state. Historical audit
records remain.)

---

# Security

Account isolation.

Email ownership validation.

Audit every manual change.

Prevent duplicate active suppressions.

---

# Performance

Indexed email lookup.

Batch suppression checks.

Bulk import.

Bulk export.

Worker-friendly queries.

Minimal joins.

---

# Acceptance

Worker checks suppression before every send.

Webhooks automatically create suppressions.

Manual suppressions work.

Restores work.

Audit trail preserved.

Automation respects suppression.

Reports consume suppression events.

---

# Not Included

Preference Center

Subscription Categories

Topic Preferences

Double Opt-In

These belong to Subscription Management.

---

# Future Expansion

Global Suppression List

Organization-wide Suppression

Suppression Expiration

Bounce Classification

Preference Center

GDPR Erasure

CAN-SPAM Compliance

One-click List-Unsubscribe

Google/Yahoo Compliance

Role-based Suppression Policies
