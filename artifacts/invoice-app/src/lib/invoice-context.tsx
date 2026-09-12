import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Invoice, defaultInvoice, invoiceSchema } from "./types";

const INVOICE_DRAFT_KEY = "qafila-invoice-draft";
const INVOICE_COUNTER_KEY = "qafila-invoice-counter";
const FIRST_INVOICE_NUMBER = 5770;

function getCurrentInvoiceNumber(): number {
  const saved = Number(window.localStorage.getItem(INVOICE_COUNTER_KEY));
  if (Number.isInteger(saved) && saved >= FIRST_INVOICE_NUMBER) return saved;
  window.localStorage.setItem(
    INVOICE_COUNTER_KEY,
    String(FIRST_INVOICE_NUMBER),
  );
  return FIRST_INVOICE_NUMBER;
}

function getNextInvoiceNumber(): number {
  const savedCounter = window.localStorage.getItem(INVOICE_COUNTER_KEY);
  if (savedCounter === null) return getCurrentInvoiceNumber();

  const next = Math.max(Number(savedCounter) || 0, FIRST_INVOICE_NUMBER) + 1;
  window.localStorage.setItem(INVOICE_COUNTER_KEY, String(next));
  return next;
}

function createFreshInvoice(invoiceNumber: number): Invoice {
  return {
    ...defaultInvoice,
    invoiceNumber: String(invoiceNumber),
    invoiceDate: new Date(),
  };
}

function loadInvoiceDraft(): Invoice {
  try {
    const navigationEntry = performance.getEntriesByType(
      "navigation",
    )[0] as PerformanceNavigationTiming | undefined;

    if (navigationEntry?.type === "reload") {
      window.localStorage.removeItem(INVOICE_DRAFT_KEY);
      return createFreshInvoice(getNextInvoiceNumber());
    }

    const savedDraft = window.localStorage.getItem(INVOICE_DRAFT_KEY);
    if (!savedDraft) {
      return createFreshInvoice(getCurrentInvoiceNumber());
    }

    const parsed = JSON.parse(savedDraft) as Partial<Invoice> & {
      invoiceDate?: string | Date;
    };
    if (
      parsed.companyNameEn === "QAFILA AL QASWA TRANSPORTATION CO" ||
      parsed.companyNameEn === "QAFILA AL QASWA"
    ) {
      parsed.companyNameEn = defaultInvoice.companyNameEn;
    }
    if (parsed.companyNameAr === "شركة قافلة القصواء للنقليات") {
      parsed.companyNameAr = defaultInvoice.companyNameAr;
    }
    if (!/^\d+$/.test(parsed.invoiceNumber || "")) {
      parsed.invoiceNumber = String(getCurrentInvoiceNumber());
    } else {
      const restoredNumber = Number(parsed.invoiceNumber);
      if (restoredNumber >= FIRST_INVOICE_NUMBER) {
        window.localStorage.setItem(
          INVOICE_COUNTER_KEY,
          String(restoredNumber),
        );
      }
    }
    const restored = invoiceSchema.safeParse({
      ...defaultInvoice,
      ...parsed,
      sender: { ...defaultInvoice.sender, ...parsed.sender },
      receiver: { ...defaultInvoice.receiver, ...parsed.receiver },
      invoiceDate: parsed.invoiceDate
        ? new Date(parsed.invoiceDate)
        : defaultInvoice.invoiceDate,
    });

    return restored.success
      ? restored.data
      : createFreshInvoice(getCurrentInvoiceNumber());
  } catch {
    return defaultInvoice;
  }
}

interface InvoiceContextType {
  invoice: Invoice;
  setInvoice: React.Dispatch<React.SetStateAction<Invoice>>;
}

const InvoiceContext = createContext<InvoiceContextType | undefined>(undefined);

export function InvoiceProvider({ children }: { children: ReactNode }) {
  const [invoice, setInvoice] = useState<Invoice>(loadInvoiceDraft);

  useEffect(() => {
    try {
      window.localStorage.setItem(INVOICE_DRAFT_KEY, JSON.stringify(invoice));
    } catch {
      // Keep the in-memory invoice usable if browser storage is unavailable/full.
    }
  }, [invoice]);

  return (
    <InvoiceContext.Provider value={{ invoice, setInvoice }}>
      {children}
    </InvoiceContext.Provider>
  );
}

export function useInvoice() {
  const context = useContext(InvoiceContext);
  if (context === undefined) {
    throw new Error("useInvoice must be used within an InvoiceProvider");
  }
  return context;
}
