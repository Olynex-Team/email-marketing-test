# Sender Identities

Version: 1.0 (MVP)

---

# Goal

Allow each account to create and manage verified sender identities.

Sender identities represent the "From" address used when sending emails.

They are independent from Email Providers.

---

# Dependencies

Requires

- Authentication
- Dashboard
- Email Providers

Provides

- Verified Senders
- From Address
- Reply-To Address

Used By

- Campaigns
- Automation
- Transactional Emails (Future)

---

# Features

- Sender Overview
- Create Sender
- Edit Sender
- Delete Sender
- Verify Sender
- Set Default Sender
- Test Sender

---

# Sender Types

MVP

- Email Address

Future

- Domain Identity

---

# UI

## Sender Overview

Columns

- Name
- Email Address
- Reply-To
- Status
- Default
- Verified At
- Updated At

Actions

- Edit
- Verify
- Set Default
- Delete

---

# Create Sender

Fields

Required

- Sender Name
- Email Address

Optional

- Reply-To Address

Validation

- Valid email format
- Unique per account

---

# Verification

A sender must be verified before it can be used.

Verification depends on the selected Email Provider.

AWS SES

↓

Verify Email Identity

SMTP

↓

Optional test email

Future

↓

Domain verification

---

# Default Sender

Each account may configure multiple sender identities.

Only one sender may be the default.

Campaigns automatically use the default sender unless another sender is
selected.

---

# Database

## SenderIdentity

Fields

- id
- accountId
- providerId
- name
- email
- replyTo
- isDefault
- status

Verification

- verifiedAt
- verificationToken
- lastVerificationAttempt
- lastError

Audit

- createdAt
- updatedAt
- deletedAt

---

# Status

Enum

- PENDING
- VERIFIED
- FAILED
- DISABLED

---

# Business Rules

- Sender belongs to one account.
- Sender belongs to one Email Provider.
- Email address must be unique per account.
- Only VERIFIED senders may be used.
- Only one default sender per account.
- Deleted senders are soft deleted.

---

# Validation

Required

- Name
- Email Address

Optional

- Reply-To

Email addresses must be RFC-compliant.

---

# API

GET /sender-identities

GET /sender-identities/:id

POST /sender-identities

PATCH /sender-identities/:id

DELETE /sender-identities/:id

POST /sender-identities/:id/verify

POST /sender-identities/:id/default

POST /sender-identities/:id/test

---

# Campaign Integration

Campaign

↓

Email Provider

↓

Sender Identity

↓

Worker

↓

Email Provider

↓

Recipient

Campaigns never store sender credentials.

Campaign stores only

- senderIdentityId

---

# Automation Integration

Automation

↓

Sender Identity

↓

Email Provider

↓

Recipient

---

# Worker Integration

Worker

↓

Load Campaign

↓

Load Sender Identity

↓

Load Email Provider

↓

EmailProviderFactory

↓

sendEmail()

The worker combines

- Provider credentials
- Sender identity
- Campaign content

before sending.

---

# Security

Never expose verification tokens.

Do not allow another account to reference a sender identity.

Verification logs should never expose provider secrets.

---

# Future Expansion

- Domain identities
- DKIM management
- SPF validation
- DMARC validation
- Multiple branded domains
- BIMI
- Dedicated IP assignment
- Sending reputation
- Bounce reputation
- Automatic verification refresh

---

# Acceptance

Users can

✓ Create sender identities

✓ Verify sender identities

✓ Set default sender

✓ Edit sender identities

✓ Delete sender identities

✓ Select sender per campaign

✓ Use verified senders for delivery

---

# Not Included

- DNS automation
- Domain verification UI
- DKIM wizard
- SPF wizard
- DMARC management
- Reputation monitoring
