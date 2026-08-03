# Contacts

Version: 1.0 (MVP)

---

# Goal

Manage subscribers for email campaigns.

This module provides subscriber management, bulk operations, and asynchronous
CSV import/export using the queue infrastructure.

---

# Features

- Contacts List
- Create Contact
- Edit Contact
- Delete Contact (Soft Delete)
- View Contact
- Search
- Filter
- Pagination
- Bulk Selection
- Bulk Actions
- CSV Import
- CSV Export

---

# UI

## Contacts List

Columns

- Name
- Email
- Status
- Created At

Actions

- View
- Edit
- Delete

Supports

- Search
- Filters
- Pagination
- Bulk Selection

---

## Create Contact

Fields

- First Name
- Last Name
- Email
- Phone (Optional)
- Company (Optional)

---

## Edit Contact

Allow editing all contact information.

---

## Contact Details

Display

- Contact Information
- Subscription Status
- Created Date
- Last Updated

---

## Bulk Actions

Support

- Delete
- Export
- Change Status

---

## CSV Import

Flow

Upload CSV

↓

Map Columns

↓

Validate Data

↓

Create Import Job

↓

Queue Job (BullMQ)

↓

Worker Processes Contacts

↓

Track Progress

↓

Import Summary

---

## CSV Export

Flow

Choose Contacts

↓

Create Export Job

↓

Queue Job

↓

Worker Generates CSV

↓

Download File

---

# API

## Contacts

GET /contacts

GET /contacts/:id

POST /contacts

PATCH /contacts/:id

DELETE /contacts/:id

---

## Import

POST /contacts/import

GET /contacts/import/:jobId

---

## Export

POST /contacts/export

GET /contacts/export/:jobId

---

# Database

## Contact

Fields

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
- deletedAt

Status

- SUBSCRIBED
- UNSUBSCRIBED
- BOUNCED
- COMPLAINED
- PENDING

---

# Queue Jobs

Contacts Import

Queue

contacts:import

Worker

Process CSV

Insert Contacts

Track Progress

---

Contacts Export

Queue

contacts:export

Worker

Generate CSV

Store File

Return Download URL

---

# Business Rules

- Email must be unique per account.
- Soft delete contacts.
- Deleted contacts are excluded from queries.
- Search by name or email.
- Pagination required.
- Bulk actions operate only on selected contacts.
- CSV import skips duplicate emails.
- Invalid rows are reported.
- Large imports run through BullMQ.
- Large exports run through BullMQ.
- Import/Export progress must be trackable.

---

# Validation

Required

- Email

Optional

- First Name
- Last Name
- Phone
- Company

Email must be valid.

---

# Acceptance

Users can

✓ Create Contact

✓ Edit Contact

✓ Delete Contact

✓ Search Contacts

✓ Filter Contacts

✓ Paginate Contacts

✓ Bulk Delete

✓ Import Contacts

✓ Export Contacts

✓ Track Import Progress

✓ Track Export Progress

---

# Not Included

- Lists
- Tags
- Segments
- Contact Notes
- Custom Fields
- Contact Activity Timeline
- CRM Features

These will be implemented in future modules.
