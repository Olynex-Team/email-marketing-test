# Email Providers

Version: 1.0 (MVP)

---

# Goal

Allow each account to securely configure one or more email delivery providers.

Campaigns, Automations, and future Transactional Emails never communicate
directly with provider SDKs.

Instead, every email is sent through the Email Provider abstraction.

---

# Dependencies

Requires

- Authentication
- Dashboard
- Queue Infrastructure

Provides

- Email Sending
- Sender Configuration
- Provider Validation
- Email Provider Abstraction

Used By

- Campaigns
- Automation
- Transactional Emails (Future)

---

# Supported Providers (MVP)

## AWS SES

Supports:

- SES API v2

Configuration

- Region
- Access Key
- Secret Key

Optional

- Configuration Set
- Endpoint Override

---

## SMTP

Supports

- SMTP over TLS
- SMTP over SSL

Configuration

- Host
- Port
- Username
- Password

Options

- Secure Connection
- Ignore TLS (optional)

---

# Future Providers

- Resend
- Mailgun
- Postmark
- SendGrid
- Brevo
- SparkPost
- Amazon WorkMail
- Custom HTTP Provider

---

# Features

- Providers Overview
- Create Provider
- Edit Provider
- Delete Provider
- Enable Provider
- Disable Provider
- Test Connection
- Verify Provider
- Set Default Provider
- Duplicate Provider

---

# UI

## Providers Overview

Columns

- Name
- Provider
- Status
- Default
- Last Tested
- Updated At

Actions

- Edit
- Test Connection
- Set Default
- Enable / Disable
- Delete

---

# Create Provider

Step 1

Choose Provider

- AWS SES
- SMTP

---

Step 2

Dynamic Form

AWS SES

Fields

- Name
- Region
- Access Key
- Secret Key

Optional

- Configuration Set

---

SMTP

Fields

- Name
- Host
- Port
- Username
- Password

Options

- Secure Connection
- Ignore TLS

---

# Edit Provider

Users can update

- Credentials
- Provider Name
- Settings

Updating credentials automatically invalidates previous verification.

---

# Test Connection

Users can test provider configuration.

System

↓

Loads credentials

↓

Creates provider instance

↓

Attempts authentication

↓

Returns

Success

or

Failure with reason

Example

Authentication Failed

Invalid SMTP credentials

or

AWS Access Denied

---

# Provider Status

States

- ACTIVE
- DISABLED
- ERROR

Verification

- VERIFIED
- UNVERIFIED

---

# Default Provider

Each account may configure multiple providers.

Only one provider may be marked as default.

If a provider becomes disabled,

the system prevents campaigns from using it.

---

# Database

## EmailProvider

Fields

- id
- accountId
- name
- type
- status
- isDefault

Encrypted Configuration

- credentials

Verification

- verifiedAt
- lastTestedAt
- lastError

Audit

- createdAt
- updatedAt
- deletedAt

---

# Provider Types

Enum

- AWS_SES
- SMTP

Future

- RESEND
- MAILGUN
- POSTMARK
- SENDGRID
- BREVO

---

# Provider Status

Enum

- ACTIVE
- DISABLED
- ERROR

---

# Business Rules

- Providers belong to exactly one account.
- Credentials are never returned through APIs.
- Credentials are encrypted before storage.
- Deleted providers are soft deleted.
- Disabled providers cannot send emails.
- Only one default provider per account.
- Campaigns require an ACTIVE provider.

---

# Security

Credentials

Must never be stored in plain text.

Must be encrypted before writing to the database.

Responses must never expose

- Secret Key
- SMTP Password

Masked Example

SMTP Password

••••••••••

AWS Secret

---

---

# Encryption

Use authenticated encryption.

Recommended

AES-256-GCM

Encryption key comes from

APP_ENCRYPTION_KEY

Credentials are decrypted only immediately before sending emails or testing
connections.

---

# Validation

AWS SES

Required

- Region
- Access Key
- Secret Key

---

SMTP

Required

- Host
- Port
- Username
- Password

---

# API

GET /email-providers

GET /email-providers/:id

POST /email-providers

PATCH /email-providers/:id

DELETE /email-providers/:id

POST /email-providers/:id/test

POST /email-providers/:id/default

POST /email-providers/:id/enable

POST /email-providers/:id/disable

---

# Email Provider Factory

The platform never communicates directly with vendor SDKs.

Flow

Campaign

↓

Campaign Worker

↓

EmailProviderFactory

↓

Provider Instance

↓

sendEmail()

---

# Provider Interface

Every provider must implement

sendEmail()

Required methods

- sendEmail()
- testConnection()

Future

- verifyDomain()
- verifySender()
- getQuota()

---

# Worker Integration

Workers never know which provider is used.

Flow

Campaign

↓

Campaign Worker

↓

Resolve Account

↓

Load Default Provider

↓

Decrypt Credentials

↓

EmailProviderFactory

↓

AWS SES Provider

or

SMTP Provider

↓

sendEmail()

---

# Campaign Integration

Campaigns never store provider credentials.

Campaign

↓

Account

↓

Default Email Provider

↓

Worker

↓

Email Provider

---

# Retry Strategy

If provider fails

↓

Recipient marked FAILED

↓

Failure reason stored

↓

Retry queue available

Provider errors do not stop the remaining campaign.

---

# Performance

Provider instances should be created only when needed.

Connections may be reused where supported.

Large campaigns continue using BullMQ chunking.

---

# Multi-tenancy

Each account

- Owns its providers
- Cannot access another account's providers
- Cannot send using another account's provider

---

# Future Expansion

Planned

- Domain Verification
- DKIM Wizard
- SPF Wizard
- DMARC Validation
- Tracking Domains
- Multiple Providers per Campaign
- Provider Failover
- Automatic Provider Rotation
- Sending Quotas
- Provider Analytics
- Warm-up Monitoring
- Dedicated IP Management

---

# Acceptance

Users can

✓ Create AWS SES Provider

✓ Create SMTP Provider

✓ Securely store credentials

✓ Test provider connections

✓ Set default provider

✓ Enable / Disable providers

✓ Send campaign emails

✓ Send test emails

✓ Keep campaign logic provider-independent

---

# Not Included

- DNS automation
- DKIM generation
- SPF generation
- DMARC management
- Dedicated IP pools
- Provider billing
- Automatic failover
- Shared sending infrastructure

---

# Architecture

packages/email

├── providers/ │ ├── email-provider.interface.ts │ ├── provider-factory.ts │ ├──
ses/ │ │ └── ses.provider.ts │ ├── smtp/ │ │ └── smtp.provider.ts │ └── index.ts
│ ├── crypto/ │ └── encryption.ts │ ├── types/ │ └── index.ts │ └── index.ts

Responsibilities

packages/email

- Email Providers
- Encryption
- Provider Factory
- Email Types

packages/queue

- Queue Definitions
- Job Payloads

apps/api

- Provider CRUD
- Validation
- Test Connection

apps/worker

- Resolve Provider
- Send Emails
- Retry Logic

Campaigns

- Select Account Provider
- Never access provider SDKs directly
