# Landing Pages

Version: 1.0

---

# Goal

Allow users to create high-converting landing pages using a visual builder,
publish them through hosted URLs, collect leads through embedded Web Forms, and
integrate seamlessly with Tracking, Automation, Reports, and Contacts.

Landing Pages are an acquisition channel.

They never replace Web Forms.

They compose Web Forms.

---

# Dependencies

Requires

- Authentication
- Dashboard
- Contacts
- Lists
- Tags
- Web Forms
- Event Tracking
- Reports
- Automation
- Settings

Provides

- Lead Acquisition
- Hosted Pages
- Landing Page Analytics

Used By

- Campaigns
- Automation
- Reports

---

# Architecture

Visitor

↓

Landing Page

↓

Embedded Form

↓

Contact

↓

Tracking Event

↓

Automation

↓

Reports

Landing Pages never enroll workflows directly.

Landing Pages never calculate analytics.

TrackingEvents remain the single source of truth.

---

# Features

## Landing Pages Dashboard

Display

- Search
- Pagination
- Status Filter

Columns

- Name
- Status
- Views
- Conversions
- Conversion Rate
- Updated
- Published

Actions

- Open
- Edit
- Duplicate
- Publish
- Archive
- Delete

---

# Landing Page Builder

Visual Builder

Supports

- Sections
- Rows
- Columns

Blocks

- Heading
- Paragraph
- Image
- Button
- Spacer
- Divider
- Hero
- Features
- FAQ
- Testimonials
- Pricing
- Countdown
- Video
- Gallery
- Icons
- Social Links
- Form
- HTML

---

# Builder Features

- Drag & Drop
- Duplicate
- Delete
- Move
- Undo
- Redo
- Responsive Preview
- Desktop
- Tablet
- Mobile

---

# Templates

Starter Templates

- Newsletter
- Ebook
- Webinar
- Lead Magnet
- Coming Soon
- SaaS Waitlist
- Product Launch
- Event Registration

Future

Marketplace Templates

---

# Publishing

Each page supports

- Draft
- Published
- Archived

Hosted URL

/public/pages/:slug

Future

- Custom Domains

---

# SEO

Fields

- Title
- Description
- Keywords

Social

- OpenGraph Title
- OpenGraph Description
- OpenGraph Image

Future

- JSON-LD

---

# Branding

Fields

- Logo
- Favicon
- Primary Color
- Font Family

---

# Embedded Forms

Landing Pages embed existing Web Forms.

No duplicated form logic.

Submission Flow

Landing Page

↓

Web Form

↓

Tracking

↓

Automation

↓

Reports

---

# Tracking

Generate immutable TrackingEvents.

Supported

- LANDING_PAGE_VIEWED
- LANDING_PAGE_SUBMITTED
- LANDING_PAGE_CONVERTED

Future

- CTA_CLICKED
- VIDEO_PLAYED
- SCROLL_DEPTH

---

# Automation

Automation consumes TrackingEvents.

Example

Landing Page Viewed

↓

Wait

↓

Send Campaign

Landing Page Submitted

↓

Add Tag

↓

Welcome Series

---

# Reports

Derived from TrackingEvents.

Metrics

- Views
- Visitors
- Submissions
- Conversions
- Conversion Rate
- Top Pages

No analytics tables.

---

# Database

LandingPage

Fields

- id
- accountId
- name
- slug
- description
- status
- builder
- seo
- branding
- publishedAt
- createdAt
- updatedAt
- deletedAt

Status

- DRAFT
- PUBLISHED
- ARCHIVED

---

# Business Rules

- Slugs unique per account.
- Deleted pages are soft deleted.
- Archived pages cannot receive submissions.
- Published pages are public.
- Pages reuse Web Forms.
- TrackingEvents are immutable.
- Automation only consumes TrackingEvents.

---

# API

Dashboard

GET /landing-pages

GET /landing-pages/:id

POST /landing-pages

PATCH /landing-pages/:id

DELETE /landing-pages/:id

POST /landing-pages/:id/publish

POST /landing-pages/:id/archive

Public

GET /public/pages/:slug

---

# Acceptance

Users can

✓ Create Landing Pages

✓ Edit Landing Pages

✓ Duplicate Pages

✓ Archive Pages

✓ Publish Pages

✓ Embed Web Forms

✓ Track Views

✓ Trigger Automations

✓ Feed Reports

---

# Not Included

- Custom Domains
- A/B Testing
- Dynamic Personalization
- AI Builder
- Marketplace Templates
- Heatmaps
