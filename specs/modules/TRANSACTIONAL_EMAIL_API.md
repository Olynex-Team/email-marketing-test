# Transactional Email API

## Milestone Specification

This document defines the requirements and architectural boundaries for
the Transactional Email API milestone.

This milestone comes after completion of Domain Verification Phases
1--7.

The purpose of this milestone is to expose the platform's existing email
delivery infrastructure as a secure, developer-facing transactional
email API.

------------------------------------------------------------------------

# 1. Objective

Build a public transactional email API that allows external applications
to send individual transactional emails through this platform.

The API must reuse the existing:

-   Account system
-   API authentication infrastructure
-   Domain Verification
-   Sender Identities
-   Email Providers
-   Email Worker
-   Queue infrastructure
-   Delivery/event tracking infrastructure

The transactional API must NOT create a second independent email
delivery system.

Desired architecture:

External Application → Transactional Email API → Authentication →
Account Resolution → Request Validation → Sender Identity / Domain
Eligibility → Email Provider Resolution → Queue → Existing Email Worker
→ Email Provider → Recipient

------------------------------------------------------------------------

# 2. Core Principle

The Transactional Email API is an entry point into the existing delivery
pipeline.

It is NOT a replacement for the existing campaign delivery architecture.

Reuse existing delivery abstractions wherever possible.

Do not duplicate:

-   Email sending logic
-   Provider selection logic
-   Sender validation logic
-   Domain verification logic
-   Queue delivery logic
-   Retry logic
-   Tracking logic
-   Provider credential handling

Domain Verification remains the source of truth for domain
authorization.

Sender Identity remains the source of truth for sender configuration.

Email Provider configuration remains the source of truth for provider
credentials and provider-specific delivery configuration.

The Email Worker remains responsible for actual email delivery.

------------------------------------------------------------------------

# 3. Public API

Expose a versioned transactional email API.

Canonical conceptual endpoint:

`POST /v1/emails`

The exact API versioning mechanism must be confirmed during the
architecture audit. Do not assume `/v1` is already configured.

------------------------------------------------------------------------

# 4. Authentication

Transactional API requests must use the existing API authentication
mechanism where available.

The audit must determine:

-   Whether API keys already exist
-   Where API keys are stored
-   How API keys are hashed
-   How API keys are authenticated
-   How API keys map to accounts
-   Whether scopes/permissions exist
-   Whether keys can be revoked
-   Whether keys expire
-   Whether rate limits already exist

If an existing API-key system exists, reuse it.

Do NOT create a second authentication system unless no suitable
mechanism exists.

The API must never accept an account ID from the client as the authority
for account selection.

The authenticated credential determines the account.

------------------------------------------------------------------------

# 5. Account Isolation

Every transactional request must execute within the account associated
with the authenticated credential.

A client must never be able to:

-   Send through another account's sender
-   Use another account's domain
-   Use another account's provider
-   Read another account's email configuration
-   Access another account's API resources

All database lookups must remain account-scoped.

Cross-account sender/domain/provider access must be rejected.

------------------------------------------------------------------------

# 6. Email Request

The basic transactional email model is conceptually:

``` json
{
  "from": "hello@example.com",
  "to": ["customer@example.com"],
  "subject": "Welcome",
  "html": "<h1>Welcome</h1>"
}
```

The audit must determine which additional fields are already supported.

Potential fields:

-   `from`
-   `to`
-   `cc`
-   `bcc`
-   `replyTo`
-   `subject`
-   `html`
-   `text`
-   attachments
-   custom headers
-   metadata
-   tags
-   tracking options

Do NOT automatically implement all of these.

Define the minimum safe API contract after inspecting the existing
message, provider, queue, and worker abstractions.

------------------------------------------------------------------------

# 7. Sender Resolution

The API must determine which sender identity is being used.

The initial API should preferably accept:

`from: "hello@example.com"`

The server must not blindly trust this address.

Determine whether:

1.  The sender belongs to the authenticated account.
2.  It corresponds to an authorized Sender Identity.
3.  Its domain is verified for SENDING.
4.  It is eligible for delivery.

Reuse the existing Sender Identity and Domain Verification systems.

Do not duplicate sender/domain eligibility logic inside the
transactional controller.

------------------------------------------------------------------------

# 8. Domain Verification

Transactional sending must never knowingly send from an unauthorized
domain.

Relationship:

Transactional Request → Sender Identity → Verified Sending Domain →
Email Provider → Email Worker

Use the existing domain eligibility abstraction.

Do not implement a second version of:

-   Domain verification
-   DNS verification
-   Sender authorization
-   Ownership verification

If the sender domain becomes suspended, archived, deleted, or otherwise
ineligible, transactional sending must be rejected.

------------------------------------------------------------------------

# 9. Sender Identity Eligibility

Before a transactional email enters the delivery queue:

-   Sender belongs to the authenticated account
-   Sender is active/usable
-   Sender email domain is authorized
-   Domain verification is valid
-   Domain has SENDING purpose
-   Required DNS verification state is valid
-   Required provider configuration exists

Reuse existing `SenderIdentitiesService` / `DomainsService` abstractions
where applicable.

------------------------------------------------------------------------

# 10. Provider Resolution

Determine which Email Provider should deliver the message.

The audit must determine how the current system resolves providers.

Possible mechanisms:

-   Default provider
-   Sender identity provider
-   Account-level provider
-   Campaign provider
-   Provider instance
-   Provider-specific configuration

Reuse the existing provider-selection model.

Do not invent a second provider-selection architecture.

Provider credentials remain server-side and must never appear in API
responses.

------------------------------------------------------------------------

# 11. Queue Integration

Transactional sending should be asynchronous where the existing
architecture supports it.

Preferred flow:

POST /v1/emails → Validate → Authenticate → Resolve account → Validate
sender/domain/provider → Prepare delivery job → Queue → Return API
response → Email Worker → Provider

Inspect the existing queue architecture before creating any queue.

Do not create a second worker if the existing Email Worker can safely
process transactional messages.

Do not modify campaign delivery orchestration unless the audit proves it
is necessary.

------------------------------------------------------------------------

# 12. Email Worker

The Email Worker remains responsible for actual delivery.

The transactional API should provide a normalized delivery job/message
rather than implementing provider logic itself.

The worker should continue handling:

-   Provider communication
-   Delivery attempts
-   Retry behavior
-   Provider errors
-   Tracking transformation where applicable
-   Delivery events
-   Existing logging/observability

Determine whether the current worker can accept transactional jobs.

If changes are required, keep them minimal and isolated.

Do not rewrite the worker.

------------------------------------------------------------------------

# 13. Tracking

Transactional emails should integrate with the existing tracking system
where appropriate.

Existing tracking includes:

-   Open tracking
-   Click tracking
-   Custom tracking domains
-   Platform fallback tracking

Do not implement another tracking engine.

The audit must determine:

-   Whether tracking is automatically applied
-   Whether transactional emails should use the same behavior
-   Whether users can disable tracking
-   Whether custom tracking domains work for transactional messages
-   How tracking preferences should be represented

Base these decisions on the repository. Do not guess.

------------------------------------------------------------------------

# 14. API Response

The API should return a stable machine-readable response.

Conceptual example:

``` json
{
  "id": "message_id",
  "status": "queued"
}
```

Determine the exact response structure from existing API conventions.

------------------------------------------------------------------------

# 15. Error Handling

Predictable errors should cover:

-   Authentication failure
-   Invalid API key
-   Account disabled
-   Invalid request
-   Invalid email address
-   Missing required field
-   Sender not found
-   Sender not owned by account
-   Domain not verified
-   Domain not authorized for sending
-   Sender identity inactive
-   Provider unavailable
-   Provider configuration missing
-   Rate limit exceeded
-   Queue failure

Never expose:

-   Provider credentials
-   Internal database details
-   Secrets
-   Stack traces
-   Sensitive infrastructure information

Reuse the existing API error format.

------------------------------------------------------------------------

# 16. Idempotency

The audit MUST investigate:

-   Idempotency keys
-   Request IDs
-   Message IDs
-   Delivery IDs
-   Unique constraints suitable for deduplication

If no mechanism exists, the implementation plan must explicitly decide
whether idempotency is required for the first version.

Do not silently omit this consideration.

------------------------------------------------------------------------

# 17. Rate Limiting

Inspect existing:

-   Rate limiting
-   Throttling
-   API key quotas
-   Account limits
-   Queue limits
-   Provider limits

Reuse existing mechanisms.

If none exist, explicitly identify rate limiting as a required
supporting feature or document why it is deferred.

------------------------------------------------------------------------

# 18. Usage / Quotas

Determine whether the platform already tracks:

-   Emails sent
-   Emails queued
-   Emails delivered
-   Emails failed
-   Account usage
-   Provider usage
-   Monthly quotas

Reuse existing usage tracking if present.

Do not create a second usage system.

If billing/usage infrastructure does not exist, document it as a future
Billing dependency rather than inventing it here.

------------------------------------------------------------------------

# 19. Message Persistence

Determine whether transactional messages should be persisted before
queueing.

Inspect:

-   Campaign messages
-   Delivery records
-   Email events
-   Logs
-   Queue jobs
-   Message records

Reuse existing persistence models where possible.

Do not create a `TransactionalEmail` table simply because the API is new
unless the existing architecture cannot support the lifecycle.

If a new model is necessary, justify it.

------------------------------------------------------------------------

# 20. API Keys and Developer Experience

The final API should support a developer flow conceptually like:

Create API Key → Copy Secret Once → Use Authorization Header → POST
/v1/emails

First determine what API-key management already exists.

Do not duplicate credential management.

------------------------------------------------------------------------

# 21. Security Requirements

The API must enforce:

-   Account isolation
-   API authentication
-   Sender authorization
-   Domain authorization
-   Provider authorization
-   Input validation
-   Request size limits
-   Abuse/rate protection
-   Secret protection
-   Safe error responses

The API must never allow a client to specify:

-   Another account's provider
-   Another account's sender
-   Another account's domain
-   Provider credentials
-   Internal queue identifiers
-   Internal database IDs as authorization bypasses

------------------------------------------------------------------------

# 22. Backward Compatibility

Existing campaign sending must continue working exactly as before.

Do not break:

-   Campaign creation
-   Campaign scheduling
-   Campaign queueing
-   Email Worker
-   Sender Identities
-   Domain Verification
-   Tracking
-   Email Providers

Transactional sending is additive.

------------------------------------------------------------------------

# 23. Scope Boundaries

This milestone does NOT automatically include:

-   Billing
-   Subscription plans
-   Usage-based charging
-   Team management
-   RBAC
-   Organizations
-   AI email generation
-   Marketing automation
-   CRM
-   Contact management
-   Campaign redesign
-   Template builder redesign
-   Advanced analytics redesign

Do not expand scope unless a hard dependency is identified.

------------------------------------------------------------------------

# 24. Architecture Audit Requirements

Before implementation, perform a STRICT READ-ONLY repository audit.

Inspect at minimum:

## API

-   Existing controllers
-   API versioning
-   Authentication guards
-   API key system
-   Request validation
-   Error handling
-   Rate limiting
-   Existing public API routes

## Database

-   Account model
-   API key models
-   Sender Identity model
-   Domain Verification model
-   Email Provider model
-   Campaign models
-   Delivery/message/event models
-   Existing indexes and constraints

## Queue

-   BullMQ configuration
-   Queue names
-   Job payloads
-   Job types
-   Existing transactional-like jobs
-   Retry behavior

## Worker

-   Email Worker
-   Provider resolution
-   Message construction
-   Tracking integration
-   Error handling
-   Retry logic

## Sender Identity

-   Sender resolution
-   Sender eligibility
-   Provider linkage
-   Domain verification integration

## Domain Verification

-   `checkSendingEligibility`
-   Domain lifecycle
-   Domain suspension behavior
-   DNS state
-   Account isolation

## Email Providers

-   Provider factory
-   Provider instances
-   Provider credentials
-   Default provider behavior
-   Sending APIs

## Frontend / Developer Experience

-   Existing API key UI
-   Existing developer settings
-   Documentation
-   API examples
-   Settings pages

------------------------------------------------------------------------

# 25. Audit Output

The architecture audit MUST NOT modify implementation code.

It must produce a report containing:

## A. Current Architecture

Explain the current email delivery architecture.

## B. Existing Reusable Components

List exactly what can be reused.

## C. Missing Components

List what must be built.

## D. Transactional Email Flow

Provide the exact proposed request-to-delivery flow.

## E. API Contract

Propose the minimum API request and response contract based on the
repository.

## F. Authentication

Explain the existing API authentication mechanism and how the endpoint
will use it.

## G. Sender Resolution

Explain exactly how `from` will be resolved and validated.

## H. Provider Resolution

Explain exactly how the provider will be selected.

## I. Queue Integration

Explain how the transactional request reaches the existing Email Worker.

## J. Persistence

Explain whether a new database model is required.

## K. Idempotency

Explain the existing state and recommendation.

## L. Rate Limiting

Explain the existing state and recommendation.

## M. Tracking

Explain how existing tracking will integrate.

## N. Security Risks

Identify all meaningful security risks.

## O. Backward Compatibility

Explain how campaign sending remains unaffected.

## P. Exact Files

List files that would need modification.

Also list files that MUST NOT be modified.

## Q. Implementation Options

If multiple valid architectures exist, compare them and recommend one.

## R. Final Recommendation

Give one recommended architecture.

Do not implement anything.

Do not modify production code.

Do not generate migrations.

Do not create API endpoints.

Do not change the queue.

Do not change the worker.

This milestone begins with architecture discovery only.

------------------------------------------------------------------------

# 26. Definition of Done

The Transactional Email API milestone will ultimately be complete when:

-   External applications can authenticate securely.
-   An authenticated account can submit a transactional email.
-   The sender belongs to that account.
-   The sender's domain is verified for SENDING.
-   The sender identity is eligible.
-   A valid email provider is resolved.
-   The message enters the appropriate queue.
-   The existing Email Worker delivers it.
-   Existing provider integrations continue working.
-   Existing tracking works where enabled.
-   API errors are predictable and safe.
-   Account isolation is enforced.
-   Rate/abuse protection is present or explicitly documented.
-   Idempotency behavior is defined.
-   Existing campaign delivery remains unaffected.
-   Automated tests cover critical security and delivery paths.
-   Production readiness review passes.

------------------------------------------------------------------------

# 27. Architectural Rule

The most important rule for this milestone:

> Transactional Email API must become another entry point into the
> existing delivery infrastructure, not another delivery infrastructure.

Conceptual architecture:

Campaign System ↓ Existing Delivery Infrastructure

External App ↓ Transactional API ↓ Authentication ↓ Account Context ↓
Sender / Domain Check ↓ Provider Resolve ↓ Existing Queue ↓ Email Worker
↓ Email Provider ↓ Recipient

Both Campaigns and Transactional API should converge into the same
underlying delivery infrastructure wherever the existing architecture
allows it.

Do not create parallel delivery pipelines.
