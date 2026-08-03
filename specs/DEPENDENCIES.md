# Module Dependencies

Version: 1.0

---

# Purpose

This document describes how modules relate to each other.

It is **not** a feature specification.

It helps developers and AI assistants understand:

- Module dependencies
- Data flow
- Build order
- Future integration points

---

# System Overview

Authentication

↓

Dashboard

↓

Audience

↓

Content

↓

Campaigns

↓

Reports

↓

Automation

↓

Settings

---

# Module Dependency Graph

Authentication

↓

Dashboard

↓

Contacts

├── Lists ├── Tags └── Segments

↓

Web Forms

↓

Templates

↓

Email Builder

↓

Campaigns

├── Reports └── Automation

↓

Inbox Tracking

↓

Settings

---

# Module Responsibilities

## Authentication

Responsible for

- Users
- Sessions
- Roles
- Permissions

Provides

- Current User
- Account Isolation

---

## Dashboard

Responsible for

- Navigation
- Layout
- Shared UI

Provides

- Dashboard Shell

---

## Contacts

Responsible for

- Subscribers
- Contact Information

Used By

- Lists
- Tags
- Segments
- Web Forms
- Campaigns

---

## Lists

Responsible for

- Static Contact Groups

Depends On

- Contacts

Used By

- Segments
- Campaigns

---

## Tags

Responsible for

- Flexible Contact Labels

Depends On

- Contacts

Used By

- Segments
- Campaigns
- Automation

---

## Segments

Responsible for

- Dynamic Audiences

Depends On

- Contacts
- Lists
- Tags

Used By

- Campaigns
- Automation

---

## Web Forms

Responsible for

- Public Subscriber Collection

Depends On

- Contacts
- Lists
- Tags

Provides

- New Subscribers

---

## Templates

Responsible for

- Email Metadata
- Template Library

Depends On

- Authentication

Used By

- Email Builder
- Campaigns

---

## Email Builder

Responsible for

- Visual Email Design
- Builder JSON
- HTML Generation

Depends On

- Templates

Provides

- HTML Email
- Builder Content

Used By

- Campaigns

---

## Queue Infrastructure

Responsible for

- Job Queue
- Workers
- Background Processing

Provides

- Email Queue
- Import Queue
- Export Queue

Used By

- Contacts
- Campaigns
- Reports
- Automation

---

## Campaigns

Responsible for

- Campaign Lifecycle
- Audience Selection
- Scheduling
- Sending

Depends On

- Contacts
- Lists
- Tags
- Segments
- Templates
- Email Builder
- Queue Infrastructure

Provides

- Campaign Snapshot
- Delivery Jobs

Used By

- Reports
- Automation

---

## Reports

Responsible for

- Opens
- Clicks
- Bounces
- Delivery Statistics

Depends On

- Campaigns

Provides

- Campaign Analytics

Used By

- Automation

---

## Automation

Responsible for

- Workflow Execution

Depends On

- Campaigns
- Reports
- Contacts
- Tags

Provides

- Automated Campaigns

---

## Inbox Tracking

Responsible for

- Replies
- Inbox Events

Depends On

- Campaigns

---

## Settings

Responsible for

- Account Settings
- Sender Identities
- Domains
- Preferences

Independent

Accessible by all modules.

---

# Data Flow

Visitor

↓

Web Form

↓

Contact

↓

List / Tag

↓

Segment

↓

Campaign

↓

Queue

↓

Worker

↓

Email Provider

↓

Recipient

↓

Tracking

↓

Reports

↓

Automation

---

# Campaign Data Flow

Template

↓

Template Snapshot

↓

Builder Content

↓

Generated HTML

↓

Campaign

↓

Queue

↓

Worker

↓

Email Provider

↓

Tracking

---

# Queue Usage

Contacts

- CSV Import
- CSV Export

Campaigns

- Test Email
- Send Campaign
- Scheduled Campaign

Reports

- Statistics Processing

Automation

- Workflow Execution

---

# Build Order

1. Authentication
2. Dashboard
3. Queue Infrastructure
4. Contacts
5. Lists
6. Tags
7. Segments
8. Web Forms
9. Templates
10. Email Builder
11. Campaigns
12. Reports
13. Automation
14. Inbox Tracking
15. Settings

---

# Future Modules

- AI Assistant
- Landing Pages
- Dynamic Variables
- Reusable Blocks
- Integrations
- API Keys
- Marketplace
