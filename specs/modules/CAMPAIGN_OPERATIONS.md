# Campaign Operations

Version: 1.0 (MVP)

---

# Goal

Provide campaign monitoring, operational controls, and delivery visibility after
campaign execution begins.

This module does not send emails.

It provides visibility and management over existing campaign delivery processes.

---

# Dependencies

Requires:

- Authentication
- Dashboard
- Campaigns
- Queue Infrastructure
- Email Provider

Provides:

- Delivery Monitoring
- Recipient Status Tracking
- Retry Management
- Campaign Activity History

Used By:

- Reports
- Automation

---

# Features

## Campaign Overview

Display:

- Campaign status
- Audience size
- Delivery progress
- Content summary
- Schedule information

---

## Delivery Progress

Show:

- Total recipients
- Pending
- Queued
- Sending
- Sent
- Failed

Calculate:

- Completion percentage

---

## Recipient Delivery Table

Display:

Columns:

- Email
- Name
- Status
- Sent At
- Failure Reason

Filters:

- All
- Pending
- Sent
- Failed

---

## Retry Failed Recipients

Allow users to retry failed deliveries.

Rules:

- Only FAILED recipients can retry.
- Retried recipients return to QUEUED.
- Retry does not create duplicate recipients.

---

## Campaign Actions

Support:

- Cancel Scheduled Campaign
- Pause Sending
- Resume Sending

---

## Activity Timeline

Track:

- Campaign created
- Audience updated
- Content updated
- Scheduled
- Sending started
- Sending completed
- Cancelled

---

# Database

## CampaignEvent

Fields:

- id
- campaignId
- type
- metadata
- createdAt

Event Types:

- CREATED
- AUDIENCE_UPDATED
- CONTENT_UPDATED
- SCHEDULED
- STARTED
- COMPLETED
- FAILED
- CANCELLED

---

# API

GET /campaigns/:id/overview

GET /campaigns/:id/recipients

GET /campaigns/:id/events

POST /campaigns/:id/retry

POST /campaigns/:id/pause

POST /campaigns/:id/resume

---

# Business Rules

- Completed campaigns cannot be modified.
- Failed recipients can be retried.
- Retry creates new delivery jobs.
- Recipient history is preserved.
- Activity events are append-only.

---

# UI

Campaign Details Page:

Sections:

Overview

Delivery

Recipients

Activity

---

# Not Included

- Open tracking
- Click tracking
- Bounce processing
- Provider webhooks
- Analytics dashboards
- Automation triggers

---

# Acceptance

Users can:

✓ View campaign progress

✓ Inspect recipients

✓ Retry failed deliveries

✓ View campaign history

✓ Manage active campaigns
