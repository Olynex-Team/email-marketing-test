# Lists

Version: 1.0 (MVP)

---

# Goal

Organize contacts into reusable mailing lists.

Lists provide a simple way to group subscribers for campaigns and automations.

---

# Features

- Lists Overview
- Create List
- Edit List
- Delete List
- View List
- Add Contacts
- Remove Contacts
- Search Lists
- Pagination

---

# UI

## Lists Table

Columns

- Name
- Description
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

## Create List

Fields

- Name
- Description

---

## Edit List

Allow updating

- Name
- Description

---

## List Details

Display

- Name
- Description
- Total Contacts

Tabs

- Contacts
- Activity (Future)

---

## Contacts Tab

Display contacts belonging to this list.

Allow

- Add Contacts
- Remove Contacts

---

# API

GET /lists

GET /lists/:id

POST /lists

PATCH /lists/:id

DELETE /lists/:id

POST /lists/:id/contacts

DELETE /lists/:id/contacts/:contactId

---

# Database

## List

Fields

- id
- accountId
- name
- description
- createdAt
- updatedAt

---

## ContactList

Fields

- contactId
- listId
- createdAt

Composite Primary Key

(contactId, listId)

---

# Business Rules

- List names must be unique per account.
- Deleting a list does NOT delete contacts.
- A contact may belong to multiple lists.
- A list may contain many contacts.
- Duplicate contact assignments are not allowed.

---

# Validation

Required

- Name

Optional

- Description

---

# Acceptance

Users can

✓ Create Lists

✓ Edit Lists

✓ Delete Lists

✓ View Lists

✓ Add Contacts

✓ Remove Contacts

✓ Search Lists

✓ Paginate Lists

---

# Not Included

- Dynamic Lists
- Smart Lists
- List Permissions
- List Analytics
