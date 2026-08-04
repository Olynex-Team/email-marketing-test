# Reports

Version: 1.0 (MVP)

---

# Goal

Provide comprehensive analytics and reporting for campaigns, recipients, and
email delivery.

The Reports module aggregates delivery events, recipient activity, and campaign
performance into actionable insights.

Reports never own delivery data.

They consume data produced by:

- Campaigns
- CampaignRecipients
- CampaignEvents
- Email Providers
- Sender Identities

---

# Dependencies

Requires

- Authentication
- Dashboard
- Campaigns
- Email Providers
- Sender Identities
- Queue Infrastructure

Provides

- Campaign Analytics
- Recipient Activity
- Delivery Statistics
- Performance Reports

Used By

- Dashboard
- Automation (Future)
- AI Assistant (Future)

---

# Features

- Reports Dashboard
- Campaign Reports
- Recipient Activity
- Delivery Statistics
- Link Analytics
- Export Reports
- Live Progress
- Historical Reports

---

# Reports Dashboard

Display

Cards

- Campaigns Sent
- Total Recipients
- Delivered
- Failed
- Open Rate
- Click Rate
- Bounce Rate
- Complaint Rate
- Unsubscribe Rate

Charts

- Deliveries Over Time
- Opens Over Time
- Clicks Over Time

---

# Campaign Report

Display

Campaign

- Name
- Subject
- Sender
- Provider
- Status
- Sent At

Statistics

- Total Recipients
- Delivered
- Failed
- Pending
- Queued
- Opened
- Clicked
- Bounced
- Complained
- Unsubscribed

Rates

- Delivery Rate
- Open Rate
- Click Rate
- Bounce Rate
- Complaint Rate

---

# Data Sources

Reports aggregate data from:

- Campaign
- CampaignRecipient
- CampaignEvent
- TrackingEvent
- SenderIdentity
- EmailProvider

Reports never own data.

Reports never modify data.

Reports always aggregate immutable events.

---

# Recipient Activity

For every recipient display

- Name
- Email
- Status

Timeline

Delivered

↓

Opened

↓

Clicked

↓

Clicked Link

↓

Unsubscribed

↓

Complaint

---

# Delivery Statistics

Group by

Campaign

Provider

Sender

Date

Status

Metrics

- Sent
- Delivered
- Failed
- Queued
- Sending
- Pending

---

# Link Analytics

Display

URL

Clicks

Unique Clicks

CTR

Future

Heatmap

---

# Live Sending Progress

Display

Queued

Sending

Delivered

Failed

Progress Bar

Auto Refresh

---

# Export

Supported

- CSV
- Excel
- PDF

---

# Filters

Date Range

Campaign

Sender

Provider

Status

Tags

Lists

Segments

---

# API

Dashboard

GET /reports/dashboard

Campaigns

GET /reports/campaigns

GET /reports/campaigns/:id

Recipients

GET /reports/campaigns/:id/recipients

Activity

GET /reports/campaigns/:id/activity

Exports

GET /reports/campaigns/:id/export

---

# Database

Reports do not own data.

Reports aggregate

Campaign

CampaignRecipient

CampaignEvent

Future

TrackingEvent

LinkClick

OpenEvent

---

# Business Rules

Reports never modify campaign data.

Reports are read-only.

Every report is scoped by account.

Soft deleted campaigns are excluded.

Historical statistics remain available even after campaign completion.

---

# Dashboard Integration

Dashboard widgets consume Reports APIs.

Dashboard never queries Campaign tables directly.

---

# Performance

Large reports must be paginated.

Aggregations should be performed in SQL where possible.

Indexes should support

Campaign

Recipient Status

Delivery Status

Created At

---

# Multi-tenancy

Every query filters

accountId

No cross-account aggregation.

---

# Future Expansion

- Open Tracking Pixel
- Click Tracking
- Geographic Analytics
- Device Analytics
- Browser Analytics
- Email Client Analytics
- Heatmaps
- Revenue Attribution
- Funnel Reports
- AI Insights

---

# Acceptance

Users can

✓ View Dashboard Analytics

✓ View Campaign Reports

✓ View Recipient Activity

✓ View Delivery Statistics

✓ View Link Analytics

✓ Export Reports

✓ Monitor Live Progress

---

# Not Included

- Open Tracking
- Click Tracking
- Geographic Analytics
- Device Analytics
- Browser Analytics
- AI Recommendations
- Revenue Tracking
