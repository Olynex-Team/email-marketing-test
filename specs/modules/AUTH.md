# Authentication

Version: 1.0 (MVP)

---

# Goal

Allow users to securely create an account, authenticate, recover passwords, and
manage their session.

---

# Features

- Register
- Login
- Logout
- Email Verification
- Forgot Password
- Reset Password
- Current User
- Update Profile

---

# UI

## Register

Fields

- Full Name
- Email
- Password
- Confirm Password

Action

- Create Account

---

## Login

Fields

- Email
- Password

Actions

- Login
- Forgot Password

---

## Forgot Password

Fields

- Email

Action

- Send Reset Link

---

## Reset Password

Fields

- Password
- Confirm Password

Action

- Update Password

---

## Verify Email

Display verification status.

Allow resending verification email.

---

## Profile

Display

- Name
- Email

Allow

- Update Name
- Change Password

---

# API

POST /auth/register

POST /auth/login

POST /auth/logout

POST /auth/forgot-password

POST /auth/reset-password

POST /auth/verify-email

GET /auth/me

PATCH /users/profile

---

# Database

## User

- id
- accountId
- fullName
- email
- passwordHash
- emailVerifiedAt
- isActive
- createdAt
- updatedAt

---

## RefreshToken

- id
- userId
- token
- expiresAt
- createdAt

---

## PasswordResetToken

- id
- userId
- token
- expiresAt

---

## EmailVerificationToken

- id
- userId
- token
- expiresAt

---

# Business Rules

- Email must be unique.
- Passwords must be hashed.
- Email verification required.
- JWT authentication.
- Refresh token authentication.
- Logout invalidates refresh token.
- Reset links expire.
- Verification links expire.
- Invalidate old refresh tokens after password reset.

---

# Validation

Register

- All fields required.
- Valid email.
- Password confirmation must match.

Login

- Email required.
- Password required.

Forgot Password

- Valid email.

Reset Password

- Password confirmation required.

---

# Acceptance

Users can:

- Register
- Verify email
- Login
- Logout
- Reset password
- View profile
- Update profile

Authentication protects all private routes.

---

# Future

Not included in MVP

- Google Login
- GitHub Login
- Microsoft Login
- Magic Link
- Passkeys
- Two Factor Authentication
- Team Authentication
