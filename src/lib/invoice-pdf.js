import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { formatMoney } from "./money";
const NAVY = "#0B2239";
const BLUE = "#1769AA";
const GOLD = "#F0A63D";
const SLATE = "#64748B";

const unitOf = (category) => (String(category || "").toUpperCase() === "ROD" ? "KG" : "Bag");
const fmtQty = (n) => Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

// POS থেকে সেল কনফার্ম হওয়ার পর কল করে PDF ইনভয়েস ডাউনলোড করানো হয়
export function generateInvoicePdf(data) {
  const {
    invoiceNo, date, customer, items, extraCostLabel, extraCost,
    itemsSubtotal, total, paid, due, advance, remarks,
  } = data;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;

  // ---- হেডার ব্যান্ড ----
  doc.setFillColor(NAVY);
  doc.rect(0, 0, pageWidth, 90, "F");

  doc.setTextColor("#FFFFFF");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("SONALI TRADERS", margin, 40);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor("#CBD5E1");
  doc.text("CEMENT & ROD WHOLESALE", margin, 58);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(26);
  doc.setTextColor(GOLD);
  doc.text("INVOICE", pageWidth - margin, 50, { align: "right" });

  // ---- কাস্টমার ও ইনভয়েস তথ্য ----
  let y = 122;
  doc.setTextColor(NAVY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("Invoice to:", margin, y);
  doc.setFontSize(13);
  doc.text(customer.name || "Walk-in Customer", margin, y + 18);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(SLATE);
  let cy = y + 34;
  if (customer.phone) { doc.text(customer.phone, margin, cy); cy += 14; }
  if (customer.address) doc.text(String(customer.address), margin, cy, { maxWidth: 230 });

  doc.setTextColor(NAVY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("Invoice no :", pageWidth - margin - 150, y);
  doc.text(invoiceNo || "—", pageWidth - margin, y, { align: "right" });
  doc.text("Date :", pageWidth - margin - 150, y + 16);
  doc.text(String(date || ""), pageWidth - margin, y + 16, { align: "right" });

  // ---- আইটেম টেবিল ----
  const rows = (items || []).map((it, idx) => [
    String(idx + 1),
    it.name || "—",
    `${fmtQty(it.qty)} ${it.unit}`,
    formatMoney(it.rate),
    formatMoney(it.lineTotal),
  ]);

  autoTable(doc, {
    startY: y + 70,
    head: [["NO", "DESCRIPTION", "QTY", "PRICE", "TOTAL"]],
    body: rows,
    theme: "grid",
    headStyles: { fillColor: BLUE, textColor: "#FFFFFF", fontStyle: "bold" },
    styles: { fontSize: 9, cellPadding: 6, textColor: NAVY },
    columnStyles: {
      0: { cellWidth: 30, halign: "center" },
      2: { halign: "center" },
      3: { halign: "right" },
      4: { halign: "right" },
    },
    margin: { left: margin, right: margin },
  });

  let finalY = doc.lastAutoTable.finalY + 14;
  const summaryX = pageWidth - margin - 210;

  function sumRow(label, value, opts = {}) {
    doc.setFont("helvetica", opts.bold ? "bold" : "normal");
    doc.setFontSize(opts.bold ? 11 : 9);
    doc.setTextColor(opts.color || SLATE);
    doc.text(label, summaryX, finalY);
    doc.text(value, pageWidth - margin, finalY, { align: "right" });
    finalY += opts.bold ? 20 : 16;
  }

  if (extraCost > 0) {
    sumRow("Items Subtotal :", formatMoney(itemsSubtotal));
    sumRow(extraCostLabel ? `${extraCostLabel} :` : "Extra Cost :", formatMoney(extraCost));
  }

  // Grand Total ব্যান্ড
  finalY += 4;
  doc.setFillColor(BLUE);
  doc.rect(summaryX - 10, finalY - 14, pageWidth - margin - summaryX + 10, 24, "F");
  doc.setTextColor("#FFFFFF");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("GRAND TOTAL :", summaryX, finalY + 2);
  doc.text(formatMoney(total), pageWidth - margin, finalY + 2, { align: "right" });
  finalY += 28;

  sumRow("Paid Amount :", formatMoney(paid));
  if (due > 0) sumRow("Due Balance :", formatMoney(due), { color: "#BE123C", bold: true });
  else if (advance > 0) sumRow("Advance Balance :", formatMoney(advance), { color: "#047857", bold: true });

  // পেমেন্ট মেথড ব্যাজ
  finalY += 12;
  doc.setFillColor(NAVY);
  doc.rect(margin, finalY, 150, 22, "F");
  doc.setTextColor("#FFFFFF");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("PAYMENT : CASH", margin + 12, finalY + 14);

  finalY += 42;
  doc.setTextColor(NAVY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Thank you for your business with us!", margin, finalY);

  if (remarks) {
    finalY += 18;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(SLATE);
    doc.text(`Note: ${remarks}`, margin, finalY, { maxWidth: pageWidth - margin * 2 });
  }

  doc.setDrawColor(BLUE);
  doc.line(margin, finalY + 18, pageWidth - margin, finalY + 18);

  doc.save(`${(invoiceNo || "invoice").replace(/\s+/g, "-")}.pdf`);
}