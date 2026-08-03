# Web Forms

Version: 1.0 (MVP)

---

# Goal

Allow users to create embeddable signup forms that collect subscriber
information and automatically add new contacts into their audience.

---

# Dependencies

Requires

- Authentication
- Dashboard
- Contacts
- Lists
- Tags

Provides

- Subscriber Acquisition
- Public Signup Endpoint

Used By

- Campaigns
- Automation

---

# Features

- Forms Overview
- Create Form
- Edit Form
- Delete Form
- View Form
- Form Fields Configuration
- Form Preview
- Embed Code Generation
- Public Submission Endpoint
- Submission Success Handling

---

# UI

## Forms Table

Columns

- Name
- Status
- Submissions
- Created At

Actions

- View
- Edit
- Delete

Supports

- Search
- Pagination

---

# Create Form

Fields

- Form Name
- Description

Configuration

- Target List
- Auto Tags

---

# Form Fields

Supported Fields

Required

- Email

Optional

- First Name
- Last Name
- Phone
- Company

Future

- Custom Fields

---

# Form Builder

Allow users to:

- Enable/Disable Fields
- Reorder Fields
- Configure Labels

---

# Form Preview

Display:

- Desktop Preview
- Mobile Preview

---

# Embed Code

Generate:

HTML Embed

Example:

<script src="..."></script>

---

# Public Form

Visitors can:

- Open form
- Submit information
- Become a subscriber

---

# Submission Flow

Visitor submits form

↓

Validate Input

↓

Check Existing Contact

↓

Create Contact

↓

Assign List

↓

Assign Tags

↓

Return Success Response

---

# API

## Dashboard APIs

GET /forms

GET /forms/:id

POST /forms

PATCH /forms/:id

DELETE /forms/:id

## Public API

POST /public/forms/:formId/submit

---

# Database

## Form

Fields

- id
- accountId
- name
- description
- fields
- listId
- tags
- status
- createdAt
- updatedAt
- deletedAt

Status

- ACTIVE
- ARCHIVED

---

# Business Rules

- Form names must be unique per account.
- Deleted forms should be soft deleted.
- Public submission does not require authentication.
- Email must be valid.
- Existing contacts should be updated instead of duplicated.
- New subscribers should be added to the selected list.
- Selected tags should be assigned automatically.
- Archived forms cannot receive submissions.

---

# Validation

Required

- Form Name
- Email

Optional

- First Name
- Last Name
- Phone
- Company

---

# Acceptance

Users can:

✓ Create Forms

✓ Edit Forms

✓ Delete Forms

✓ Configure Fields

✓ Generate Embed Code

✓ Receive Public Submissions

✓ Automatically Create Contacts

✓ Automatically Add Lists

✓ Automatically Add Tags

---

# Not Included

- Advanced Form Styling
- Landing Pages
- Double Opt-in Email
- CAPTCHA
- Custom Domains
- Analytics Dashboard
