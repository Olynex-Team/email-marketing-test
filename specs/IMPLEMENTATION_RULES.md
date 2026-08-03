# AI Implementation Rules

Version: 1.0 (MVP)

---

## Purpose

These rules define how AI should implement features in this project.

Always follow these rules before writing code.

---

## Before Coding

Always read:

- specs/PROJECT.md
- specs/ARCHITECTURE.md
- specs/STYLE_GUIDE.md
- specs/IMPLEMENTATION_RULES.md
- specs/NEXTJS_STANDARDS.md
- The requested module specification

Inspect the existing project before making changes.

---

## Scope

Implement only the requested module.

Do not modify unrelated features.

Do not build future features unless explicitly requested.

---

## Architecture

Reuse the existing project structure.

Never replace existing architecture without approval.

Prefer improving existing code instead of rewriting it.

---

## Dependencies

Do not install new packages unless absolutely necessary.

Before adding a dependency:

- Explain why it is needed.
- Check if an existing package already solves the problem.

---

## Code Quality

Always:

- Use TypeScript.
- Keep functions small.
- Write reusable code.
- Follow project naming conventions.
- Reuse existing components.
- Reuse utilities.

Avoid duplicate logic.

---

## API

Follow the existing REST API structure.

Use DTO validation.

Return the standard API response format.

---

## Database

Use Prisma only.

Never edit the database manually.

Create migrations for schema changes.

Use UUID IDs.

---

## UI

Follow STYLE_GUIDE.md.

Reuse existing components.

Keep layouts consistent.

Desktop is the primary experience.

---

## Performance

Use pagination.

Avoid unnecessary queries.

Move long-running tasks to BullMQ.

Do not block HTTP requests.

---

## Security

Never expose secrets.

Validate all input.

Hash passwords.

Verify account ownership.

Never trust frontend validation.

---

## Documentation

If implementation differs from the specification,

explain why before making changes.

---

## Output

After each implementation provide:

- Summary
- Files Created
- Files Modified
- Database Changes
- New Dependencies (if any)
- Remaining Tasks

---

End of Document
