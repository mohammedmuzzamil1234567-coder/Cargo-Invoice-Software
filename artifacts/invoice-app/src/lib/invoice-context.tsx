import React, { createContext, useContext, useEffect, useState, useRef, ReactNode } from "react";
import { Invoice, defaultInvoice, invoiceSchema } from "./types";
import { getInvoice, useGetCompanySettings, useReserveInvoiceNumber, type FinalizedInvoiceDetail } from "@workspace/api-client-react";

const INVOICE_DRAFT_KEY = "qafila-invoice-draft";

function loadInvoiceDraft(): Invoice {
  try {
    const savedDraft = window.localStorage.getItem(INVOICE_DRAFT_KEY);
    if (!savedDraft) return defaultInvoice;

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
    if (parsed.status === "finalized" && parsed.serverInvoiceId) {
      return { ...defaultInvoice, status: "finalized", serverInvoiceId: parsed.serverInvoiceId, invoiceNumber: parsed.invoiceNumber || "" };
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

    return restored.success ? restored.data : defaultInvoice;
  } catch {
    return defaultInvoice;
  }
}

function fromFinalized(detail: FinalizedInvoiceDetail, current: Invoice): Invoice {
  const seller = detail.sellerSnapshot;
  const customer = detail.customerSnapshot;
  const address = (value: { buildingNumber?: string; street?: string; district?: string; city?: string; postalCode?: string; country?: string }) => [value.buildingNumber, value.street, value.district, value.city, value.postalCode, value.country].filter(Boolean).join(", ");
  return { ...current, serverInvoiceId: detail.id, status: "finalized", issueDate: detail.issueDate, invoiceNumber: detail.invoiceNumber, customerId: detail.customerId, companyNameEn: seller.legalName, companyNameAr: seller.legalNameAr, crNumber: seller.crNumber, vatNumber: seller.vatNumber, isVatRegistered: seller.vatRegistered, companyAddressEn: address(seller), companyAddressAr: address(seller), companyLogo: seller.logoObjectPath ? `/api/storage/objects/${seller.logoObjectPath.replace(/^\/objects\//, "")}` : undefined, currency: detail.currency, paymentMethod: detail.paymentMethod, paymentTerms: detail.paymentTerms, invoiceLanguage: detail.invoiceLanguage, receiver: { name: customer.contactName || customer.legalName, companyName: customer.legalName, address: address(customer), contactNumber: customer.contactPhone || "", country: customer.country, isVatRegistered: Boolean(customer.vatNumber), vatNumber: customer.vatNumber || "" }, items: detail.lines.map(line => ({ id: String(line.productId), productId: line.productId, descriptionEn: line.productSnapshot.englishDescription, descriptionAr: line.productSnapshot.arabicDescription, qty: line.quantity, unitPrice: line.unitPriceMinor / 100, taxableAmount: line.netMinor / 100, vatAmount: line.taxMinor / 100, lineTotal: line.totalMinor / 100 })), subtotal: detail.subtotalMinor / 100, totalVat: detail.taxMinor / 100, grandTotal: detail.totalMinor / 100 };
}

interface InvoiceContextType {
  invoice: Invoice;
  setInvoice: React.Dispatch<React.SetStateAction<Invoice>>;
  settingsLoading: boolean;
  settingsError: boolean;
  settingsReady: boolean;
  reserveError: string | null;
  retryReservation: () => void;
  startNewInvoice: () => void;
}

const InvoiceContext = createContext<InvoiceContextType | undefined>(undefined);

export function InvoiceProvider({ children }: { children: ReactNode }) {
  const [invoice, setInvoice] = useState<Invoice>(loadInvoiceDraft);
  const { data: company, isLoading, isError } = useGetCompanySettings();
  const reserve = useReserveInvoiceNumber();
  const reservationAttempted = useRef(false);
  const reserveMutate = useRef(reserve.mutate);
  reserveMutate.current = reserve.mutate;
  const [reserveError, setReserveError] = useState<string | null>(null);
  const [retryVersion, setRetryVersion] = useState(0);
  const [finalizedLoading, setFinalizedLoading] = useState(invoice.status === "finalized" && Boolean(invoice.serverInvoiceId));
  const [finalizedError, setFinalizedError] = useState<string | null>(null);
  const retryReservation = () => { reservationAttempted.current = false; setReserveError(null); setRetryVersion(value => value + 1); };
  const startNewInvoice = () => {
    reservationAttempted.current = false;
    setReserveError(null);
    setInvoice(current => ({ ...defaultInvoice,
      companyNameEn: current.companyNameEn, companyNameAr: current.companyNameAr,
      companyAddressEn: current.companyAddressEn, companyAddressAr: current.companyAddressAr,
      companyPhone: current.companyPhone, companyEmail: current.companyEmail, companyWebsite: current.companyWebsite,
      crNumber: current.crNumber, vatNumber: current.vatNumber, isVatRegistered: current.isVatRegistered,
      companyLogo: current.companyLogo, currency: current.currency, vatRate: current.vatRate,
      paymentMethod: current.paymentMethod, paymentTerms: current.paymentTerms, invoiceLanguage: current.invoiceLanguage,
    }));
    setRetryVersion(value => value + 1);
  };
  const retryFinalizedHydration = () => setRetryVersion(value => value + 1);

  useEffect(() => {
    if (!company || invoice.status !== "finalized" || !invoice.serverInvoiceId) return;
    let active = true;
    setFinalizedLoading(true); setFinalizedError(null);
    getInvoice(invoice.serverInvoiceId).then(detail => { if (active) setInvoice(current => fromFinalized(detail, current)); }).catch(() => { if (active) setFinalizedError("The finalized invoice could not be verified. Retry or return to the invoice register."); }).finally(() => { if (active) setFinalizedLoading(false); });
    return () => { active = false; };
  }, [company, invoice.status, invoice.serverInvoiceId, retryVersion]);

  useEffect(() => {
    const s = company?.settings;
    if (!s) return;
    const address = [s.buildingNumber, s.street, s.district, s.city, s.postalCode, s.country, s.additionalAddress].filter(Boolean).join(", ");
    setInvoice((current) => current.status === "finalized" ? current : ({
      ...current,
      companyNameEn: s.legalName,
      companyNameAr: s.legalNameAr,
      crNumber: s.crNumber,
      vatNumber: s.vatNumber,
      isVatRegistered: s.vatRegistered,
      companyAddressEn: address,
      companyAddressAr: address,
      companyLogo: s.logoObjectPath ? `/api/storage/objects/${s.logoObjectPath.replace(/^\/objects\//, "")}` : undefined,
      invoiceNumber: current.invoiceNumber,
      currency: s.defaultCurrency,
      vatRate: s.defaultVatRate,
      paymentMethod: s.defaultPaymentMethod,
      paymentTerms: s.paymentTerms,
      invoiceLanguage: s.invoiceLanguage,
    }));
    if (!invoice.invoiceNumber && !reservationAttempted.current) {
      reservationAttempted.current = true;
      reserveMutate.current(undefined, { onSuccess: (result) => setInvoice(current => ({ ...current, invoiceNumber: result.invoiceNumber })), onError: () => { reservationAttempted.current = false; setReserveError("Invoice number reservation failed."); } });
    }
  }, [company, invoice.invoiceNumber, retryVersion]);

  useEffect(() => {
    try {
      const persisted = invoice.status === "finalized" && invoice.serverInvoiceId
        ? { status: "finalized", serverInvoiceId: invoice.serverInvoiceId, invoiceNumber: invoice.invoiceNumber }
        : invoice;
      window.localStorage.setItem(INVOICE_DRAFT_KEY, JSON.stringify(persisted));
    } catch {
      // Keep the in-memory invoice usable if browser storage is unavailable/full.
    }
  }, [invoice]);

  return (
    <InvoiceContext.Provider value={{ invoice, setInvoice, startNewInvoice, settingsLoading: isLoading || finalizedLoading, settingsError: isError || Boolean(finalizedError), settingsReady: Boolean(company?.settings && !isLoading && !isError && invoice.invoiceNumber && !finalizedLoading && !finalizedError), reserveError: finalizedError || reserveError, retryReservation: finalizedError ? retryFinalizedHydration : retryReservation }}>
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
