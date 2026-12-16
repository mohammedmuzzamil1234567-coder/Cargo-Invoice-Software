---
name: Sign-in first entry
description: Authentication boundary requiring single-owner username/password sign-in before accessing the invoice app.
---

Opening the website link must show the username-and-password sign-in screen first (no email prompt, no Google sign-in, no public sign-up). All invoice creation, preview, saving, downloading, and Invoice History routes sit behind server-verified single-owner session auth (`HttpOnly` signed cookie, salted scrypt hash on the server, login attempt throttling).

**Why:** On December 16, 2026, the user replaced Replit-managed Clerk (which required email/social auth) with a single-owner username/password login while requiring continued access to all previously saved invoices across dev and production.

**How to apply:** Keep all invoice routes protected by `requireAuth` (cookie session verified via `ownerAuth.ts`), never expose credentials or hashes to the browser, and do not filter existing invoices by legacy Clerk `owner_id` values so the single owner retains access to all saved invoices.
