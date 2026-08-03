# Segments

Version: 1.0 (MVP)

---

# Goal

Allow users to create dynamic audiences based on contact attributes, list
membership, and tags.

Unlike Lists, Segments are automatically updated whenever contacts match or stop
matching the defined rules.

---

# Dependencies

Requires

- Authentication
- Dashboard
- Contacts
- Lists
- Tags

Provides

- Dynamic Audience
- Rule Builder

Used By

- Campaigns
- Automation
- Reports

---

# Features

- Segments Overview
- Create Segment
- Edit Segment
- Delete Segment
- View Segment
- Rule Builder
- Live Contact Count
- Preview Matching Contacts
- Search
- Pagination

---

# UI

## Segments Table

Columns

- Name
- Total Contacts
- Created At

Actions

- View
- Edit
- Delete

Supports

- Search
- Pagination

---

## Create Segment

Fields

- Name
- Description

Rule Builder

---

## Rule Builder

Support

Contact Fields

- Email
- First Name
- Last Name
- Company
- Status

Lists

- Is In List
- Is Not In List

Tags

- Has Tag
- Does Not Have Tag

Operators

- AND
- OR

---

## Segment Details

Display

- Name
- Description
- Total Matching Contacts

Tabs

- Rules
- Contacts

---

## Contacts Tab

Display all contacts matching the segment.

Read Only

---

# API

GET /segments

GET /segments/:id

POST /segments

PATCH /segments/:id

DELETE /segments/:id

POST /segments/:id/preview

GET /segments/:id/contacts

---

# Database

## Segment

Fields

- id
- accountId
- name
- description
- rules
- status
- createdAt
- updatedAt
- deletedAt

Status

- ACTIVE
- ARCHIVED

---

# Business Rules

- Segment names must be unique per account.
- Soft delete segments.
- Archived segments are ignored by Campaigns.
- Segments update automatically.
- Contacts cannot be manually added.
- Contacts cannot be manually removed.

---

# Validation

Required

- Name
- Rules

Optional

- Description

---

# Acceptance

Users can

✓ Create Segments

✓ Edit Segments

✓ Delete Segments

✓ Archive Segments

✓ Preview Contacts

✓ View Matching Contacts

✓ Search Segments

✓ Paginate Segments

---

# Not Included

- Nested Groups
- Saved Rule Templates
- AI Segment Builder
- Predictive Segmentation
