/**
 * ZATCA FATOORA Phase 1 – QR Code TLV Encoder
 *
 * Encodes invoice data into the Base64 TLV string required by Saudi Arabia's
 * Zakat, Tax and Customs Authority (ZATCA) e-Invoicing regulations.
 *
 * TLV fields (Phase 1 – Simplified Tax Invoice):
 *   Tag 1 – Seller Name
 *   Tag 2 – VAT Registration Number
 *   Tag 3 – Invoice Date & Time (ISO 8601)
 *   Tag 4 – Invoice Total Amount (incl. VAT)
 *   Tag 5 – VAT Amount
 *
 * Phase 2 extension points are intentionally left as stubs at the bottom
 * of this file so they can be filled in without changing the public API.
 */

export interface ZatcaPhase1Data {
  sellerName: string;       // Tag 1
  vatNumber: string;        // Tag 2
  invoiceDateTime: string;  // Tag 3 – ISO 8601, e.g. "2026-08-03T12:00:00Z"
  totalAmount: string;      // Tag 4 – "1725.00"
  vatAmount: string;        // Tag 5 – "225.00"
}

/** Validation result */
export interface ZatcaValidation {
  valid: boolean;
  missingFields: string[];
}

/** Encode a single TLV triplet */
function encodeTLV(tag: number, value: string): Uint8Array {
  const valueBytes = new TextEncoder().encode(value);
  const buf = new Uint8Array(2 + valueBytes.length);
  buf[0] = tag;
  buf[1] = valueBytes.length;
  buf.set(valueBytes, 2);
  return buf;
}

/** Concatenate multiple Uint8Arrays */
function concat(arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((n, a) => n + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) { out.set(a, offset); offset += a.length; }
  return out;
}

/**
 * Encode ZATCA Phase 1 data as a Base64 TLV string.
 * Returns the Base64 string to be rendered as the QR code value.
 */
export function encodeZatcaQR(data: ZatcaPhase1Data): string {
  const tlv = concat([
    encodeTLV(1, data.sellerName),
    encodeTLV(2, data.vatNumber),
    encodeTLV(3, data.invoiceDateTime),
    encodeTLV(4, data.totalAmount),
    encodeTLV(5, data.vatAmount),
  ]);
  // btoa works with latin1; convert via charCodeAt to handle all byte values
  return btoa(Array.from(tlv, (b) => String.fromCharCode(b)).join(""));
}

/**
 * Validate that all required Phase 1 fields are present and non-empty.
 * Returns `{ valid: true }` or `{ valid: false, missingFields: [...] }`.
 */
export function validateZatcaData(data: Partial<ZatcaPhase1Data>): ZatcaValidation {
  const required: { key: keyof ZatcaPhase1Data; label: string }[] = [
    { key: "sellerName",      label: "Seller Name" },
    { key: "vatNumber",       label: "VAT Number" },
    { key: "invoiceDateTime", label: "Invoice Date/Time" },
    { key: "totalAmount",     label: "Invoice Total Amount" },
    { key: "vatAmount",       label: "VAT Amount" },
  ];
  const missing = required
    .filter(({ key }) => !data[key] || String(data[key]).trim() === "")
    .map(({ label }) => label);
  return { valid: missing.length === 0, missingFields: missing };
}

// ─── Phase 2 Extension Stubs ─────────────────────────────────────────────────
// When Phase 2 compliance is required, fill in the functions below.
// The existing Phase 1 API remains unchanged.

export interface ZatcaPhase2Data extends ZatcaPhase1Data {
  // UUID invoice identifier, cryptographic stamp, etc.
  invoiceHash?: string;
  cryptographicStamp?: string;
}

/**
 * Phase 2 encoder stub – extend this to support clearance/reporting mode.
 * Currently falls back to Phase 1 encoding.
 */
export function encodeZatcaQRPhase2(data: ZatcaPhase2Data): string {
  // TODO: add Phase 2 TLV tags (6–8) and XML payload when required
  return encodeZatcaQR(data);
}
