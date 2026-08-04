import React from "react";
import { useInvoice } from "@/lib/invoice-context";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Printer, QrCode, AlertCircle } from "lucide-react";
import { format } from "date-fns";
import { QRCodeSVG } from "qrcode.react";
import { encodeZatcaQR, validateZatcaData } from "@/lib/zatca";

export default function PreviewPage() {
  const { invoice } = useInvoice();
  const [, setLocation] = useLocation();

  const handlePrint = () => window.print();

  // ── ZATCA QR ──────────────────────────────────────────────────────────────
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-950 py-8 font-sans text-black print:bg-white print:py-0 print:p-0">

      {/* Floating Action Bar */}
      <div className="fixed top-5 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur-md px-6 py-3 rounded-2xl shadow-2xl border border-emerald-100 flex gap-4 z-50 print:hidden items-center w-[90%] max-w-md">
        <Button variant="ghost" size="sm" onClick={() => setLocation("/")} className="text-neutral-600 hover:text-emerald-800 hover:bg-emerald-50 rounded-xl">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Button>
        <div className="w-px h-6 bg-neutral-200" />
        <Button onClick={handlePrint} size="sm" className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl px-6 shadow-md transition-all hover:shadow-emerald-900/30 hover:scale-[1.02]">
          <Printer className="w-4 h-4 mr-2" /> Print / Save PDF
        </Button>
      </div>

      {/* A4 Document */}
      <div
        className="max-w-[210mm] mx-auto bg-white shadow-2xl relative print:shadow-none print:max-w-none print:w-[210mm] print:m-0 box-border"
        style={{ minHeight: "297mm" }}
      >
        <div className="px-[10mm] pt-[8mm] pb-[6mm] flex flex-col" style={{ minHeight: "297mm" }}>

          {/* ── HEADER ──────────────────────────────────────────────────── */}
          <header className="flex justify-between items-start border-b-[3px] border-emerald-800 pb-4 mb-4 print:border-black">

            {/* Left: EN info */}
            <div className="w-[30%]">
              <h1 className="font-extrabold text-[13px] text-emerald-900 uppercase tracking-wide leading-tight print:text-black">
                {invoice.companyNameEn}
              </h1>
              <p className="text-[9px] text-neutral-600 mt-1 leading-relaxed whitespace-pre-wrap">
                {invoice.companyAddressEn}
              </p>
              <p className="text-[9px] font-semibold text-neutral-800 mt-1">
                CR: <span className="font-mono">{invoice.crNumber}</span>
              </p>
              {invoice.companyPhone && (
                <p className="text-[9px] text-neutral-700 mt-0.5">
                  Tel: <span className="font-mono">{invoice.companyPhone}</span>
                </p>
              )}
            </div>

            {/* Center: Logo + Title */}
            <div className="w-[30%] flex flex-col items-center justify-center">
              <div className="mb-2 flex items-center justify-center">
                {invoice.companyLogo ? (
                  <img
                    src={invoice.companyLogo}
                    alt="Company logo"
                    className="max-h-[100px] max-w-[180px] object-contain"
                    style={{ imageRendering: "crisp-edges" }}
                  />
                ) : (
                  <div className="w-20 h-20 text-emerald-800 print:text-black">
                    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M50 5L90 28V72L50 95L10 72V28L50 5Z" stroke="currentColor" strokeWidth="4" />
                      <path d="M50 25C36.2 25 25 36.2 25 50C25 63.8 36.2 75 50 75C63.8 75 75 63.8 75 50C75 36.2 63.8 25 50 25Z" stroke="currentColor" strokeWidth="4" />
                      <path d="M68 68L85 85" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
                      <circle cx="50" cy="50" r="10" fill="currentColor" />
                    </svg>
                  </div>
                )}
              </div>
              <div className="text-center">
                <h2 className="text-[22px] font-black tracking-[0.15em] text-emerald-900 print:text-black">INVOICE</h2>
                <h2 className="text-[16px] font-bold font-arabic text-emerald-800 mt-0.5 print:text-black" dir="rtl">فاتورة ضريبية</h2>
              </div>
            </div>

            {/* Right: AR info + ZATCA QR */}
            <div className="w-[30%] flex flex-col items-end">
              <h1 className="font-extrabold text-[15px] font-arabic text-emerald-900 leading-tight text-right print:text-black" dir="rtl">
                {invoice.companyNameAr}
              </h1>
              <p className="text-[9px] font-arabic text-neutral-600 mt-1 text-right leading-relaxed whitespace-pre-wrap" dir="rtl">
                {invoice.companyAddressAr}
              </p>
              {invoice.isVatRegistered && (
                <p className="text-[9px] font-semibold text-neutral-800 mt-1 font-arabic text-right" dir="rtl">
                  الرقم الضريبي: <span className="font-mono" dir="ltr">{invoice.vatNumber}</span>
                </p>
              )}

              {/* ZATCA QR Code in header */}
              {invoice.isVatRegistered && (
                <div className="mt-2 flex flex-col items-end">
                  {zatcaValidation.valid ? (
                    <div className="border border-emerald-200 rounded-lg p-1.5 bg-white shadow-sm print:border-neutral-300 print:shadow-none">
                      <QRCodeSVG
                        value={zatcaQrValue}
                        size={72}
                        level="M"
                        includeMargin={false}
                        fgColor="#1a1a1a"
                        bgColor="#ffffff"
                      />
                      <div className="mt-1 text-center">
                        <p className="text-[7px] font-bold text-emerald-800 uppercase tracking-wider print:text-black">ZATCA QR Code</p>
                        <p className="text-[7px] font-arabic text-emerald-700 print:text-black" dir="rtl">رمز الاستجابة السريعة للزكاة</p>
                      </div>
                    </div>
                  ) : (
                    <div className="border border-amber-200 rounded-lg p-2 bg-amber-50 flex flex-col items-center gap-1 max-w-[90px]">
                      <AlertCircle className="w-4 h-4 text-amber-500" />
                      <p className="text-[7px] text-amber-700 text-center leading-tight">
                        Missing: {zatcaValidation.missingFields.join(", ")}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </header>

          {/* ── INFO BAR ─────────────────────────────────────────────────── */}
          <div className="flex w-full border border-emerald-200 rounded-xl overflow-hidden mb-3 bg-gradient-to-r from-emerald-50 to-white print:border-neutral-300 print:bg-neutral-50 print:rounded-none">
            {[
              { label: "Invoice Number", ar: "رقم الفاتورة", value: invoice.invoiceNumber, mono: true },
              { label: "Date", ar: "التاريخ", value: format(invoice.invoiceDate, "dd MMM yyyy"), mono: true },
              { label: "Payment", ar: "طريقة الدفع", value: invoice.paymentMethod, mono: false },
              { label: "Service", ar: "نوع الخدمة", value: invoice.specialDelivery || "–", mono: false },
            ].map((item, i, arr) => (
              <div key={i} className={`flex-1 p-2.5 text-center ${i < arr.length - 1 ? "border-r border-emerald-200 print:border-neutral-300" : ""}`}>
                <p className="text-[9px] text-emerald-700 font-semibold uppercase tracking-wider mb-0.5 print:text-neutral-500">
                  {item.label} <span className="font-arabic normal-case">{item.ar}</span>
                </p>
                <p className={`font-bold text-[11px] text-neutral-900 ${item.mono ? "font-mono" : ""}`}>{item.value}</p>
              </div>
            ))}
          </div>

          {/* ── SENDER / RECEIVER ────────────────────────────────────────── */}
          <div className="flex gap-3 mb-3">
            {[
              { party: invoice.sender, labelEn: "Sender Details", labelAr: "بيانات المرسل", isGreen: false },
              { party: invoice.receiver, labelEn: "Receiver Details", labelAr: "بيانات المستلم", isGreen: true },
            ].map(({ party, labelEn, labelAr, isGreen }) => (
              <div key={labelEn} className="flex-1 border border-neutral-200 rounded-xl overflow-hidden print:rounded-none print:border-neutral-300">
                <div className={`px-3 py-1.5 flex justify-between items-center border-b ${isGreen ? "bg-gradient-to-r from-emerald-700 to-emerald-800 print:bg-neutral-800" : "bg-gradient-to-r from-neutral-700 to-neutral-800"}`}>
                  <h3 className="font-bold text-[10px] uppercase text-white tracking-wider">{labelEn}</h3>
                  <h3 className="font-bold text-[10px] font-arabic text-white" dir="rtl">{labelAr}</h3>
                </div>
                <div className="p-2.5 text-[10px] space-y-1">
                  {party.companyName && <p className="font-bold text-neutral-900">{party.companyName}</p>}
                  <p className={party.companyName ? "text-neutral-700" : "font-bold text-neutral-900"}>{party.name || "–"}</p>
                  <p className="text-neutral-600 whitespace-pre-wrap text-[9px]">{party.address || "–"}</p>
                  <div className="pt-1 mt-1 border-t border-neutral-100 flex justify-between">
                    <span className="text-neutral-500 text-[9px]">Tel: <span className="font-mono">{party.contactNumber || "–"}</span></span>
                    <span className="text-neutral-400 text-[9px]">{party.country}</span>
                  </div>
                  {party.isVatRegistered && party.vatNumber && (
                    <p className="text-[9px] border-t border-neutral-100 pt-1">
                      <span className="text-neutral-500 font-semibold">VAT:</span>{" "}
                      <span className="font-mono font-bold">{party.vatNumber}</span>
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* ── ITEMS TABLE ──────────────────────────────────────────────── */}
          <div className="mb-3" style={{ pageBreakInside: "avoid" }}>
            <table className="w-full border-collapse text-[9.5px] font-medium text-neutral-800">
              <thead>
                <tr className="bg-gradient-to-r from-emerald-800 to-emerald-900 text-white print:bg-neutral-900">
                  <th className="px-2 py-2 text-center w-[4%] font-semibold border border-emerald-700 print:border-neutral-700">#</th>
                  <th className="px-2 py-2 text-left w-[34%] font-semibold border border-emerald-700 print:border-neutral-700 leading-tight">
                    Description / <span className="font-arabic font-normal text-[8px]">الوصف</span>
                  </th>
                  <th className="px-2 py-2 text-center w-[7%] font-semibold border border-emerald-700 print:border-neutral-700 leading-tight">
                    Qty<br/><span className="font-arabic font-normal text-[7px]">الكمية</span>
                  </th>
                  <th className="px-2 py-2 text-right w-[12%] font-semibold border border-emerald-700 print:border-neutral-700 leading-tight">
                    Price<br/><span className="font-arabic font-normal text-[7px]">السعر</span>
                  </th>
                  <th className="px-2 py-2 text-right w-[13%] font-semibold border border-emerald-700 print:border-neutral-700 leading-tight">
                    Taxable<br/><span className="font-arabic font-normal text-[7px]">الخاضع</span>
                  </th>
                  {invoice.isVatRegistered && (
                    <th className="px-2 py-2 text-right w-[11%] font-semibold border border-emerald-700 print:border-neutral-700 leading-tight">
                      VAT 15%<br/><span className="font-arabic font-normal text-[7px]">الضريبة</span>
                    </th>
                  )}
                  <th className="px-2 py-2 text-right w-[13%] font-semibold border border-emerald-700 print:border-neutral-700 leading-tight">
                    Total<br/><span className="font-arabic font-normal text-[7px]">المجموع</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, index) => (
                  <tr key={item.id} className={`border border-neutral-200 ${index % 2 === 1 ? "bg-emerald-50/40 print:bg-neutral-50" : "bg-white"}`}>
                    <td className="px-2 py-2 text-center text-neutral-400 border border-neutral-200">{index + 1}</td>
                    <td className="px-2 py-2 border border-neutral-200">
                      <p className="font-semibold text-neutral-900">{item.descriptionEn}</p>
                      <p className="font-arabic text-neutral-500 text-[8px] mt-0.5" dir="rtl">{item.descriptionAr}</p>
                    </td>
                    <td className="px-2 py-2 text-center font-mono border border-neutral-200">{item.qty}</td>
                    <td className="px-2 py-2 text-right font-mono border border-neutral-200">{item.unitPrice.toFixed(2)}</td>
                    <td className="px-2 py-2 text-right font-mono border border-neutral-200">{item.taxableAmount.toFixed(2)}</td>
                    {invoice.isVatRegistered && (
                      <td className="px-2 py-2 text-right font-mono text-neutral-600 border border-neutral-200">{item.vatAmount.toFixed(2)}</td>
                    )}
                    <td className="px-2 py-2 text-right font-mono font-bold border border-neutral-200">{item.lineTotal.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ── SUMMARY + TERMS + SIGNATURES ─────────────────────────────── */}
          <div className="flex flex-col gap-3" style={{ pageBreakInside: "avoid" }}>

            {/* Summary */}
            <div className="flex justify-end">
              <div className="w-[55%] border border-neutral-200 rounded-xl overflow-hidden print:rounded-none print:border-neutral-300">
                <div className="flex justify-between px-4 py-2 border-b border-neutral-200 bg-neutral-50">
                  <span className="text-[10px] font-semibold text-neutral-600">Subtotal <span className="font-arabic">المجموع الفرعي</span></span>
                  <span className="font-mono text-[11px] font-bold">{invoice.subtotal.toFixed(2)} <span className="text-[9px] text-neutral-400 font-sans">SAR</span></span>
                </div>
                {invoice.isVatRegistered && (
                  <div className="flex justify-between px-4 py-2 border-b border-neutral-200">
                    <span className="text-[10px] font-semibold text-neutral-600">VAT (15%) <span className="font-arabic">ضريبة القيمة المضافة</span></span>
                    <span className="font-mono text-[11px] font-bold">{invoice.totalVat.toFixed(2)} <span className="text-[9px] text-neutral-400 font-sans">SAR</span></span>
                  </div>
                )}
                <div className="flex justify-between px-4 py-2.5 bg-gradient-to-r from-emerald-800 to-emerald-900 print:bg-neutral-900">
                  <span className="text-[11px] font-bold text-white">Grand Total <span className="font-arabic">الإجمالي الكلي</span></span>
                  <span className="font-mono text-[14px] font-black text-white">{invoice.grandTotal.toFixed(2)} <span className="text-[9px] font-bold">SAR</span></span>
                </div>
              </div>
            </div>

            {/* Terms */}
            <div className="border border-neutral-200 rounded-lg p-3 bg-neutral-50 print:rounded-none print:border-neutral-300">
              <h4 className="text-[9px] font-bold uppercase tracking-wider mb-1.5 text-neutral-700 flex justify-between">
                <span>Terms & Conditions</span>
                <span className="font-arabic" dir="rtl">الشروط والأحكام</span>
              </h4>
              <div className="flex gap-4 text-[8px] text-neutral-500 leading-relaxed">
                <div className="flex-1">
                  1. Payment due upon receipt. &nbsp; 2. All shipments subject to standard cargo terms. &nbsp;
                  3. Claims for loss/damage within 48 hours. &nbsp; 4. Not liable for force majeure delays. &nbsp;
                  5. Disputes under Saudi Arabian jurisdiction.
                </div>
                <div className="flex-1 font-arabic text-right" dir="rtl">
                  ١. الدفع مستحق عند الاستلام. &nbsp; ٢. الشحنات تخضع للشروط القياسية. &nbsp;
                  ٣. الإبلاغ عن الأضرار خلال ٤٨ ساعة. &nbsp; ٤. لا مسؤولية عن التأخير بسبب القوة القاهرة. &nbsp;
                  ٥. النزاعات تخضع للقضاء السعودي.
                </div>
              </div>
            </div>

            {/* Signatures */}
            <div className="flex gap-4" style={{ pageBreakInside: "avoid" }}>
              {[
                { en: "Sender Signature", ar: "توقيع المرسل" },
                { en: "Receiver Signature", ar: "توقيع المستلم" },
              ].map(({ en, ar }) => (
                <div key={en} className="flex-1 border-2 border-dashed border-neutral-300 rounded-xl p-3 h-20 relative print:rounded-none">
                  <p className="text-[8.5px] font-bold text-neutral-400 uppercase flex justify-between w-full absolute top-2.5 left-0 px-3">
                    <span>{en}</span>
                    <span className="font-arabic normal-case" dir="rtl">{ar}</span>
                  </p>
                  <div className="absolute bottom-2.5 left-3 right-3 flex justify-between items-end">
                    <div className="w-1/2 border-b border-neutral-300 pb-0.5">
                      <span className="text-[7px] text-neutral-300">Signature / التوقيع</span>
                    </div>
                    <div className="w-1/3 border-b border-neutral-300 pb-0.5 text-right">
                      <span className="text-[7px] text-neutral-300">Date / التاريخ</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── FOOTER ───────────────────────────────────────────────────── */}
          <footer className="mt-auto pt-3 border-t-2 border-emerald-800 print:border-black">
            <div className="flex justify-between items-start text-[8px] text-neutral-500 mb-2">
              <div className="space-y-0.5">
                <p className="font-bold text-neutral-700 uppercase text-[9px] print:text-black">{invoice.companyNameEn}</p>
                <p>CR: {invoice.crNumber}{invoice.companyPhone ? ` · Tel: ${invoice.companyPhone}` : ""}</p>
                <p className="whitespace-pre-wrap">{invoice.companyAddressEn}</p>
              </div>
              <div className="text-center space-y-1">
                <p className="font-bold text-emerald-800 text-[9px] print:text-black">
                  Thank you for choosing QAFILA AL QASWA TRANSPORTATION CO.
                </p>
                <p className="font-arabic text-emerald-700 print:text-black" dir="rtl">
                  شكراً لاختياركم شركة قافلة القصواء للنقليات
                </p>
              </div>
              <div className="text-right space-y-0.5">
                {invoice.companyEmail && <p>✉ {invoice.companyEmail}</p>}
                {invoice.companyWebsite && <p>🌐 {invoice.companyWebsite}</p>}
                {invoice.isVatRegistered && (
                  <p className="font-semibold text-neutral-600">VAT: {invoice.vatNumber}</p>
                )}
              </div>
            </div>
          </footer>

        </div>
      </div>
    </div>
  );
}
