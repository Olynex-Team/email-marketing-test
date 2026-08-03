# Campaigns

Version: 1.0 (MVP)

---

# Goal

Allow users to create, schedule, send and monitor email campaigns.

Campaigns combine Audience, Email Content and Delivery into a single workflow.

Campaigns always use a snapshot of a Template so future Template edits never
affect existing campaigns.

---

# Dependencies

Requires

- Authentication
- Dashboard
- Contacts
- Lists
- Tags
- Segments
- Templates
- Email Builder
- Queue Infrastructure

Provides

- Email Campaigns
- Scheduling
- Delivery
- Sending Progress

Used By

- Reports
- Automation

---

# Features

- Campaign Dashboard
- Campaign Wizard
- Audience Selection
- Template Selection
- Builder Editing
- Template Snapshot
- Send Test Email
- Schedule Campaign
- Send Immediately
- Sending Queue
- Sending Progress
- Cancel Scheduled Campaign
- Duplicate Campaign

---

# Campaign Workflow

Campaign

↓

Audience

↓

Template

↓

Builder

↓

Review

↓

Schedule

↓

Queue

↓

Worker

↓

Email Provider

↓

Reports

---

# Campaign Types

- Regular Campaign

Future

- A/B Test
- RSS Campaign
- Automation Campaign

---

# UI

## Campaign List

Columns

- Name
- Status
- Audience
- Scheduled At
- Created At

Actions

- Edit
- Duplicate
- Delete
- Cancel
- View Progress

---

## Campaign Wizard

Step 1

Campaign Information

Step 2

Audience

Step 3

Content

Step 4

Review

Step 5

Schedule

---

# Audience

Allow

- Lists
- Segments
- Tags

Show

Estimated Recipients

---

# Content

Choose

Existing Template

OR

Blank Template

↓

Create Snapshot

↓

Open Builder

---

# Schedule

Options

- Send Now
- Schedule Later

Timezone aware.

---

# Sending

Use

BullMQ

Worker

Chunked Sending

Retry Failed Jobs

Progress Tracking

---

# API

GET /campaigns

GET /campaigns/:id

POST /campaigns

PATCH /campaigns/:id

DELETE /campaigns/:id

POST /campaigns/:id/test

POST /campaigns/:id/send

POST /campaigns/:id/schedule

POST /campaigns/:id/cancel

POST /campaigns/:id/duplicate

GET /campaigns/:id/progress

---

# Database

Campaign

Fields

- id
- accountId
- name
- subject
- previewText
- templateId
- templateSnapshot
- builderContent
- htmlContent
- audience
- status
- scheduledAt
- sentAt
- createdAt
- updatedAt
- deletedAt

Status

- DRAFT
- SCHEDULED
- SENDING
- SENT
- FAILED
- CANCELLED
- ARCHIVED

---

# Business Rules

- Campaign names unique per account.
- Soft delete campaigns.
- Sending uses Queue.
- Scheduled campaigns may be cancelled.
- Sent campaigns are immutable.
- Campaign always stores a Template Snapshot.
- Editing Templates never affects existing Campaigns.

---

# Validation

Required

- Name
- Audience
- Subject
- HTML

---

# Acceptance

Users can

✓ Create Campaign

✓ Select Audience

✓ Select Template

✓ Edit Snapshot

✓ Send Test Email

✓ Schedule

✓ Send

✓ Track Progress

✓ Cancel Scheduled Campaign

✓ Duplicate Campaign

---

# Not Included

- A/B Testing
- AI Subject Lines
- AI Audience Suggestions
- Multi-language Campaigns
- Journey Builder
