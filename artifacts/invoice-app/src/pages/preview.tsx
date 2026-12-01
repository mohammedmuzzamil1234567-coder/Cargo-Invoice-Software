import React, { useEffect, useRef, useState } from "react";
import { useInvoice } from "@/lib/invoice-context";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Printer, Building2, MapPin, CreditCard, ClipboardList, Phone, AlertCircle, Download, MessageCircle, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { QRCodeSVG } from "qrcode.react";
import { encodeZatcaQR, validateZatcaData } from "@/lib/zatca";
import { createInvoicePdf, downloadInvoicePdf } from "@/lib/invoice-pdf";
import { useCreateInvoice, useReplaceInvoice, getListInvoicesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@clerk/react";
import { invoiceToRequest } from "@/lib/invoice-api";
import {
  canShareInvoicePdf,
  getWhatsAppStatus,
  normalizeWhatsAppNumber,
  openWhatsAppFallback,
  sendInvoiceOnWhatsApp,
  shareInvoicePdf,
} from "@/lib/whatsapp";

// ── Amount in Words ──────────────────────────────────────────────────────────
const ONES = ["","One","Two","Three","Four","Five","Six","Seven","Eight","Nine",
  "Ten","Eleven","Twelve","Thirteen","Fourteen","Fifteen","Sixteen","Seventeen","Eighteen","Nineteen"];
const TENS = ["","","Twenty","Thirty","Forty","Fifty","Sixty","Seventy","Eighty","Ninety"];

function convertChunk(n: number): string {
  if (n === 0) return "";
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "");
  return ONES[Math.floor(n / 100)] + " Hundred" + (n % 100 ? " " + convertChunk(n % 100) : "");
}

function amountInWords(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  const intPart = Math.floor(rounded);
  const decPart = Math.round((rounded - intPart) * 100);
  if (intPart === 0 && decPart === 0) return "Zero Saudi Riyals Only";
  let result = "";
  if (intPart >= 1_000_000) {
    result += convertChunk(Math.floor(intPart / 1_000_000)) + " Million ";
  }
  if (intPart >= 1_000) {
    result += convertChunk(Math.floor((intPart % 1_000_000) / 1_000)) + " Thousand ";
  }
  result += convertChunk(intPart % 1_000);
  result = result.trim() + " Saudi Riyals";
  if (decPart > 0) result += " and " + convertChunk(decPart) + " Halalas";
  return result + " Only";
}
// ────────────────────────────────────────────────────────────────────────────

// Green color constants
const G800 = "#166534"; // green-800
const G700 = "#15803d"; // green-700
const G900 = "#14532d"; // green-900

type PendingInvoiceShare = {
  blob: Blob;
  filename: string;
  message: string;
};

type WhatsAppTarget = {
  number: string;
  message: string;
};

export default function PreviewPage() {
  const {
    invoice,
    invoiceCompleted,
    markInvoiceCompleted,
    startNextInvoice,
    selectedInvoiceId,
  } = useInvoice();
  const [, setLocation] = useLocation();
  const invoiceSheetRef = useRef<HTMLDivElement>(null);
  const [whatsAppConfigured, setWhatsAppConfigured] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const [deliveryStatus, setDeliveryStatus] = useState("");
  const [pendingShare, setPendingShare] = useState<PendingInvoiceShare | null>(null);
  const [whatsAppTarget, setWhatsAppTarget] = useState<WhatsAppTarget | null>(null);
  const createMutation = useCreateInvoice();
  const replaceMutation = useReplaceInvoice();
  const queryClient = useQueryClient();
  const { isSignedIn } = useAuth();

  const handlePrint = () => window.print();

  useEffect(() => {
    getWhatsAppStatus()
      .then(({ configured }) => setWhatsAppConfigured(configured))
      .catch(() => setWhatsAppConfigured(false));
  }, []);

  const persistInvoice = async () => {
    const request = invoiceToRequest(invoice, "UNPAID");
    if (selectedInvoiceId) {
      await replaceMutation.mutateAsync({ id: selectedInvoiceId, data: request });
    } else {
      await createMutation.mutateAsync({ data: request });
    }
    await queryClient.invalidateQueries({ queryKey: getListInvoicesQueryKey() });
  };

  const buildAndDownloadPdf = async () => {
    if (!invoiceSheetRef.current) {
      throw new Error("Invoice is not ready yet.");
    }
    setDeliveryStatus("Generating PDF...");
    const pdf = await createInvoicePdf(invoiceSheetRef.current, invoice.invoiceNumber);
    if (isSignedIn) {
      setDeliveryStatus("Saving invoice record...");
      await persistInvoice();
    }
    downloadInvoicePdf(pdf.blob, pdf.filename);
    if (!selectedInvoiceId) markInvoiceCompleted();
    setDeliveryStatus("Invoice PDF downloaded successfully.");
    return pdf;
  };

  const handleGeneratePdf = async () => {
    setIsWorking(true);
    try {
      await buildAndDownloadPdf();
    } catch (error) {
      setDeliveryStatus(error instanceof Error ? `Invoice was not completed: ${error.message}` : "Invoice was not completed.");
    } finally {
      setIsWorking(false);
    }
  };

  const handleWhatsApp = async () => {
    setIsWorking(true);
    setPendingShare(null);
    setWhatsAppTarget(null);
    try {
      const pdf = await buildAndDownloadPdf();
      const message =
        invoice.whatsappMessage?.trim() ||
        "Dear Customer, please find your invoice attached. Thank you.";
      const number = normalizeWhatsAppNumber(invoice.receiver.contactNumber || "");

      if (whatsAppConfigured) {
        if (!number) {
          setDeliveryStatus(
            "PDF downloaded. Enter a valid Receiver Contact Number to send it through WhatsApp.",
          );
          return;
        }
        setDeliveryStatus("Sending to WhatsApp...");
        try {
          await sendInvoiceOnWhatsApp({
            number,
            message,
            blob: pdf.blob,
            filename: pdf.filename,
          });
          setDeliveryStatus("Invoice sent successfully.");
        } catch (error) {
          setWhatsAppTarget({ number, message });
          setDeliveryStatus(
            error instanceof Error
              ? `PDF downloaded, but WhatsApp could not send it: ${error.message}`
              : "PDF downloaded, but WhatsApp could not send it. You can open WhatsApp and attach the file.",
          );
        }
      } else if (canShareInvoicePdf(pdf.blob, pdf.filename)) {
        const share = { blob: pdf.blob, filename: pdf.filename, message };
        setPendingShare(share);
        if (number) setWhatsAppTarget({ number, message });
        setDeliveryStatus("Opening your phone's share menu with the PDF attached...");
        try {
          await shareInvoicePdf(share);
          setPendingShare(null);
          setWhatsAppTarget(null);
          setDeliveryStatus(
            "PDF downloaded and shared. Choose WhatsApp, select the contact, and send it.",
          );
        } catch (error) {
          setDeliveryStatus(
            error instanceof DOMException && error.name === "AbortError"
              ? "PDF downloaded. Sharing was cancelled; you can tap Share PDF to try again or attach it in WhatsApp."
              : "PDF downloaded. Your browser blocked the share menu; tap Share PDF to retry or open WhatsApp.",
          );
        }
      } else {
        if (!number) {
          setDeliveryStatus(
            "PDF downloaded. Enter a valid Receiver Contact Number to open its WhatsApp chat.",
          );
          return;
        }
        setWhatsAppTarget({ number, message });
        setDeliveryStatus(
          "PDF downloaded. Open WhatsApp below and attach the invoice file.",
        );
      }
    } catch (error) {
      setDeliveryStatus(
        error instanceof Error
          ? `Invoice was not completed: ${error.message}`
          : "Invoice was not completed. Please try again.",
      );
    } finally {
      setIsWorking(false);
    }
  };

  const handleRetryShare = async () => {
    if (!pendingShare) return;
    setIsWorking(true);
    try {
      await shareInvoicePdf(pendingShare);
      setPendingShare(null);
      setWhatsAppTarget(null);
      setDeliveryStatus(
        "PDF shared. Choose WhatsApp, select the contact, and send it.",
      );
    } catch (error) {
      setDeliveryStatus(
        error instanceof DOMException && error.name === "AbortError"
          ? "PDF downloaded. Sharing was cancelled; you can attach it in WhatsApp."
          : "PDF downloaded. Sharing is still blocked; open WhatsApp and attach the file.",
      );
    } finally {
      setIsWorking(false);
    }
  };

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("download") === "1") {
      const timer = window.setTimeout(() => { void handleGeneratePdf(); }, 250);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, []);

  // ZATCA QR
  const zatcaData = {
    sellerName: invoice.companyNameEn,
    vatNumber: invoice.vatNumber,
    invoiceDateTime: invoice.invoiceDate
      ? `${format(invoice.invoiceDate, "yyyy-MM-dd")}T00:00:00Z`
      : "",
    totalAmount: invoice.grandTotal.toFixed(2),
    vatAmount: invoice.totalVat.toFixed(2),
  };
  const zatcaValidation = validateZatcaData(zatcaData);
  const zatcaQrValue = zatcaValidation.valid ? encodeZatcaQR(zatcaData) : "";

  // Filler rows in items table (minimum 3 visible rows)
  const fillerRows = Math.max(0, 3 - invoice.items.length);

  return (
    <div className="min-h-screen bg-gray-100 py-8 print:bg-white print:py-0">

      {/* Action Bar */}
      <div className="fixed top-5 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur-md px-4 py-3 rounded-2xl shadow-xl border border-gray-200 flex flex-wrap gap-2 z-50 print:hidden items-center justify-center w-[94%] max-w-3xl">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            if (invoiceCompleted) startNextInvoice();
            setLocation("/create");
          }}
          className="text-gray-600 hover:text-green-800 hover:bg-green-50 rounded-xl"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Button>
        <Button variant="outline" onClick={handlePrint} size="sm" className="rounded-xl">
          <Printer className="w-4 h-4 mr-2" /> Print
        </Button>
        <Button disabled={isWorking} onClick={handleGeneratePdf} size="sm" className="rounded-xl shadow-md text-white" style={{ backgroundColor: G800 }}>
          {isWorking ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
          Generate & Download PDF
        </Button>
        <Button disabled={isWorking} onClick={handleWhatsApp} size="sm" className="rounded-xl bg-[#25D366] hover:bg-[#1faa52] text-white">
          <MessageCircle className="w-4 h-4 mr-2" />
          {whatsAppConfigured ? "Generate PDF & Send to WhatsApp" : "Generate PDF & Share to WhatsApp"}
        </Button>
        {deliveryStatus && (
          <p className="w-full text-center text-xs font-medium text-gray-600" role="status">
            {deliveryStatus}
          </p>
        )}
        {(pendingShare || whatsAppTarget) && (
          <div className="flex w-full flex-wrap justify-center gap-2">
            {pendingShare && (
              <Button
                disabled={isWorking}
                onClick={handleRetryShare}
                size="sm"
                variant="outline"
                className="rounded-xl"
              >
                <MessageCircle className="mr-2 h-4 w-4" />
                Tap to Share PDF
              </Button>
            )}
            {whatsAppTarget && (
              <Button
                onClick={() =>
                  openWhatsAppFallback(
                    whatsAppTarget.number,
                    whatsAppTarget.message,
                  )
                }
                size="sm"
                variant="outline"
                className="rounded-xl"
              >
                <MessageCircle className="mr-2 h-4 w-4" />
                Open WhatsApp
              </Button>
            )}
          </div>
        )}
      </div>

      {/* A4 Sheet */}
      <div
        ref={invoiceSheetRef}
        data-pdf-invoice="true"
        className="invoice-sheet max-w-[210mm] mx-auto bg-white shadow-2xl print:shadow-none print:max-w-none print:w-full print:m-0 text-black"
        style={{ minHeight: "297mm", fontFamily: "'Inter', sans-serif" }}
      >
        <div className="invoice-content px-[10mm] pt-[8mm] pb-[4mm] flex flex-col gap-0" style={{ minHeight: "297mm" }}>

          {/* ── HEADER ─────────────────────────────────────────────────── */}
          <header className="flex items-start gap-3 mb-3">

            {/* Logo */}
            <div className="flex flex-col items-center justify-start" style={{ width: "22%" }}>
              {invoice.companyLogo ? (
                <img src={invoice.companyLogo} alt="Logo" className="max-h-[90px] max-w-[130px] object-contain" />
              ) : (
                <div className="w-[110px] h-[90px] flex flex-col items-center justify-center border-2 rounded-xl p-2" style={{ borderColor: G800 }}>
                  <svg viewBox="0 0 100 100" fill="none" className="w-12 h-12" xmlns="http://www.w3.org/2000/svg">
                    <path d="M50 5L90 28V72L50 95L10 72V28L50 5Z" stroke={G800} strokeWidth="5" />
                    <path d="M50 28C38.95 28 30 36.95 30 48C30 56.5 35.07 63.8 42.3 67.1L42.3 72L57.7 72L57.7 67.1C64.93 63.8 70 56.5 70 48C70 36.95 61.05 28 50 28Z" fill={G800} opacity="0.15" />
                    <circle cx="50" cy="48" r="14" stroke={G800} strokeWidth="4" />
                    <path d="M60 58L72 70" stroke={G800} strokeWidth="6" strokeLinecap="round" />
                  </svg>
                  <p className="text-[6px] font-black text-center mt-1 leading-tight uppercase tracking-wider" style={{ color: G800 }}>
                    QAFILAT AL-QASWA<br/>COMPANY
                  </p>
                </div>
              )}
            </div>

            {/* Company Name Center */}
            <div className="flex flex-col items-center justify-center text-center pt-1" style={{ width: "45%" }}>
              <h1 className="font-black leading-tight uppercase" style={{ fontSize: "20px", color: G800 }}>
                {invoice.companyNameEn}
              </h1>
              <h3 className="font-bold font-arabic mt-1" style={{ fontSize: "16px", color: G800 }} dir="rtl">
                {invoice.companyNameAr}
              </h3>
            </div>

            {/* Invoice Box + Meta */}
            <div style={{ width: "30%" }}>
              <div className="text-white text-center py-2 px-3 mb-2" style={{ backgroundColor: G900, borderRadius: "6px 6px 0 0" }}>
                <p className="font-black tracking-[0.12em]" style={{ fontSize: "20px" }}>INVOICE</p>
                <p className="font-bold font-arabic" style={{ fontSize: "13px" }}>فاتورة</p>
              </div>
              <table className="w-full" style={{ fontSize: "10.5px", borderCollapse: "collapse" }}>
                <tbody>
                  <tr className="border-b border-gray-200">
                    <td className="py-1 pr-2 text-gray-500 font-medium">Invoice No.</td>
                    <td className="py-1 text-right font-bold font-mono" style={{ color: G800 }}>{invoice.invoiceNumber}</td>
                  </tr>
                  <tr className="border-b border-gray-200">
                    <td className="py-1 pr-2 text-gray-500 font-medium">Invoice Date</td>
                    <td className="py-1 text-right font-bold font-mono">{format(invoice.invoiceDate, "dd/MM/yyyy")}</td>
                  </tr>
                  <tr className="border-b border-gray-200">
                    <td className="py-1 pr-2 text-gray-500 font-medium">Payment Method</td>
                    <td className="py-1 text-right font-bold" style={{ color: G800 }}>{invoice.paymentMethod}</td>
                  </tr>
                  <tr>
                    <td className="py-1 pr-2 text-gray-500 font-medium" colSpan={2}>
                      Special Delivery Notes<br/>
                      <span className="font-bold text-black">{invoice.specialDelivery || "–"}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </header>

          {/* ── COMPANY INFO + QR ──────────────────────────────────────── */}
          <div className="flex gap-3 mb-3">

            {/* Company Info Table */}
            <div className="border border-gray-200 overflow-hidden" style={{ width: "58%", borderRadius: "6px" }}>
              <div className="flex items-center gap-2 px-3 py-1.5 text-white" style={{ backgroundColor: G700 }}>
                <Building2 className="w-3.5 h-3.5" />
                <span className="font-bold" style={{ fontSize: "11px" }}>Company Information</span>
              </div>
              <table className="w-full" style={{ fontSize: "10.5px" }}>
                <tbody>
                  <tr className="border-b border-gray-100">
                    <td className="px-3 py-2 text-gray-500 font-medium w-[35%]">
                      <span className="flex items-center gap-1.5"><Building2 className="w-3 h-3" /> CR Number</span>
                    </td>
                    <td className="px-3 py-2 font-bold font-mono">{invoice.crNumber}</td>
                  </tr>
                  <tr className="border-b border-gray-100">
                    <td className="px-3 py-2 text-gray-500 font-medium align-top">
                      <span className="flex items-center gap-1.5"><MapPin className="w-3 h-3" /> Address</span>
                    </td>
                    <td className="px-3 py-2 leading-relaxed whitespace-pre-wrap">{invoice.companyAddressEn}</td>
                  </tr>
                  {invoice.isVatRegistered && (
                    <tr>
                      <td className="px-3 py-2 text-gray-500 font-medium">
                        <span className="flex items-center gap-1.5"><CreditCard className="w-3 h-3" /> VAT Number</span>
                      </td>
                      <td className="px-3 py-2 font-bold font-mono">{invoice.vatNumber}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* QR Code */}
            <div className="flex-1 flex flex-col items-center justify-center">
              {invoice.isVatRegistered ? (
                zatcaValidation.valid ? (
                  <>
                    <div className="border-2 border-gray-200 p-1.5 rounded-lg">
                      <QRCodeSVG
                        value={zatcaQrValue}
                        size={110}
                        level="M"
                        includeMargin={false}
                        fgColor="#111111"
                        bgColor="#ffffff"
                      />
                    </div>
                    <p className="text-center font-semibold mt-1.5" style={{ fontSize: "10px", color: G800 }}>
                      Scan for invoice details
                    </p>
                    <p className="text-center font-arabic" style={{ fontSize: "10px", color: G700 }} dir="rtl">
                      امسح لعرض تفاصيل الفاتورة
                    </p>
                  </>
                ) : (
                  <div className="border border-amber-300 rounded-lg p-3 bg-amber-50 flex flex-col items-center gap-1 text-center">
                    <AlertCircle className="w-5 h-5 text-amber-500" />
                    <p style={{ fontSize: "8px" }} className="text-amber-700">
                      QR requires: {zatcaValidation.missingFields.join(", ")}
                    </p>
                  </div>
                )
              ) : null}
            </div>
          </div>

          {/* ── SENDER / RECEIVER ──────────────────────────────────────── */}
          <div className="flex gap-3 mb-3">
            {[
              { party: invoice.sender, labelEn: "Sender Details", labelAr: "بيانات المرسل", vatLabel: "Sender VAT Registered", vatAr: "مسجل ضريبة قيمة مضافة" },
              { party: invoice.receiver, labelEn: "Receiver Details", labelAr: "بيانات المستلم", vatLabel: "Receiver VAT Registered", vatAr: "مسجل ضريبة قيمة مضافة" },
            ].map(({ party, labelEn, labelAr, vatLabel, vatAr }) => (
              <div key={labelEn} className="flex-1 border border-gray-200 overflow-hidden" style={{ borderRadius: "6px", fontSize: "10.5px" }}>
                <div className="flex justify-between items-center px-3 py-1.5 text-white font-bold" style={{ backgroundColor: G700 }}>
                  <span>{labelEn}</span>
                  <span className="font-arabic" dir="rtl">{labelAr}</span>
                </div>
                <div>
                  <div className="border-b border-gray-100 px-3 py-1.5">
                    <p className="font-bold text-gray-500 mb-0.5">Full Name</p>
                    <p className="text-gray-700">{party.name || <span className="text-gray-300">Contact person name</span>}</p>
                  </div>
                  <div className="border-b border-gray-100 px-3 py-1.5">
                    <p className="font-bold text-gray-500 mb-0.5">Company Name</p>
                    <p className="text-gray-700">{party.companyName || <span className="text-gray-300">Company or organization name</span>}</p>
                  </div>
                  <div className="border-b border-gray-100 grid grid-cols-2 divide-x divide-gray-100">
                    <div className="px-3 py-1.5">
                      <p className="font-bold text-gray-500 mb-0.5">Contact Number</p>
                      <p className="font-mono text-gray-700">{party.contactNumber || "–"}</p>
                    </div>
                    <div className="px-3 py-1.5">
                      <p className="font-bold text-gray-500 mb-0.5">Country</p>
                      <p className="text-gray-700">{party.country || "Saudi Arabia"}</p>
                    </div>
                  </div>
                  <div className="border-b border-gray-100 px-3 py-1.5" style={{ minHeight: "36px" }}>
                    <p className="font-bold text-gray-500 mb-0.5">Address</p>
                    <p className="text-gray-700 whitespace-pre-wrap">{party.address || ""}</p>
                  </div>
                  <div className="px-3 py-2 flex justify-between items-center">
                    <div>
                      <p className="font-bold text-gray-600">{vatLabel}</p>
                      <p className="font-arabic text-gray-400 text-[9px]" dir="rtl">{vatAr}</p>
                    </div>
                    <div className={`w-4 h-4 border-2 rounded-sm flex items-center justify-center flex-shrink-0 ${party.isVatRegistered ? "border-green-700 bg-green-700" : "border-gray-400"}`}>
                      {party.isVatRegistered && <span className="text-white text-[10px] font-bold">✓</span>}
                    </div>
                  </div>
                  {party.isVatRegistered && party.vatNumber && (
                    <div className="border-t border-gray-100 px-3 py-1.5 bg-gray-50">
                      <p className="font-bold text-gray-500 mb-0.5">VAT Number</p>
                      <p className="font-mono font-bold">{party.vatNumber}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* ── SHIPMENT ITEMS ─────────────────────────────────────────── */}
          <div className="border border-gray-200 overflow-hidden mb-3" style={{ borderRadius: "6px", fontSize: "10.5px" }}>
            <div className="flex justify-between items-center px-3 py-1.5 text-white font-bold" style={{ backgroundColor: G700 }}>
              <span>Shipment Items</span>
              <span className="font-arabic" dir="rtl">تفاصيل الشحنة</span>
            </div>
            <table className="w-full" style={{ borderCollapse: "collapse" }}>
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-gray-500 uppercase" style={{ fontSize: "9px" }}>
                  <th className="px-2 py-2 text-center font-semibold w-[5%] border-r border-gray-200">#</th>
                  <th className="px-3 py-2 text-left font-semibold w-[30%] border-r border-gray-200">DESCRIPTION (EN)</th>
                  <th className="px-3 py-2 text-right font-semibold font-arabic w-[22%] border-r border-gray-200 normal-case" dir="rtl">الوصف (AR)</th>
                  <th className="px-2 py-2 text-center font-semibold w-[8%] border-r border-gray-200">QTY</th>
                  <th className="px-2 py-2 text-right font-semibold w-[16%] border-r border-gray-200">UNIT PRICE (SAR)</th>
                  <th className="px-2 py-2 text-right font-semibold w-[16%]">LINE TOTAL (SAR)</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, index) => (
                  <tr key={item.id} className="border-b border-gray-100">
                    <td className="px-2 py-2 text-center text-gray-400 border-r border-gray-100">{index + 1}</td>
                    <td className="px-3 py-2 font-medium border-r border-gray-100">{item.descriptionEn}</td>
                    <td className="px-3 py-2 font-arabic text-right border-r border-gray-100" dir="rtl">{item.descriptionAr}</td>
                    <td className="px-2 py-2 text-center font-mono border-r border-gray-100">{item.qty}</td>
                    <td className="px-2 py-2 text-right font-mono border-r border-gray-100">{item.unitPrice.toLocaleString("en-US", { minimumFractionDigits: 2 })}</td>
                    <td className="px-2 py-2 text-right font-mono font-bold">{item.lineTotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))}
                {/* Filler rows */}
                {Array.from({ length: fillerRows }).map((_, i) => (
                  <tr key={`filler-${i}`} className="border-b border-gray-100" style={{ height: "24px" }}>
                    <td className="border-r border-gray-100">&nbsp;</td>
                    <td className="border-r border-gray-100" />
                    <td className="border-r border-gray-100" />
                    <td className="border-r border-gray-100" />
                    <td className="border-r border-gray-100" />
                    <td />
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ── NOTES + TOTALS ─────────────────────────────────────────── */}
          <div className="flex gap-3 mb-3 items-start">

            {/* Notes */}
            <div className="border border-gray-200 overflow-hidden" style={{ width: "35%", borderRadius: "6px", fontSize: "10.5px" }}>
              <div className="flex items-center gap-2 px-3 py-1.5 text-white" style={{ backgroundColor: G700 }}>
                <ClipboardList className="w-3.5 h-3.5" />
                <span className="font-bold">Notes / <span className="font-arabic">ملاحظات</span></span>
              </div>
              <div className="px-3 py-2.5 min-h-[70px] text-gray-700 leading-relaxed whitespace-pre-wrap">
                {invoice.notes || "Thank you for your business!\nشكراً لتعاملكم معنا!"}
              </div>
            </div>

            {/* Totals */}
            <div className="flex-1 border border-gray-200 overflow-hidden" style={{ borderRadius: "6px", fontSize: "10.5px" }}>
              <div className="flex justify-between px-4 py-2 border-b border-gray-200">
                <span className="text-gray-500 font-medium">Subtotal (Excl. VAT)</span>
                <span className="font-mono font-bold">{invoice.subtotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}</span>
              </div>
              {invoice.isVatRegistered && (
                <div className="flex justify-between px-4 py-2 border-b border-gray-200">
                  <span className="text-gray-500 font-medium">VAT (15%)</span>
                  <span className="font-mono font-bold">{invoice.totalVat.toLocaleString("en-US", { minimumFractionDigits: 2 })}</span>
                </div>
              )}
              <div className="flex justify-between px-4 py-2.5 text-white font-bold" style={{ backgroundColor: G700 }}>
                <span>Total (Incl. VAT)</span>
                <span className="font-mono text-[13px]">{invoice.grandTotal.toLocaleString("en-US", { minimumFractionDigits: 2 })} SAR</span>
              </div>
              <div className="px-4 py-2 bg-gray-50 border-t border-gray-100">
                <p className="font-bold text-gray-600 mb-1">Amount in Words (SAR)</p>
                <p className="text-gray-500 italic" style={{ fontSize: "9.5px" }}>
                  {amountInWords(invoice.grandTotal)}
                </p>
              </div>
            </div>
          </div>

          {/* ── SIGNATURES ──────────────────────────────────────────────── */}
          <div
            className="grid grid-cols-2 gap-3 mb-3"
            style={{ pageBreakInside: "avoid", breakInside: "avoid" }}
          >
            {[
              { en: "Sender Signature", ar: "توقيع المرسل" },
              { en: "Receiver Signature", ar: "توقيع المستلم" },
            ].map(({ en, ar }) => (
              <div key={en} className="border border-gray-300 rounded-md overflow-hidden">
                <div
                  className="flex justify-between px-3 py-1.5 text-white font-bold"
                  style={{ backgroundColor: G700, fontSize: "10px" }}
                >
                  <span>{en}</span>
                  <span className="font-arabic" dir="rtl">{ar}</span>
                </div>
                <div className="h-[52px] px-3 pb-2 flex items-end gap-4">
                  <div className="flex-1 border-b border-gray-400 pb-0.5 text-[8px] text-gray-400">
                    Signature / التوقيع
                  </div>
                  <div className="w-[32%] border-b border-gray-400 pb-0.5 text-[8px] text-gray-400">
                    Date / التاريخ
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* ── FOOTER ─────────────────────────────────────────────────── */}
          <footer className="mt-auto" style={{ pageBreakInside: "avoid" }}>
            <div className="flex justify-center items-center px-4 py-2.5 text-white" style={{ backgroundColor: G800, fontSize: "11px" }}>
              {invoice.companyPhone && (
                <span className="flex items-center gap-1.5">
                  <Phone className="w-3 h-3" /> {invoice.companyPhone}
                </span>
              )}
            </div>
            <div className="text-center text-white py-1.5 px-4" style={{ backgroundColor: G900, fontSize: "9px" }}>
              <p>Thank you for choosing Qafilat Al-Qaswa Company.</p>
              <p className="font-arabic mt-0.5" dir="rtl">شكراً لاختياركم شركة قافلة القصواء</p>
            </div>
          </footer>

        </div>
      </div>
    </div>
  );
}
