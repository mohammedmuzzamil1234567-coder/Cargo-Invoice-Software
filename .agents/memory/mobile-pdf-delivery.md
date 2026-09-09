---
name: Mobile PDF delivery
description: Browser constraints and expected fallback behavior for invoice PDF delivery on phones.
---

Prefer native file sharing when the WhatsApp Business API is unavailable on mobile, while still triggering the PDF download first.

**Why:** WhatsApp links can prefill text but cannot attach local files. Android and iPhone can pass a PDF through the native share sheet, but iOS does not permit a website to silently save into the Files app.

**How to apply:** Keep server-side WhatsApp Business sending as the only fully automatic attachment path. On phones, share the generated PDF through the native share sheet; on desktop, download it and open the prepared WhatsApp chat with honest manual-attachment guidance.