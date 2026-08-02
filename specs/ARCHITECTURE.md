# Architecture

Version: 1.0 (MVP)

---

# Purpose

This document defines the technical architecture of the Email Marketing
Platform.

All implementations must follow these standards.

Keep the project simple, modular, and maintainable.

---

# Tech Stack

## Frontend

- Next.js 15
- React 19
- TypeScript
- Tailwind CSS
- shadcn/ui
- TanStack Table
- React Hook Form
- Zod
- Lexical Editor
- Recharts

---

## Backend

- NestJS
- TypeScript
- Prisma ORM
- PostgreSQL
- Redis
- BullMQ

---

## DevOps

- Turborepo
- pnpm
- Docker
- GitHub Actions

---

# Repository Structure

```
apps/
    web/
    api/
    worker/

packages/
    ui/
    database/
    shared/
    email/
    config/

specs/

```

---

# Architecture

```
Frontend

↓

REST API

↓

Service Layer

↓

Repository

↓

Database
```

Business logic belongs inside Services.

Never inside Controllers.

---

# API Rules

- REST API only
- JSON only
- Versioned endpoints

Example

```
/api/v1/contacts

/api/v1/campaigns
```

---

# Database

Database

PostgreSQL

ORM

Prisma

Rules

- UUID IDs
- createdAt
- updatedAt
- accountId
- Soft delete where appropriate

---

# Authentication

- JWT
- Refresh Token
- Password Hashing
- Email Verification

Future

- OAuth
- Passkeys
- Two Factor Authentication

---

# Background Jobs

Use BullMQ for

- Email Sending
- Campaign Scheduling
- CSV Import
- CSV Export
- Automation

Never perform long-running jobs in HTTP requests.

---

# Email System

Support

SMTP

API Providers

Email sending must be abstracted behind an Email Service.

Business modules must never directly communicate with providers.

---

# File Storage

Use S3 compatible storage.

Examples

- AWS S3
- Cloudflare R2
- MinIO

---

# Coding Standards

## Naming

Files

kebab-case

Classes

PascalCase

Variables

camelCase

Constants

UPPER_SNAKE_CASE

---

## Folder Structure

Every feature follows

Controller

↓

Service

↓

Repository

↓

Database

---

## General Rules

- Keep functions small
- Avoid duplicate code
- Reuse existing components
- Reuse utilities
- Use TypeScript everywhere
- Use async/await
- Prefer composition

---

# Validation

Frontend

React Hook Form + Zod

Backend

DTO Validation

Business Validation

Never trust frontend validation.

---

# Error Handling

Use standard API responses.

Success

```json
{
  "success": true,
  "data": {}
}
```

Error

```json
{
  "success": false,
  "message": "Something went wrong."
}
```

Never expose internal server errors.

---

# Security

Always

- Validate input
- Hash passwords
- Check account ownership
- Validate permissions

Never

- Store plain passwords
- Expose secrets
- Trust client data

---

# Frontend Rendering Architecture

See specs/NEXTJS_STANDARDS.md for full details.

Summary:

- Server Components by default
- No `'use client'` on pages or layouts
- Data fetching on the server using async components
- Auth guard as async server component with Suspense
- `loading.tsx` for every route segment
- Client components only for interactive leaf nodes
- Server Actions for mutations with `revalidatePath`

---

# Performance

Always

- Pagination
- Lazy loading
- Background jobs
- Database indexes

Avoid

- N+1 queries
- SELECT \*
- Large payloads

---

# Testing

Every module should have

- Unit Tests
- API Tests

Critical features should also have

- E2E Tests

---

# Definition of Done

A feature is complete when

- Code builds
- Types pass
- Lint passes
- Tests pass
- Documentation updated

---

End of Document
