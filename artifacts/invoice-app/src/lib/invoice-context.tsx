import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Invoice, defaultInvoice, invoiceSchema } from "./types";

const INVOICE_DRAFT_KEY = "qafila-invoice-draft";
const INVOICE_COUNTER_KEY = "qafila-invoice-counter";
const INVOICE_COMPLETED_KEY = "qafila-invoice-completed";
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
          String(Math.max(getCurrentInvoiceNumber(), restoredNumber)),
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
  selectedInvoiceId: string | null;
  loadInvoice: (invoice: Invoice, id?: string | null) => void;
  clearSelectedInvoice: () => void;
  startNewDraft: () => void;
  invoiceCompleted: boolean;
  markInvoiceCompleted: () => void;
  startNextInvoice: () => void;
}

const InvoiceContext = createContext<InvoiceContextType | undefined>(undefined);

export function InvoiceProvider({ children }: { children: ReactNode }) {
  const [invoice, setInvoice] = useState<Invoice>(loadInvoiceDraft);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [invoiceCompleted, setInvoiceCompleted] = useState(
    () => window.localStorage.getItem(INVOICE_COMPLETED_KEY) === "true",
  );

  const markInvoiceCompleted = () => {
    setInvoiceCompleted(true);
    window.localStorage.setItem(INVOICE_COMPLETED_KEY, "true");
  };

  const startNextInvoice = () => {
    // Claim the completed invoice synchronously so repeated navigation,
    // refreshes, or effects cannot advance the counter more than once.
    const shouldAdvance =
      window.localStorage.getItem(INVOICE_COMPLETED_KEY) === "true";
    window.localStorage.removeItem(INVOICE_COMPLETED_KEY);
    const nextNumber = shouldAdvance
      ? getNextInvoiceNumber()
      : getCurrentInvoiceNumber();
    setInvoice(createFreshInvoice(nextNumber));
    setInvoiceCompleted(false);
    setSelectedInvoiceId(null);
  };

  const startNewDraft = () => {
    const shouldAdvance =
      window.localStorage.getItem(INVOICE_COMPLETED_KEY) === "true";
    window.localStorage.removeItem(INVOICE_COMPLETED_KEY);
    const number = shouldAdvance
      ? getNextInvoiceNumber()
      : getCurrentInvoiceNumber();
    setInvoice(createFreshInvoice(number));
    setSelectedInvoiceId(null);
    setInvoiceCompleted(false);
  };

  const loadInvoice = (nextInvoice: Invoice, id?: string | null) => {
    setInvoice(nextInvoice);
    setSelectedInvoiceId(id ?? null);
    setInvoiceCompleted(false);
    window.localStorage.removeItem(INVOICE_COMPLETED_KEY);
  };

  const clearSelectedInvoice = () => setSelectedInvoiceId(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(INVOICE_DRAFT_KEY, JSON.stringify(invoice));
      const manualNumber = Number(invoice.invoiceNumber);
      if (
        Number.isInteger(manualNumber) &&
        manualNumber >= FIRST_INVOICE_NUMBER
      ) {
        window.localStorage.setItem(
          INVOICE_COUNTER_KEY,
          String(Math.max(getCurrentInvoiceNumber(), manualNumber)),
        );
      }
    } catch {
      // Keep the in-memory invoice usable if browser storage is unavailable/full.
    }
  }, [invoice]);

  return (
    <InvoiceContext.Provider
      value={{
        invoice,
        setInvoice,
        selectedInvoiceId,
        loadInvoice,
        clearSelectedInvoice,
        startNewDraft,
        invoiceCompleted,
        markInvoiceCompleted,
        startNextInvoice,
      }}
    >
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
