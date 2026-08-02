# Contacts

Version: 1.0 (MVP)

---

# Goal

Manage subscribers for email campaigns.

---

# Features

- Contact List
- Create Contact
- Edit Contact
- Delete Contact
- View Contact
- Import CSV
- Export CSV
- Search
- Filter
- Bulk Actions

---

# UI

## Contact List

Columns

- Name
- Email
- Status
- Tags
- Lists
- Created At

Actions

- View
- Edit
- Delete

---

## Create Contact

Fields

- First Name
- Last Name
- Email
- Phone (Optional)
- Company (Optional)
- Tags
- Lists

---

## Edit Contact

Allow updating all contact information.

---

## Contact Details

Display

- Personal Information
- Lists
- Tags
- Activity Summary

---

## Bulk Actions

Support

- Delete
- Add Tags
- Remove Tags
- Add to List
- Remove from List

---

## Import

CSV Upload

Map CSV columns before import.

Show import summary.

---

## Export

Export selected contacts or entire list as CSV.

---

# API

GET /contacts

GET /contacts/:id

POST /contacts

PATCH /contacts/:id

DELETE /contacts/:id

POST /contacts/import

GET /contacts/export

---

# Database

## Contact

- id
- accountId
- firstName
- lastName
- email
- phone
- company
- status
- createdAt
- updatedAt

---

# Business Rules

- Email must be unique per account.
- Soft delete contacts.
- Import skips duplicates.
- Bulk actions support multiple contacts.
- Search by name or email.

---

# Validation

Required

- Email

Optional

- Name
- Phone
- Company

---

# Acceptance

User can

- Create contacts
- Edit contacts
- Delete contacts
- Search contacts
- Import contacts
- Export contacts
- Perform bulk actions

---

# Future

Not included in MVP

- Custom Fields
- Contact Notes
- Contact Timeline
- Lead Scoring
- CRM Integration
