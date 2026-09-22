---
name: Public invoice entry
description: Authentication boundary for invoice creation versus stored invoice management.
---

Opening the shared app link must take users directly to invoice creation without showing sign-in or sign-up. Creating, refreshing, previewing, downloading, and sharing an invoice must work while signed out. Authentication is required only when opening database-backed invoice history.

**Why:** Invoice creation is the primary operational workflow and must not be blocked by account onboarding.

**How to apply:** Keep the root, creation, and preview routes public. Gate only stored invoice-management routes and skip database persistence gracefully for signed-out PDF workflows.