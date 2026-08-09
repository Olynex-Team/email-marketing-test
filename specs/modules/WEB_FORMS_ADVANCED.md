# Web Forms (Advanced)

Version: 2.0

---

# Goal

Extend the existing Web Forms module into a production-ready subscriber
acquisition platform.

This module builds upon the completed Web Forms MVP and integrates forms with:

- Suppression Lists
- Automation
- Event Tracking
- Reports
- Settings

without replacing the existing CRUD, builder, preview, embed, and public form
functionality.

---

# Dependencies

Requires

- Authentication
- Dashboard
- Contacts
- Lists
- Tags
- Suppression Lists
- Event Tracking
- Automation
- Reports
- Settings

Provides

- Subscriber Acquisition
- Public Signup Endpoint
- Automation Triggers
- Tracking Events

Used By

- Campaigns
- Reports
- Automation

---

# Existing Functionality

The following capabilities already exist and remain unchanged.

✓ Forms Overview

✓ Create Form

✓ Edit Form

✓ Delete Form

✓ Form Builder

✓ Field Configuration

✓ Live Preview

✓ Embed Code

✓ Hosted Public Form

✓ Contact Creation

✓ List Assignment

✓ Tag Assignment

---

# Goals of Phase 2

This phase upgrades Web Forms into a first-class platform module by introducing:

- Automation integration
- Tracking integration
- Suppression integration
- Better form settings
- Public form improvements
- Better builder configuration
- Better hosted experience

---

# Architecture

Visitor

↓

Hosted Form

↓

Validate Input

↓

Normalize Email

↓

Suppression Engine

↓

Contact Service

↓

Assign Lists

↓

Assign Tags

↓

Tracking Event

↓

Automation Trigger

↓

Reports

---

# Features

## Form Settings

General

- Name
- Description
- Status

Destination

- Target List
- Auto Tags

Behavior

- Update Existing Contact
- Reactivate Suppressed Contact
- Store Submission Metadata

Future

- Double Opt-In
- Notify Owner
- Default Language

---

## Builder Improvements

Each field supports

- Label
- Placeholder
- Required
- Help Text
- Width
- Validation Rules

Future

- Hidden Fields
- Custom Fields
- Conditional Fields

---

## Public Form Improvements

Hosted Form supports

- Logo
- Brand Colors
- Success Message
- Error Message
- Redirect URL
- Custom Thank You Page

Future

- Multi-step Forms
- File Upload
- CAPTCHA

---

## Embed Types

Supported

- JavaScript Embed
- iFrame Embed
- HTML Widget
- Direct Hosted Link

---

## Submission Processing

Visitor submits form

↓

Validate Input

↓

Normalize Email

↓

Archived Form?

↓

Reject

↓

Active Form

↓

Suppression Engine

↓

Suppressed?

├── Restore (if enabled) │ └── Continue

↓

Find Contact

├── Exists │ │ Update Contact │ └── Doesn't Exist │ Create Contact

↓

Assign Lists

↓

Assign Tags

↓

Store Submission Metadata

↓

Create Tracking Event

↓

Publish Automation Trigger

↓

Return Success

---

# Tracking Integration

Generate immutable Tracking Events.

Supported events

- FORM_SUBMITTED
- FORM_UPDATED_CONTACT
- FORM_REACTIVATED

Future

- DOUBLE_OPT_IN_CONFIRMED

Tracking events remain append-only.

---

# Automation Integration

Publishing a successful submission emits

FORM_SUBMITTED

The Trigger Resolver evaluates workflows.

Supported triggers

- Form Submitted
- Contact Updated by Form
- Contact Reactivated

Example

Newsletter Signup

↓

Add Tag

↓

Wait 1 Day

↓

Send Welcome Campaign

---

# Reports Integration

Reports consume Tracking Events.

No analytics counters are stored inside Forms.

Reports can calculate

- Total Submissions
- Daily Submissions
- Monthly Growth
- Top Performing Forms
- Contact Conversion
- Reactivation Count

---

# Suppression Integration

Every submission passes through the Suppression Engine.

If enabled

Reactivate Suppressed Contact

↓

Deactivate Suppression

↓

Continue Processing

Otherwise

↓

Return Compliance Error

No form bypasses suppression.

---

# Settings Integration

Respect Account Settings.

Supported

- Reactivate Suppressed Contacts
- Default List
- Default Tags

Future

- Double Opt-In
- Notification Preferences
- Branding Defaults

---

# Public API

Dashboard

GET /forms

GET /forms/:id

POST /forms

PATCH /forms/:id

DELETE /forms/:id

Public

GET /forms/:publicId

POST /forms/:publicId/submit

Do not expose internal database IDs.

---

# Database

Existing Form model remains.

New recommended fields

publicId

behavior

branding

successSettings

embedSettings

No breaking schema changes.

---

# Business Rules

- Archived forms reject submissions.
- Form names remain unique per account.
- Email is normalized before lookup.
- Existing contacts are updated.
- Lists are synchronized.
- Tags are synchronized.
- Suppression is always evaluated.
- Automation always runs after successful submission.
- Tracking events are immutable.
- Reports consume Tracking Events only.

---

# Acceptance

Users can

✓ Create Forms

✓ Edit Forms

✓ Delete Forms

✓ Configure Builder

✓ Generate Embed Code

✓ Host Public Forms

✓ Automatically Create Contacts

✓ Update Existing Contacts

✓ Reactivate Suppressed Contacts

✓ Trigger Automations

✓ Generate Tracking Events

✓ Feed Reports

---

# Not Included

- Landing Pages
- A/B Testing
- CAPTCHA
- File Upload
- Multi-step Forms
- Custom Domains
- Double Opt-In Email
- Advanced Analytics
- Conversion Funnels
