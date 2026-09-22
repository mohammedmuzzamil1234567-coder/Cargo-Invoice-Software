---
name: Invoice refresh lifecycle
description: Required cross-device behavior for invoice drafts and serial advancement.
---

Refreshing the browser, switching mobile apps, or returning from WhatsApp must preserve the active invoice data and invoice number on desktop, Android, and iPhone. The serial advances only after a successful PDF completion and an explicit move to the next invoice. Viewing or downloading a historical invoice must not advance the live serial.

**Why:** Mobile users regularly leave the browser to share through WhatsApp and then return. Treating that return like a new invoice can lose data or skip invoice numbers.

**How to apply:** Keep draft and completion state durable across reloads, and distinguish new invoices from historical view/edit/download flows whenever changing serial state. Consume the completion marker atomically when the creation form is entered so navigation can advance the serial only once. Never allow a stale saved draft to lower the current counter. The invoice number must remain manually editable; a higher manually entered numeric value becomes the counter baseline for future invoices.