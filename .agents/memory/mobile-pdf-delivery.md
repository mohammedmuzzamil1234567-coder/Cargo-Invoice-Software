---
name: Mobile PDF delivery
description: Browser constraints and expected fallback behavior for invoice PDF delivery on phones.
---

Prefer native file sharing when the WhatsApp Business API is unavailable on mobile, while still triggering the PDF download first. A share-sheet failure after PDF generation must not be reported as an invoice-generation failure.

**Why:** WhatsApp links can prefill text but cannot attach local files. Android and iPhone can pass a PDF through the native share sheet, but iOS does not permit a website to silently save into the Files app. Creating a PDF and saving its invoice record is asynchronous, so mobile browsers may reject a later share-sheet request because the original tap is no longer active.

**How to apply:** Keep server-side WhatsApp Business sending as the only fully automatic attachment path. On phones, try the native share sheet and, if the browser blocks it, report that the PDF was downloaded and offer a separate user-tapped retry plus a WhatsApp fallback. On desktop, download it and open the prepared WhatsApp chat with honest manual-attachment guidance.