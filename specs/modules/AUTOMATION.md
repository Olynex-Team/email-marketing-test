Create the complete specification for:

specs/Modules/AUTOMATION.md

Follow exactly the same documentation style used for:

- CONTACTS.md
- LISTS.md
- SEGMENTS.md
- TEMPLATES.md
- CAMPAIGNS.md
- REPORTS.md

This is NOT an implementation document.

It is the master specification for the Automation module.

Include:

# Goal

# Dependencies

Requires

Provides

Used By

# Features

# Workflow Concepts

Workflow

Trigger

Condition

Action

Delay

Wait

Exit

# Supported Triggers (MVP)

Examples:

- Contact Added
- Tag Added
- List Joined
- Campaign Completed
- Manual Entry

Future:

- Email Opened
- Link Clicked
- Form Submitted
- Purchase
- API Trigger
- Webhook Trigger

# Supported Conditions

Examples:

- Has Tag
- In List
- Field Equals
- Campaign Status
- Delay Completed

Future:

- Opened Email
- Clicked Link
- Score
- Geography
- Time Window

# Supported Actions

Examples:

- Send Campaign
- Add Tag
- Remove Tag
- Add To List
- Remove From List
- Wait
- Delay

Future:

- Webhook
- HTTP Request
- AI Action
- CRM Action
- Slack
- SMS

# Workflow Status

Draft

Active

Paused

Archived

# Execution Engine

Describe how workflows execute.

# Queue Integration

Describe how Automation uses BullMQ.

# Event Tracking Integration

Describe how TrackingEvents become Automation triggers.

# Reports Integration

Describe Automation reporting.

# API

# Database

Workflow

WorkflowNode

WorkflowExecution

WorkflowExecutionStep

# Business Rules

# Validation

# Acceptance

# Not Included

Examples:

- AI Decisions
- Branch Testing
- Predictive Sending
- CRM Sync
- Marketplace

Keep the document architecture-first.

Do not include implementation details.

This document should become the source of truth for every future Automation
phase.
