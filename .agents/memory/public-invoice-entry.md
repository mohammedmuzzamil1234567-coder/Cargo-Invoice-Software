---
name: Sign-in first entry
description: Authentication boundary requiring sign-in before accessing the invoice app.
---

Opening the website link must show the sign-in screen first. Creating, previewing, saving, downloading, and viewing invoice history all sit behind Clerk authentication.

**Why:** On December 16, 2026, the user explicitly requested that opening the website link start at the sign-in screen first (superseding the earlier public-entry preference).

**How to apply:** Protect the root, creation, preview, and invoice history routes so unauthenticated visitors are redirected to the sign-in screen first, and keep only the sign-in and sign-up routes public.
