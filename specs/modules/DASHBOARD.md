# Dashboard

Version: 1.0 (MVP)

---

# Goal

Provide users with a clear overview of their email marketing account, recent
activity, and quick access to common actions after logging in.

---

# Features

- Application Layout
- Sidebar Navigation
- Header
- Dashboard Overview
- Quick Actions
- Recent Campaigns
- Recent Contacts
- Account Summary

---

# UI

## Layout

- Left Sidebar
- Top Header
- Main Content Area

---

## Sidebar

Navigation

- Dashboard
- Audience
  - Contacts
  - Lists
  - Segments
  - Tags
- Campaigns
- Templates
- Email Editor
- Automation
- Reports
- Inbox Tracker
- Settings

---

## Header

Display

- Page Title
- User Avatar
- Logout

Future

- Notifications
- Search

---

## Dashboard Cards

Display

- Total Contacts
- Total Lists
- Total Campaigns
- Emails Sent

---

## Recent Campaigns

Table

Columns

- Name
- Status
- Sent At

Action

- View

---

## Recent Contacts

Table

Columns

- Name
- Email
- Date Added

Action

- View

---

## Quick Actions

Buttons

- Import Contacts
- Create Campaign
- Create Template

---

# API

GET /dashboard/summary

GET /dashboard/recent-campaigns

GET /dashboard/recent-contacts

---

# Database

Read Only

- User
- Contact
- Campaign
- List

No new tables.

---

# Business Rules

- Dashboard requires authentication.
- Only display current user's data.
- Empty states when no data exists.
- Cards update from live database.

---

# Validation

None

Dashboard is read-only.

---

# Acceptance

User can

- Navigate using Sidebar
- Logout
- View account summary
- View recent campaigns
- View recent contacts
- Access every module from Sidebar

---

# Future

Not included in MVP

- Charts
- Revenue Metrics
- Team Activity
- AI Insights
- Inbox Widget
