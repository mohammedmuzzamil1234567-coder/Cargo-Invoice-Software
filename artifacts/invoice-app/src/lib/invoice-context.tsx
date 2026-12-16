import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Invoice, defaultInvoice, invoiceSchema } from "./types";

const INVOICE_DRAFT_KEY = "qafila-invoice-draft";
const INVOICE_COUNTER_KEY = "qafila-invoice-counter";
const INVOICE_COMPLETED_KEY = "qafila-invoice-completed";
const INVOICE_SAVED_ID_KEY = "qafila-invoice-saved-id";
export const INVOICE_PENDING_SAVE_KEY = "qafila-invoice-pending-save";
const FIRST_INVOICE_NUMBER = 5770;
const PAYMENT_METHODS = new Set<Invoice["paymentMethod"]>([
  "Bank Transfer",
  "COD",
  "CASH",
]);

export function saveInvoiceDraftNow(draft: Invoice): void {
  try {
    window.localStorage.setItem(INVOICE_DRAFT_KEY, JSON.stringify(draft));
    const manualNumber = Number(draft.invoiceNumber);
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
}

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
    const parsedDate = parsed.invoiceDate
      ? new Date(parsed.invoiceDate)
      : defaultInvoice.invoiceDate;
    const validDate =
      parsedDate instanceof Date && !Number.isNaN(parsedDate.getTime())
        ? parsedDate
        : new Date();

    const parsedItems = Array.isArray(parsed.items)
      ? parsed.items.map((item, idx) => ({
          id:
            typeof item?.id === "string" && item.id
              ? item.id
              : String(idx + 1),
          descriptionEn:
            typeof item?.descriptionEn === "string" ? item.descriptionEn : "",
          descriptionAr:
            typeof item?.descriptionAr === "string" ? item.descriptionAr : "",
          qty: Number.isFinite(Number(item?.qty)) ? Number(item.qty) : 1,
          unitPrice: Number.isFinite(Number(item?.unitPrice))
            ? Number(item.unitPrice)
            : 0,
          taxableAmount: Number.isFinite(Number(item?.taxableAmount))
            ? Number(item.taxableAmount)
            : 0,
          vatAmount: Number.isFinite(Number(item?.vatAmount))
            ? Number(item.vatAmount)
            : 0,
          lineTotal: Number.isFinite(Number(item?.lineTotal))
            ? Number(item.lineTotal)
            : 0,
        }))
      : defaultInvoice.items;

    const merged: Invoice = {
      ...defaultInvoice,
      ...parsed,
      paymentMethod:
        parsed.paymentMethod && PAYMENT_METHODS.has(parsed.paymentMethod)
          ? parsed.paymentMethod
          : defaultInvoice.paymentMethod,
      invoiceNumber:
        typeof parsed.invoiceNumber === "string" && parsed.invoiceNumber.trim()
          ? parsed.invoiceNumber
          : String(getCurrentInvoiceNumber()),
      invoiceDate: validDate,
      sender: { ...defaultInvoice.sender, ...(parsed.sender ?? {}) },
      receiver: { ...defaultInvoice.receiver, ...(parsed.receiver ?? {}) },
      items: parsedItems,
      subtotal: Number.isFinite(Number(parsed.subtotal))
        ? Number(parsed.subtotal)
        : defaultInvoice.subtotal,
      totalVat: Number.isFinite(Number(parsed.totalVat))
        ? Number(parsed.totalVat)
        : defaultInvoice.totalVat,
      grandTotal: Number.isFinite(Number(parsed.grandTotal))
        ? Number(parsed.grandTotal)
        : defaultInvoice.grandTotal,
    };

    const restored = invoiceSchema.safeParse(merged);
    return restored.success ? restored.data : merged;
  } catch {
    return defaultInvoice;
  }
}

interface InvoiceContextType {
  invoice: Invoice;
  setInvoice: React.Dispatch<React.SetStateAction<Invoice>>;
  selectedInvoiceId: string | null;
  savedDraftId: string | null;
  setSavedDraftId: (id: string | null) => void;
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
  const [savedDraftId, setSavedDraftIdState] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(INVOICE_SAVED_ID_KEY);
    } catch {
      return null;
    }
  });
  const [invoiceCompleted, setInvoiceCompleted] = useState(
    () => window.localStorage.getItem(INVOICE_COMPLETED_KEY) === "true",
  );

  const setSavedDraftId = (id: string | null) => {
    setSavedDraftIdState(id);
    try {
      if (id) {
        window.localStorage.setItem(INVOICE_SAVED_ID_KEY, id);
      } else {
        window.localStorage.removeItem(INVOICE_SAVED_ID_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  };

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
    setSavedDraftId(null);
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
    setSavedDraftId(null);
    setInvoiceCompleted(false);
  };

  const loadInvoice = (nextInvoice: Invoice, id?: string | null) => {
    setInvoice(nextInvoice);
    setSelectedInvoiceId(id ?? null);
    setSavedDraftId(null);
    setInvoiceCompleted(false);
    window.localStorage.removeItem(INVOICE_COMPLETED_KEY);
  };

  const clearSelectedInvoice = () => setSelectedInvoiceId(null);

  useEffect(() => {
    saveInvoiceDraftNow(invoice);
  }, [invoice]);

  return (
    <InvoiceContext.Provider
      value={{
        invoice,
        setInvoice,
        selectedInvoiceId,
        savedDraftId,
        setSavedDraftId,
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
