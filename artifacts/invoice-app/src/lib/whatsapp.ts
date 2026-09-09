const apiBase = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/api`;

export function normalizeWhatsAppNumber(value: string): string | null {
  const compact = value.replace(/[\s()-]/g, "");

  if (/^05\d{8}$/.test(compact)) {
    return `966${compact.slice(1)}`;
  }

  if (/^\+9665\d{8}$/.test(compact)) {
    return compact.slice(1);
  }

  if (/^\+\d{8,15}$/.test(compact)) {
    return compact.slice(1);
  }

  return null;
}

export async function getWhatsAppStatus(): Promise<{ configured: boolean }> {
  const response = await fetch(`${apiBase}/whatsapp/status`);
  if (!response.ok) return { configured: false };
  return response.json();
}

export async function sendInvoiceOnWhatsApp(args: {
  number: string;
  message: string;
  blob: Blob;
  filename: string;
}): Promise<void> {
  const form = new FormData();
  form.append("number", args.number);
  form.append("message", args.message);
  form.append("document", args.blob, args.filename);

  const response = await fetch(`${apiBase}/whatsapp/send`, {
    method: "POST",
    body: form,
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result.message || "WhatsApp sending failed");
  }
}

export function openWhatsAppFallback(number: string, message: string): void {
  const url = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

export function canShareInvoicePdf(blob: Blob, filename: string): boolean {
  if (!navigator.share || !navigator.canShare) return false;
  const file = new File([blob], filename, { type: "application/pdf" });
  return navigator.canShare({ files: [file] });
}

export async function shareInvoicePdf(args: {
  blob: Blob;
  filename: string;
  message: string;
}): Promise<void> {
  const file = new File([args.blob], args.filename, {
    type: "application/pdf",
  });
  await navigator.share({
    title: args.filename,
    text: args.message,
    files: [file],
  });
}