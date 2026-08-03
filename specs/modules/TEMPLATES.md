# Templates

Version: 1.0 (MVP)

---

# Goal

Allow users to create, manage, and reuse email templates for campaigns.

Templates store reusable email designs and content that can later be selected
when creating campaigns.

---

# Dependencies

Requires

- Authentication
- Dashboard

Provides

- Reusable Email Content
- Email Design Storage

Used By

- Campaigns
- Automation

---

# Features

- Templates Overview
- Create Template
- Edit Template
- Delete Template
- Duplicate Template
- Preview Template
- Search Templates
- Filter Templates
- Template Status Management

---

# UI

## Templates Table

Columns

- Name
- Type
- Status
- Updated At
- Created At

Actions

- Edit
- Preview
- Duplicate
- Delete

---

# Create Template

Template Types

- Blank Template
- HTML Template

Future:

- Drag & Drop Template
- Saved Blocks

---

# Template Editor

MVP Editor

Support:

- Subject
- Preview Text
- HTML Content

Store:

- Email Body
- Metadata

---

# Preview

Allow users to preview:

- Desktop View
- Mobile View

---

# Duplicate Template

Create a copy of an existing template.

Example:

Original:

Welcome Email

↓

Copy:

Welcome Email Copy

---

# API

GET /templates

GET /templates/:id

POST /templates

PATCH /templates/:id

DELETE /templates/:id

POST /templates/:id/duplicate

GET /templates/:id/preview

---

# Database

## Template

Fields:

- id
- accountId
- name
- subject
- previewText
- content
- type
- status
- createdAt
- updatedAt
- deletedAt

Type:

- HTML
- BUILDER

Status:

- DRAFT
- ACTIVE
- ARCHIVED

---

# Business Rules

- Template names must be unique per account.
- Deleted templates are soft deleted.
- Archived templates cannot be used in campaigns.
- Templates belong to one account.
- Templates can be duplicated.
- Editing a template does not affect existing campaigns.

---

# Validation

Required:

- Name
- Subject
- Content

Optional:

- Preview Text

---

# Acceptance

Users can:

✓ Create Templates

✓ Edit Templates

✓ Delete Templates

✓ Duplicate Templates

✓ Preview Templates

✓ Search Templates

✓ Filter Templates

---

# Not Included

- Drag and Drop Editor
- AI Writing
- Email Blocks
- Dynamic Variables
- A/B Testing
- Template Marketplace
