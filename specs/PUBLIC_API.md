# Public API

Version: 1.0

---

# Goal

Provide a secure, versioned, developer-facing API that allows external
applications and integrations to interact with the platform programmatically.

The Public API exposes controlled access to existing platform resources without
duplicating business logic.

External applications must use the same underlying domain services and business
rules used by the dashboard.

---

# Dependencies

Requires

- Authentication
- Accounts
- Contacts
- Lists
- Tags
- Segments
- Campaigns
- Templates
- Web Forms
- Landing Pages
- Tracking
- Reports
- Suppression Lists
- Settings

Provides

- Developer API Access
- API Keys
- External Integrations
- Programmatic Resource Management

Used By

- Customer Applications
- SaaS Integrations
- Zapier / Make
- CRM Integrations
- Ecommerce Integrations
- Future Marketplace Integrations

---

# Architecture

External Application

↓

Public API

↓

Authentication / API Key Validation

↓

Authorization / Scopes

↓

Existing Domain Services

↓

Database / Queues / Workers

The Public API must NOT duplicate existing business logic.

For example:

Public API

↓

ContactsService

rather than:

Public API

↓

Direct Prisma Contact Queries

---

# API Versioning

The initial API version is:

`v1`

Base URL:

`/api/v1`

All public API endpoints must live under the versioned namespace.

Future versions:

`/api/v2`

must be able to coexist with v1.

Breaking changes must never silently modify an existing API version.

---

# Authentication

Public API authentication uses API Keys.

Requests must provide:

`Authorization: Bearer <API_KEY>`

API keys must never be accepted through query parameters.

---

# API Keys

Users can create and manage API keys from the dashboard.

Each API key contains:

- id
- accountId
- name
- keyPrefix
- keyHash
- scopes
- lastUsedAt
- expiresAt
- createdAt
- revokedAt

The complete API key secret must only be displayed once when created.

The raw secret must never be stored in the database.

Only a secure hash is persisted.

---

# API Key Lifecycle

Supported states:

- ACTIVE
- REVOKED
- EXPIRED

Operations:

- Create
- List
- Revoke
- Rotate

Revoked keys must immediately stop authenticating requests.

Expired keys must automatically stop authenticating requests.

---

# API Key Scopes

API keys must support least-privilege access.

Initial scopes:

## Contacts

- `contacts:read`
- `contacts:write`

## Lists

- `lists:read`
- `lists:write`

## Tags

- `tags:read`
- `tags:write`

## Segments

- `segments:read`

## Campaigns

- `campaigns:read`
- `campaigns:write`

## Templates

- `templates:read`

## Forms

- `forms:read`
- `forms:write`

## Landing Pages

- `landing_pages:read`
- `landing_pages:write`

## Reports

- `reports:read`

## Tracking

- `tracking:read`

The system must reject requests when the API key does not contain the required
scope.

---

# Multi-Tenancy

Every API key belongs to exactly one account.

The authenticated account must be derived from the API key.

Clients must never provide `accountId` as a trusted request parameter.

For example, this is invalid:

`GET /api/v1/contacts?accountId=123`

The API must derive:

`accountId`

from the authenticated API key.

Every database query must remain tenant-scoped.

---

# Contacts API

## List Contacts

`GET /api/v1/contacts`

Supports:

- pagination
- search
- email
- status
- listId
- tagId
- createdAt
- updatedAt

Requires:

`contacts:read`

---

## Get Contact

`GET /api/v1/contacts/:id`

Requires:

`contacts:read`

---

## Create Contact

`POST /api/v1/contacts`

Requires:

`contacts:write`

---

## Update Contact

`PATCH /api/v1/contacts/:id`

Requires:

`contacts:write`

---

## Delete Contact

`DELETE /api/v1/contacts/:id`

Requires:

`contacts:write`

The existing contact business rules must be preserved.

Suppression and compliance rules must not be bypassed.

---

# Lists API

## List Lists

`GET /api/v1/lists`

Requires:

`lists:read`

---

## Get List

`GET /api/v1/lists/:id`

Requires:

`lists:read`

---

## Create List

`POST /api/v1/lists`

Requires:

`lists:write`

---

## Update List

`PATCH /api/v1/lists/:id`

Requires:

`lists:write`

---

## Delete List

`DELETE /api/v1/lists/:id`

Requires:

`lists:write`

---

# Tags API

## List Tags

`GET /api/v1/tags`

Requires:

`tags:read`

---

## Create Tag

`POST /api/v1/tags`

Requires:

`tags:write`

---

## Update Tag

`PATCH /api/v1/tags/:id`

Requires:

`tags:write`

---

## Delete Tag

`DELETE /api/v1/tags/:id`

Requires:

`tags:write`

---

# Contact Membership APIs

External integrations must be able to manage list and tag relationships.

## Add Contact to List

`POST /api/v1/contacts/:contactId/lists/:listId`

Requires:

`lists:write`

---

## Remove Contact from List

`DELETE /api/v1/contacts/:contactId/lists/:listId`

Requires:

`lists:write`

---

## Add Contact Tag

`POST /api/v1/contacts/:contactId/tags/:tagId`

Requires:

`tags:write`

---

## Remove Contact Tag

`DELETE /api/v1/contacts/:contactId/tags/:tagId`

Requires:

`tags:write`

---

# Campaigns API

## List Campaigns

`GET /api/v1/campaigns`

Requires:

`campaigns:read`

---

## Get Campaign

`GET /api/v1/campaigns/:id`

Requires:

`campaigns:read`

---

## Create Campaign

`POST /api/v1/campaigns`

Requires:

`campaigns:write`

---

## Update Campaign

`PATCH /api/v1/campaigns/:id`

Requires:

`campaigns:write`

---

## Send Campaign

`POST /api/v1/campaigns/:id/send`

Requires:

`campaigns:write`

Sending must use the existing campaign queue and worker architecture.

The Public API must never implement its own email delivery logic.

---

# Templates API

## List Templates

`GET /api/v1/templates`

Requires:

`templates:read`

---

## Get Template

`GET /api/v1/templates/:id`

Requires:

`templates:read`

Templates remain read-only through the initial Public API.

---

# Web Forms API

## List Forms

`GET /api/v1/forms`

Requires:

`forms:read`

---

## Get Form

`GET /api/v1/forms/:id`

Requires:

`forms:read`

---

## Create Form

`POST /api/v1/forms`

Requires:

`forms:write`

---

## Update Form

`PATCH /api/v1/forms/:id`

Requires:

`forms:write`

---

# Landing Pages API

## List Landing Pages

`GET /api/v1/landing-pages`

Requires:

`landing_pages:read`

---

## Get Landing Page

`GET /api/v1/landing-pages/:id`

Requires:

`landing_pages:read`

---

## Create Landing Page

`POST /api/v1/landing-pages`

Requires:

`landing_pages:write`

---

## Update Landing Page

`PATCH /api/v1/landing-pages/:id`

Requires:

`landing_pages:write`

---

## Publish Landing Page

`POST /api/v1/landing-pages/:id/publish`

Requires:

`landing_pages:write`

Publishing must use the existing immutable versioning architecture.

---

# Segments API

## List Segments

`GET /api/v1/segments`

Requires:

`segments:read`

Segments are read-only through the initial Public API.

---

# Reports API

## Campaign Reports

`GET /api/v1/reports/campaigns/:campaignId`

Requires:

`reports:read`

---

## Account Reports

`GET /api/v1/reports`

Requires:

`reports:read`

Reports must remain read-only.

Reports must continue deriving metrics from TrackingEvents.

No Public API endpoint may create analytics counters.

---

# Tracking API

## List Tracking Events

`GET /api/v1/tracking/events`

Requires:

`tracking:read`

Supports:

- event type
- campaign
- contact
- date range
- pagination

Tracking events remain immutable.

The Public API must not expose update or delete operations.

---

# Suppression API

Suppression management must remain compliance-sensitive.

Initial Public API access:

`GET /api/v1/suppressions`

Requires:

`contacts:read`

Write operations should NOT be exposed through the initial Public API unless
explicitly required by a later compliance/integration milestone.

External integrations must never be able to bypass suppression rules.

---

# Request Validation

All request bodies and query parameters must be validated using the existing Zod
validation architecture.

Invalid requests must return structured validation errors.

---

# Response Format

All API responses must use a consistent structure.

Success:

```json
{
  "data": {},
  "meta": {}
}
```

Collection:

```json
{
  "data": [],
  "meta": {
    "page": 1,
    "limit": 50,
    "total": 100
  }
}
```

Error:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request",
    "details": {}
  }
}
```

---

# HTTP Status Codes

Use standard HTTP semantics.

- `200` Successful request
- `201` Resource created
- `204` Successful deletion/revocation
- `400` Invalid request
- `401` Missing/invalid authentication
- `403` Insufficient scope
- `404` Resource not found
- `409` Conflict
- `422` Validation error when appropriate
- `429` Rate limit exceeded
- `500` Internal server error

---

# Pagination

All collection endpoints must support pagination.

Default:

`page=1`

`limit=50`

Maximum:

`limit=100`

The API must never allow unbounded collection queries.

---

# Rate Limiting

Public API requests must be rate limited.

Rate limits should be associated with the API key/account rather than only the
IP address.

The exact limits should be configurable through the platform configuration.

When exceeded:

`429 Too Many Requests`

Return appropriate rate-limit metadata.

---

# Idempotency

Write operations that can safely be retried should support:

`Idempotency-Key`

Header.

At minimum, idempotency should be supported for operations where duplicate
requests could cause:

- duplicate contacts
- duplicate campaign sends
- duplicate list membership
- duplicate tag operations
- duplicate resource creation

The implementation must reuse existing idempotency patterns where available.

---

# Campaign Send Safety

Campaign sending is a high-risk operation.

The Public API must:

- verify campaign ownership
- verify campaign status
- verify sender identity
- verify provider
- respect suppression
- use the existing Campaign Queue
- use the existing Email Worker
- preserve TrackingEvents

The Public API must never directly call an email provider.

---

# API Key Security

API keys must:

- be cryptographically random
- never be logged
- never appear in URLs
- never be stored in plaintext
- be hashed before database storage
- support revocation
- support expiration
- support rotation

Logs must redact:

`Authorization`

headers and API key values.

---

# Audit Logging

Security-sensitive API key operations should be auditable.

Record:

- API key created
- API key revoked
- API key rotated
- API key authentication failures

Do not store the raw API secret in audit logs.

---

# API Usage

Track basic API usage metadata:

- accountId
- apiKeyId
- endpoint
- method
- statusCode
- timestamp
- responseTime

Do not create expensive analytics aggregations in the request path.

Detailed analytics can be introduced later.

---

# Webhooks Compatibility

The Public API must coexist with the existing Webhook/Event architecture.

External integrations should be able to:

1. Create/update contacts through the API.
2. Receive platform events through Webhooks.
3. Use TrackingEvents/Reports to inspect outcomes.

Do not create a second event system.

---

# Developer Experience

Future dashboard functionality should provide:

- API key management
- scope selection
- key expiration
- revoke
- rotate
- usage visibility

Future:

- API documentation
- OpenAPI specification
- interactive API explorer
- SDKs
- code examples

---

# Security Requirements

The Public API must enforce:

- API key authentication
- scope authorization
- account isolation
- Zod validation
- rate limiting
- input sanitization
- resource ownership
- safe error responses

Never expose:

- another account's resources
- API key hashes
- internal secrets
- provider credentials
- internal database credentials
- sensitive metadata

---

# Architecture Rules

The Public API:

MUST

- reuse existing domain services
- reuse existing validation
- reuse existing queues
- preserve multi-tenancy
- preserve suppression rules
- preserve TrackingEvents
- preserve existing campaign delivery
- remain versioned

MUST NOT

- directly query Prisma for business operations when an existing service exists
- directly call email providers
- duplicate campaign sending logic
- duplicate contact logic
- duplicate suppression logic
- create analytics tables
- bypass Automation
- bypass Tracking
- trust accountId from clients

---

# Not Included

- OAuth
- OAuth Apps
- Personal Access Tokens
- Webhook creation API
- API Marketplace
- SDK generation
- GraphQL
- API billing
- Advanced usage analytics
- Custom API domains
- SSO
- SCIM

These can be introduced in future versions.

---

# Acceptance

Users can:

✓ Create API Keys

✓ Revoke API Keys

✓ Rotate API Keys

✓ Set API Key Scopes

✓ Authenticate using Bearer Tokens

✓ Access Contacts

✓ Access Lists

✓ Access Tags

✓ Manage Contact Membership

✓ Access Campaigns

✓ Create Campaigns

✓ Send Campaigns

✓ Access Templates

✓ Manage Web Forms

✓ Manage Landing Pages

✓ Access Segments

✓ Access Reports

✓ Access Tracking Events

✓ Respect Suppression Rules

✓ Use Pagination

✓ Receive Rate Limit Responses

✓ Use Idempotency Keys

✓ Remain isolated from other accounts

---

# Future Versions

## v1.1

- Webhook Management
- Better usage analytics
- API documentation

## v1.2

- OAuth Applications
- Personal Access Tokens

## v2

- Advanced developer platform
- SDKs
- OAuth
- Marketplace integrations
