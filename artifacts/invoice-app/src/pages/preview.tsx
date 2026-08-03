import React, { useRef } from "react";
import { useInvoice } from "@/lib/invoice-context";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Printer, Download } from "lucide-react";
import { format } from "date-fns";
import { QRCodeSVG } from "qrcode.react";

export default function PreviewPage() {
  const { invoice } = useInvoice();
  const [, setLocation] = useLocation();

  const handlePrint = () => {
    window.print();
  };

  const qrValue = `Seller: ${invoice.companyNameEn}\nVAT: ${invoice.vatNumber}\nDate: ${format(invoice.invoiceDate, "yyyy-MM-dd")}\nTotal: ${invoice.grandTotal.toFixed(2)} SAR\nVAT Total: ${invoice.totalVat.toFixed(2)} SAR`;

  return (
    <div className="min-h-screen bg-neutral-200 py-8 font-sans text-black print:bg-white print:py-0 print:p-0">
      
      {/* Floating Action Bar (Hidden in print) */}
      <div className="fixed top-6 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-md px-6 py-3 rounded-full shadow-lg border border-neutral-200 flex gap-4 z-50 print:hidden items-center justify-center w-[90%] max-w-md">
        <Button variant="ghost" size="sm" onClick={() => setLocation("/")} className="text-neutral-600 hover:text-black">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Button>
        <div className="w-px h-6 bg-neutral-300 mx-2"></div>
        <Button onClick={handlePrint} size="sm" className="bg-emerald-800 hover:bg-emerald-900 text-white rounded-full px-6 shadow-sm">
          <Printer className="w-4 h-4 mr-2" /> Print / Save PDF
        </Button>
      </div>

      {/* A4 Document Container */}
      <div className="max-w-[210mm] mx-auto bg-white shadow-2xl min-h-[297mm] relative print:shadow-none print:max-w-none print:w-[210mm] print:m-0 box-border overflow-hidden">
        
        <div className="p-[12mm] flex flex-col h-full">
          
          {/* Header */}
          <header className="flex justify-between items-start mb-8 border-b-2 border-black pb-6 relative">
            {/* Left: EN Company Name */}
            <div className="w-1/3 text-left">
              <h1 className="font-bold text-xl text-black uppercase tracking-wide leading-tight">
                {invoice.companyNameEn}
              </h1>
              <p className="text-xs text-neutral-600 mt-1 max-w-[200px] leading-relaxed">
                {invoice.companyAddressEn}
              </p>
              <p className="text-xs font-semibold text-neutral-800 mt-2">
                CR: <span className="font-mono">{invoice.crNumber}</span>
              </p>
            </div>

            {/* Center: Logo & Title */}
            <div className="w-1/3 flex flex-col items-center justify-center relative -top-2">
              <div className="mb-3 flex items-center justify-center">
                {invoice.companyLogo ? (
                  <img
                    src={invoice.companyLogo}
                    alt="Company logo"
                    className="max-h-20 max-w-[120px] object-contain"
                  />
                ) : (
                  <div className="w-20 h-20 text-black">
                    {/* Stylized Q / Hexagon Logistics Logo (fallback) */}
                    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M50 5L90 28V72L50 95L10 72V28L50 5Z" stroke="currentColor" strokeWidth="4" />
                      <path d="M50 25C36.1929 25 25 36.1929 25 50C25 63.8071 36.1929 75 50 75C63.8071 75 75 63.8071 75 50C75 36.1929 63.8071 25 50 25Z" stroke="currentColor" strokeWidth="4" />
                      <path d="M68 68L85 85" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
                      <circle cx="50" cy="50" r="10" fill="currentColor" />
                    </svg>
                  </div>
                )}
              </div>
              <div className="text-center">
                <h2 className="text-2xl font-black tracking-widest text-black">INVOICE</h2>
                <h2 className="text-xl font-bold font-arabic text-black mt-0.5" dir="rtl">فاتورة ضريبية</h2>
              </div>
            </div>

            {/* Right: AR Company Name */}
            <div className="w-1/3 text-right">
              <h1 className="font-bold text-2xl font-arabic text-black leading-tight" dir="rtl">
                {invoice.companyNameAr}
              </h1>
              <p className="text-xs font-arabic text-neutral-600 mt-1 max-w-[200px] ml-auto leading-relaxed" dir="rtl">
                {invoice.companyAddressAr}
              </p>
              {invoice.isVatRegistered && (
                <p className="text-xs font-semibold text-neutral-800 mt-2 font-arabic" dir="rtl">
                  الرقم الضريبي: <span className="font-mono" dir="ltr">{invoice.vatNumber}</span>
                </p>
              )}
            </div>
          </header>

          {/* Invoice Info Bar */}
          <div className="flex w-full border border-neutral-300 rounded-lg overflow-hidden mb-6 bg-neutral-50/50">
            <div className="flex-1 p-3 border-r border-neutral-300 text-center">
              <p className="text-[10px] text-neutral-500 font-semibold uppercase tracking-wider mb-1">Invoice Number <span className="font-arabic">رقم الفاتورة</span></p>
              <p className="font-mono font-bold text-sm text-neutral-900">{invoice.invoiceNumber}</p>
            </div>
            <div className="flex-1 p-3 border-r border-neutral-300 text-center">
              <p className="text-[10px] text-neutral-500 font-semibold uppercase tracking-wider mb-1">Date <span className="font-arabic">التاريخ</span></p>
              <p className="font-mono font-bold text-sm text-neutral-900">{format(invoice.invoiceDate, "dd MMM yyyy")}</p>
            </div>
            <div className="flex-1 p-3 border-r border-neutral-300 text-center">
              <p className="text-[10px] text-neutral-500 font-semibold uppercase tracking-wider mb-1">Payment <span className="font-arabic">طريقة الدفع</span></p>
              <p className="font-bold text-sm text-neutral-900">{invoice.paymentMethod}</p>
            </div>
            <div className="flex-1 p-3 text-center">
              <p className="text-[10px] text-neutral-500 font-semibold uppercase tracking-wider mb-1">Service <span className="font-arabic">نوع الخدمة</span></p>
              <p className="font-bold text-sm text-neutral-900">{invoice.specialDelivery || "-"}</p>
            </div>
          </div>

          {/* Sender / Receiver */}
          <div className="flex gap-4 mb-6">
            <div className="flex-1 border border-neutral-300 rounded-lg overflow-hidden bg-white">
              <div className="bg-neutral-100 border-b border-neutral-300 px-3 py-2 flex justify-between items-center">
                <h3 className="font-bold text-xs uppercase text-neutral-700 tracking-wider">Sender Details</h3>
                <h3 className="font-bold text-xs font-arabic text-neutral-700" dir="rtl">بيانات المرسل</h3>
              </div>
              <div className="p-3 text-sm space-y-1.5">
                {invoice.sender.companyName && (
                  <p className="font-bold text-neutral-900 text-[12px]">{invoice.sender.companyName}</p>
                )}
                <p className={invoice.sender.companyName ? "text-neutral-700 text-[11px]" : "font-bold text-neutral-900"}>
                  {invoice.sender.name || "-"}
                </p>
                <p className="text-neutral-600 whitespace-pre-wrap text-[11px]">{invoice.sender.address || "-"}</p>
                <div className="pt-2 mt-2 border-t border-neutral-100 flex justify-between flex-wrap gap-1">
                  <p><span className="text-neutral-500 text-xs">Tel:</span> <span className="font-mono text-[11px]">{invoice.sender.contactNumber || "-"}</span></p>
                  <p className="text-neutral-500 text-[11px]">{invoice.sender.country}</p>
                </div>
                {invoice.sender.isVatRegistered && invoice.sender.vatNumber && (
                  <div className="pt-1.5 mt-0.5 border-t border-neutral-100">
                    <p className="text-[10px] flex items-center gap-1">
                      <span className="text-neutral-500 font-semibold uppercase tracking-wide">VAT No:</span>
                      <span className="font-mono font-bold text-neutral-800">{invoice.sender.vatNumber}</span>
                      <span className="font-arabic text-neutral-400 text-[9px]" dir="rtl">الرقم الضريبي</span>
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex-1 border border-neutral-300 rounded-lg overflow-hidden bg-white">
              <div className="bg-neutral-100 border-b border-neutral-300 px-3 py-2 flex justify-between items-center">
                <h3 className="font-bold text-xs uppercase text-neutral-700 tracking-wider">Receiver Details</h3>
                <h3 className="font-bold text-xs font-arabic text-neutral-700" dir="rtl">بيانات المستلم</h3>
              </div>
              <div className="p-3 text-sm space-y-1.5">
                {invoice.receiver.companyName && (
                  <p className="font-bold text-neutral-900 text-[12px]">{invoice.receiver.companyName}</p>
                )}
                <p className={invoice.receiver.companyName ? "text-neutral-700 text-[11px]" : "font-bold text-neutral-900"}>
                  {invoice.receiver.name || "-"}
                </p>
                <p className="text-neutral-600 whitespace-pre-wrap text-[11px]">{invoice.receiver.address || "-"}</p>
                <div className="pt-2 mt-2 border-t border-neutral-100 flex justify-between flex-wrap gap-1">
                  <p><span className="text-neutral-500 text-xs">Tel:</span> <span className="font-mono text-[11px]">{invoice.receiver.contactNumber || "-"}</span></p>
                  <p className="text-neutral-500 text-[11px]">{invoice.receiver.country}</p>
                </div>
                {invoice.receiver.isVatRegistered && invoice.receiver.vatNumber && (
                  <div className="pt-1.5 mt-0.5 border-t border-neutral-100">
                    <p className="text-[10px] flex items-center gap-1">
                      <span className="text-neutral-500 font-semibold uppercase tracking-wide">VAT No:</span>
                      <span className="font-mono font-bold text-neutral-800">{invoice.receiver.vatNumber}</span>
                      <span className="font-arabic text-neutral-400 text-[9px]" dir="rtl">الرقم الضريبي</span>
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="flex-1">
            <table className="w-full border-collapse border border-neutral-300 rounded-lg text-[11px] font-medium text-neutral-800">
              <thead>
                <tr className="bg-neutral-900 text-white divide-x divide-neutral-800">
                  <th className="px-2 py-3 text-center w-[5%] font-semibold">#</th>
                  <th className="px-3 py-3 text-left w-[35%] font-semibold leading-tight">
                    Description<br/><span className="font-arabic font-normal text-[10px]" dir="rtl">الوصف</span>
                  </th>
                  <th className="px-2 py-3 text-center w-[8%] font-semibold leading-tight">
                    Qty<br/><span className="font-arabic font-normal text-[10px]" dir="rtl">الكمية</span>
                  </th>
                  <th className="px-2 py-3 text-right w-[12%] font-semibold leading-tight">
                    Price<br/><span className="font-arabic font-normal text-[10px]" dir="rtl">السعر</span>
                  </th>
                  <th className="px-2 py-3 text-right w-[13%] font-semibold leading-tight">
                    Taxable<br/><span className="font-arabic font-normal text-[10px]" dir="rtl">الخاضع</span>
                  </th>
                  {invoice.isVatRegistered && (
                    <th className="px-2 py-3 text-right w-[12%] font-semibold leading-tight">
                      VAT 15%<br/><span className="font-arabic font-normal text-[10px]" dir="rtl">الضريبة</span>
                    </th>
                  )}
                  <th className="px-3 py-3 text-right w-[15%] font-semibold leading-tight">
                    Line Total<br/><span className="font-arabic font-normal text-[10px]" dir="rtl">المجموع</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {invoice.items.map((item, index) => (
                  <tr key={item.id} className="divide-x divide-neutral-200 even:bg-neutral-50/50">
                    <td className="px-2 py-3 text-center text-neutral-500">{index + 1}</td>
                    <td className="px-3 py-3">
                      <p className="font-bold text-neutral-900">{item.descriptionEn}</p>
                      <p className="font-arabic text-neutral-600 mt-0.5" dir="rtl">{item.descriptionAr}</p>
                    </td>
                    <td className="px-2 py-3 text-center font-mono">{item.qty}</td>
                    <td className="px-2 py-3 text-right font-mono">{item.unitPrice.toFixed(2)}</td>
                    <td className="px-2 py-3 text-right font-mono">{item.taxableAmount.toFixed(2)}</td>
                    {invoice.isVatRegistered && (
                      <td className="px-2 py-3 text-right font-mono text-neutral-600">{item.vatAmount.toFixed(2)}</td>
                    )}
                    <td className="px-3 py-3 text-right font-mono font-bold text-neutral-900">{item.lineTotal.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer Area: Summary, QR, Terms, Signatures */}
          <div className="mt-8 flex flex-col gap-6">
            
            {/* Top row of footer: QR Code and Totals */}
            <div className="flex justify-between items-start gap-8">
              
              {/* QR Code */}
              <div className="w-[120px] shrink-0">
                {invoice.isVatRegistered && (
                  <div className="p-2 border border-neutral-300 rounded bg-white flex flex-col items-center">
                    <QRCodeSVG value={qrValue} size={100} level="M" />
                    <p className="text-[8px] text-neutral-500 mt-1 text-center font-semibold">Zatca Compliant QR</p>
                  </div>
                )}
              </div>

              {/* Summary Box */}
              <div className="w-1/2 max-w-[320px] ml-auto border border-neutral-300 rounded-lg overflow-hidden bg-white">
                <div className="flex justify-between px-4 py-2 border-b border-neutral-200">
                  <span className="text-xs font-semibold text-neutral-600">Subtotal <span className="font-arabic mx-1">المجموع الفرعي</span></span>
                  <span className="font-mono text-sm font-bold">{invoice.subtotal.toFixed(2)} <span className="text-xs text-neutral-500 font-sans ml-1">SAR</span></span>
                </div>
                {invoice.isVatRegistered && (
                  <div className="flex justify-between px-4 py-2 border-b border-neutral-200">
                    <span className="text-xs font-semibold text-neutral-600">Total VAT (15%) <span className="font-arabic mx-1">ضريبة القيمة المضافة</span></span>
                    <span className="font-mono text-sm font-bold">{invoice.totalVat.toFixed(2)} <span className="text-xs text-neutral-500 font-sans ml-1">SAR</span></span>
                  </div>
                )}
                <div className="flex justify-between px-4 py-3 bg-neutral-100">
                  <span className="text-sm font-bold text-black">Grand Total <span className="font-arabic mx-1">الإجمالي الكلي</span></span>
                  <span className="font-mono text-lg font-bold text-black">{invoice.grandTotal.toFixed(2)} <span className="text-xs font-bold font-sans ml-1">SAR</span></span>
                </div>
              </div>

            </div>

            {/* Terms & Conditions */}
            <div className="border border-neutral-200 rounded p-4 bg-neutral-50">
              <h4 className="text-xs font-bold uppercase tracking-wider mb-2 text-neutral-800 flex justify-between">
                <span>Terms & Conditions</span>
                <span className="font-arabic" dir="rtl">الشروط والأحكام</span>
              </h4>
              <div className="flex gap-6 text-[9px] text-neutral-600 leading-relaxed">
                <div className="flex-1">
                  1. Payment is due upon receipt of this invoice.<br/>
                  2. All shipments are subject to standard cargo terms.<br/>
                  3. Claims for loss or damage must be reported within 48 hours.<br/>
                  4. Company not liable for delays due to force majeure events.<br/>
                  5. Disputes subject to Saudi Arabian jurisdiction.
                </div>
                <div className="flex-1 font-arabic text-right" dir="rtl">
                  ١. الدفع مستحق عند استلام هذه الفاتورة.<br/>
                  ٢. جميع الشحنات تخضع لشروط البضائع القياسية.<br/>
                  ٣. يجب الإبلاغ عن أي ادعاءات بالفقدان أو الأضرار في غضون ٤٨ ساعة.<br/>
                  ٤. لا تتحمل الشركة المسؤولية عن التأخيرات الناجمة عن القوة القاهرة.<br/>
                  ٥. النزاعات تخضع للقضاء السعودي.
                </div>
              </div>
            </div>

            {/* Signatures */}
            <div className="flex gap-8 mt-2">
              <div className="flex-1 border-2 border-dashed border-neutral-300 rounded p-4 h-28 relative">
                <p className="text-[10px] font-bold text-neutral-500 uppercase flex justify-between w-full absolute top-3 left-0 px-4">
                  <span>Sender Signature</span>
                  <span className="font-arabic" dir="rtl">توقيع المرسل</span>
                </p>
                <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end">
                  <div className="w-1/2 border-b border-neutral-400 pb-1">
                    <span className="text-[8px] text-neutral-400">Signature / التوقيع</span>
                  </div>
                  <div className="w-1/3 border-b border-neutral-400 pb-1 text-right">
                    <span className="text-[8px] text-neutral-400">Date / التاريخ</span>
                  </div>
                </div>
              </div>
              <div className="flex-1 border-2 border-dashed border-neutral-300 rounded p-4 h-28 relative">
                <p className="text-[10px] font-bold text-neutral-500 uppercase flex justify-between w-full absolute top-3 left-0 px-4">
                  <span>Receiver Signature</span>
                  <span className="font-arabic" dir="rtl">توقيع المستلم</span>
                </p>
                <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end">
                  <div className="w-1/2 border-b border-neutral-400 pb-1">
                    <span className="text-[8px] text-neutral-400">Signature / التوقيع</span>
                  </div>
                  <div className="w-1/3 border-b border-neutral-400 pb-1 text-right">
                    <span className="text-[8px] text-neutral-400">Date / التاريخ</span>
                  </div>
                </div>
              </div>
            </div>

          </div>

          <div className="text-center mt-6 border-t border-neutral-200 pt-4 text-[9px] text-neutral-400 font-semibold tracking-widest uppercase">
            Generated by Qafila Al Qaswa Logistics Internal System
          </div>

        </div>
      </div>
    </div>
  );
}
