import type { Invoice } from "@/lib/types";
import type { InvoiceCreateRequest, InvoiceResponse } from "@workspace/api-client-react";

export function invoiceToRequest(invoice: Invoice, paymentStatus: "PAID" | "UNPAID" = "UNPAID"): InvoiceCreateRequest {
  return {
    invoiceNumber: invoice.invoiceNumber,
    invoiceDate: invoice.invoiceDate.toISOString(),
    customerName: invoice.receiver.companyName || invoice.receiver.name,
    customerPhone: invoice.receiver.contactNumber || undefined,
    customerVatNumber: invoice.receiver.vatNumber || undefined,
    subtotal: invoice.subtotal,
    vat: invoice.totalVat,
    grandTotal: invoice.grandTotal,
    paymentStatus,
    invoiceJson: invoice as unknown as Record<string, unknown>,
  };
}

export function responseToInvoice(response: InvoiceResponse): Invoice {
  const raw = response.invoiceJson as Partial<Invoice>;
  return {
    ...raw,
    invoiceNumber: response.invoiceNumber,
    invoiceDate: new Date(response.invoiceDate),
    subtotal: response.subtotal,
    totalVat: response.vat,
    grandTotal: response.grandTotal,
    receiver: {
      ...(raw.receiver ?? {}),
      name: raw.receiver?.name || response.customerName,
      contactNumber: raw.receiver?.contactNumber || response.customerPhone || "",
      vatNumber: raw.receiver?.vatNumber || response.customerVatNumber || "",
    },
  } as Invoice;
}