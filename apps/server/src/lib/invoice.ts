import PDFDocument from "pdfkit";
import { formatCents } from "@looksbay/shared";

export interface InvoiceData {
  orderNumber: string;
  paidAt: Date | null;
  createdAt: Date;
  buyerName: string;
  buyerEmail: string;
  templateTitle: string;
  sellerName: string;
  licenseKey: string | null;
  priceCents: number;
  discountCents: number;
  totalCents: number;
  status: string;
}

export async function renderInvoicePdfBuffer(data: InvoiceData): Promise<Buffer> {
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.fontSize(20).fillColor("#1d1d1f").text("LOOKSBAY TEMPLATE MARKETPLACE", { align: "left" });
    doc.fontSize(10).fillColor("#59595e").text("looksbay.com · Official Purchase Invoice");
    doc.moveDown(1.5);

    doc.fontSize(12).fillColor("#1d1d1f").text(`Invoice / Order: ${data.orderNumber}`);
    doc.fontSize(10).fillColor("#59595e").text(`Status: ${data.status}`);
    doc.text(`Issued: ${(data.paidAt ?? data.createdAt).toISOString().slice(0, 10)}`);
    doc.moveDown(1);

    doc.fontSize(11).fillColor("#1d1d1f").text("Billed To:");
    doc.fontSize(10).fillColor("#59595e").text(`${data.buyerName} (${data.buyerEmail})`);
    doc.moveDown(1.5);

    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor("#e5e5ea").stroke();
    doc.moveDown(0.75);

    doc.fontSize(11).fillColor("#1d1d1f").text(`Template: ${data.templateTitle}`);
    doc.fontSize(10).fillColor("#59595e").text(`Creator: ${data.sellerName}`);
    if (data.licenseKey) {
      doc.text(`License Key: ${data.licenseKey}`);
    }
    doc.moveDown(1);

    doc.fontSize(10).fillColor("#1d1d1f").text(`Subtotal: ${formatCents(data.priceCents)}`);
    if (data.discountCents > 0) {
      doc.text(`Discount: -${formatCents(data.discountCents)}`);
    }
    doc.fontSize(13).fillColor("#0077ed").text(`Total Paid: ${formatCents(data.totalCents)}`);
    doc.moveDown(2);

    doc.fontSize(9).fillColor("#59595e").text(
      "Single commercial license per purchase. All monetary values in USD.",
      { align: "left" }
    );

    doc.end();
  });
}
