import html2canvas from "html2canvas-pro";
import { jsPDF } from "jspdf";

const A4_WIDTH_PX = Math.round((210 / 25.4) * 96);

export async function createInvoicePdf(
  element: HTMLElement,
  invoiceNumber: string,
): Promise<{ blob: Blob; filename: string }> {
  await document.fonts.ready;

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: "#ffffff",
    logging: false,
    windowWidth: A4_WIDTH_PX,
    windowHeight: element.scrollHeight,
    onclone: (clonedDocument) => {
      const clonedInvoice = clonedDocument.querySelector<HTMLElement>(
        '[data-pdf-invoice="true"]',
      );
      if (clonedInvoice) {
        clonedInvoice.style.width = "210mm";
        clonedInvoice.style.minWidth = "210mm";
        clonedInvoice.style.maxWidth = "none";
        clonedInvoice.style.margin = "0";
      }
    },
  });

  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const imageRatio = canvas.width / canvas.height;
  const pageRatio = pageWidth / pageHeight;
  const width = imageRatio > pageRatio ? pageWidth : pageHeight * imageRatio;
  const height = imageRatio > pageRatio ? pageWidth / imageRatio : pageHeight;
  const x = (pageWidth - width) / 2;
  const y = (pageHeight - height) / 2;

  pdf.addImage(canvas.toDataURL("image/jpeg", 0.96), "JPEG", x, y, width, height);

  const safeNumber = invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, "-");
  return {
    blob: pdf.output("blob"),
    filename: `${safeNumber || "invoice"}.pdf`,
  };
}

export function downloadInvoicePdf(blob: Blob, filename: string): void {
  const pdfBlob =
    blob.type === "application/pdf"
      ? blob
      : new Blob([blob], { type: "application/pdf" });
  const url = URL.createObjectURL(pdfBlob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  window.setTimeout(() => {
    anchor.remove();
    URL.revokeObjectURL(url);
  }, 60_000);
}