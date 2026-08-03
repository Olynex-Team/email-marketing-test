# Tags

Version: 1.0 (MVP)

---

# Goal

Allow users to categorize contacts using reusable labels.

Tags provide flexible organization beyond Lists and are used for filtering,
segmentation, automation, and campaign targeting.

---

# Dependencies

Requires

- Authentication
- Dashboard
- Contacts
- Lists

Provides

- Tag Management
- ContactTag Relationship

Used By

- Segments
- Campaigns
- Automation

---

# Features

- Tags Overview
- Create Tag
- Edit Tag
- Delete Tag
- View Tag
- Assign Tags to Contacts
- Remove Tags from Contacts
- Search Tags
- Pagination

---

# UI

## Tags Table

Columns

- Name
- Color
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

## Create Tag

Fields

- Name
- Color

---

## Edit Tag

Allow updating

- Name
- Color

---

## Tag Details

Display

- Name
- Color
- Total Contacts

Tabs

- Contacts

---

## Contacts Tab

Display all contacts having this tag.

Allow

- Add Contacts
- Remove Contacts

---

# API

GET /tags

GET /tags/:id

POST /tags

PATCH /tags/:id

DELETE /tags/:id

GET /tags/:id/contacts

GET /tags/:id/available-contacts

POST /tags/:id/contacts

DELETE /tags/:id/contacts/:contactId

---

# Database

## Tag

Fields

- id
- accountId
- name
- color
- status
- createdAt
- updatedAt
- deletedAt

Status

- ACTIVE
- ARCHIVED

---

## ContactTag

Fields

- contactId
- tagId
- createdAt

Composite Primary Key

(contactId, tagId)

---

# Business Rules

- Tag names must be unique per account.
- Soft delete tags.
- Archived tags cannot be assigned to new contacts.
- Deleting a tag must not delete contacts.
- A contact can have multiple tags.
- A tag can belong to multiple contacts.
- Duplicate assignments are not allowed.

---

# Validation

Required

- Name
- Color

Color

- Hex Color
- Example: #3B82F6

---

# Acceptance

Users can

✓ Create Tags

✓ Edit Tags

✓ Delete Tags

✓ Archive Tags

✓ View Tags

✓ Assign Tags

✓ Remove Tags

✓ Search Tags

✓ Paginate Tags

---

# Not Included

- Nested Tags
- Tag Groups
- AI Tag Suggestions
- Auto Tagging
