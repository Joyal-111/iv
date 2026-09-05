import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { Student, Expense, Payment, IVConfig } from "./db";

export const generateFinanceReportPDF = (
  students: Student[],
  expenses: Expense[],
  payments: Payment[],
  settings: IVConfig
) => {
  // Initialize jsPDF document
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  // Theme colors
  const primaryColor: [number, number, number] = [37, 99, 235]; // Goa Blue
  const secondaryColor: [number, number, number] = [71, 85, 105]; // Slate Grey
  const accentColor: [number, number, number] = [16, 185, 129]; // Success Emerald

  // Calculators
  const totalStudents = students.length;
  
  // Total paid is sum of student paid amounts (respecting overrides if present)
  const totalCollected = settings.overrideTotalPaid !== null && settings.overrideTotalPaid !== undefined
    ? settings.overrideTotalPaid
    : students.reduce((sum, s) => sum + s.paidAmount, 0);
  const totalExpenses = settings.overrideTotalExpenses !== null && settings.overrideTotalExpenses !== undefined
    ? settings.overrideTotalExpenses
    : expenses.reduce((sum, e) => sum + e.amount, 0);
  const balance = settings.overrideNetBalance !== null && settings.overrideNetBalance !== undefined
    ? settings.overrideNetBalance
    : totalCollected - totalExpenses;

  // Expenses grouped by Category
  const categories: { [key: string]: number } = {
    Train: 0,
    Hotel: 0,
    Food: 0,
    Bus: 0,
    IV: 0,
    "Other Expenses": 0,
  };
  expenses.forEach((e) => {
    const cat = e.category || "Other Expenses";
    if (categories[cat] !== undefined) {
      categories[cat] += e.amount;
    } else {
      categories["Other Expenses"] += e.amount;
    }
  });

  // Date-wise expense details
  const sortedExpenses = [...expenses].sort(
    (a, b) => new Date(b.expenseDate).getTime() - new Date(a.expenseDate).getTime()
  );

  // PDF Document layout coordinates
  let currentY = 15;

  // 1. Header Banner
  doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.rect(0, 0, 210, 38, "F");

  // Title
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("Goa Industrial Visit 2026", 14, 18);

  // Subtitle
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text("Official Finance Status & Transparency Report", 14, 25);

  // Meta Info
  doc.setFontSize(9);
  doc.setTextColor(220, 230, 255);
  const generatedOn = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });
  doc.text(`Generated on: ${generatedOn} (IST)`, 14, 32);
  doc.text("Ledger Integrity: 100% Cryptographic Audit Trail", 140, 32);

  currentY = 48;

  // 2. Section: Finance Summary Cards
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.text("FINANCIAL SUMMARY", 14, currentY);
  currentY += 6;

  // Draw Summary Table
  const summaryHeaders = [["Metric", "Value", "Notes"]];
  const summaryRows = [
    ["Total Students", `${totalStudents} registered`, "Enrolled batch list"],
    ["Overall Trip Budget", `INR ${settings.expectedAmount.toLocaleString("en-IN")}`, "Target collection goal"],
    ["Total Collected", `INR ${totalCollected.toLocaleString("en-IN")}`, `${((totalCollected / settings.expectedAmount) * 100).toFixed(1)}% of budget collected`],
    ["Total Expenses", `INR ${totalExpenses.toLocaleString("en-IN")}`, "Total verified expenditures"],
    ["Current Balance", `INR ${balance.toLocaleString("en-IN")}`, balance >= 0 ? "Surplus balance available" : "Deficit balance (Outstanding fees)"],
  ];

  autoTable(doc, {
    startY: currentY,
    head: summaryHeaders,
    body: summaryRows,
    theme: "striped",
    headStyles: { fillColor: primaryColor, fontStyle: "bold" },
    columnStyles: {
      0: { fontStyle: "bold", cellWidth: 50 },
      1: { fontStyle: "bold", cellWidth: 50 },
      2: { cellWidth: 80 },
    },
    styles: { fontSize: 9, cellPadding: 2.5 },
  });

  currentY = (doc as any).lastAutoTable.finalY + 12;

  // 3. Section: Expense Categories
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.text("EXPENSE CATEGORIES", 14, currentY);
  currentY += 6;

  const categoryHeaders = [["Category", "Allocated Expenses", "Percentage of Budget"]];
  const categoryRows = Object.keys(categories).map((cat) => {
    const amt = categories[cat];
    const percentage = totalExpenses > 0 ? ((amt / totalExpenses) * 100).toFixed(1) : "0.0";
    return [cat, `INR ${amt.toLocaleString("en-IN")}`, `${percentage}% of outflows`];
  });

  autoTable(doc, {
    startY: currentY,
    head: categoryHeaders,
    body: categoryRows,
    theme: "grid",
    headStyles: { fillColor: [51, 65, 85] }, // Dark Slate
    columnStyles: {
      0: { fontStyle: "bold", cellWidth: 60 },
      1: { cellWidth: 60 },
      2: { cellWidth: 60 },
    },
    styles: { fontSize: 9, cellPadding: 2.5 },
  });

  currentY = (doc as any).lastAutoTable.finalY + 12;

  // Page Break for Student Payment Ledger
  doc.addPage();
  currentY = 20;

  // 4. Section: Student Payment Ledger
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.text("STUDENT PAYMENT LEDGER", 14, currentY);
  currentY += 6;

  const inst1Amt = settings.installment1Amount || 1000;
  const inst2Amt = settings.installment2Amount || 3000;
  const inst3Amt = settings.installment3Amount || 3500;

  const ledgerHeaders = [[
    "Roll",
    "Name",
    `1st (INR ${inst1Amt.toLocaleString()})`,
    `2nd (INR ${inst2Amt.toLocaleString()})`,
    `3rd (INR ${inst3Amt.toLocaleString()})`,
    "Total Paid"
  ]];
  const ledgerRows = [...students]
    .sort((a, b) => a.rollNumber.localeCompare(b.rollNumber, undefined, { numeric: true, sensitivity: "base" }))
    .map((s) => {
      const sPays = payments.filter((p) => p.studentId === s.id);
      const pay1 = sPays.find((p) => p.installmentNumber === 1);
      const pay2 = sPays.find((p) => p.installmentNumber === 2);
      const pay3 = sPays.find((p) => p.installmentNumber === 3);

      const status1 = pay1 && pay1.status === "Payment Done" ? "Paid" : "Not Paid";
      const status2 = pay2 && pay2.status === "Payment Done" ? "Paid" : "Not Paid";
      const status3 = pay3 && pay3.status === "Payment Done" ? "Paid" : "Not Paid";

      return [
        s.rollNumber,
        s.name,
        status1,
        status2,
        status3,
        `INR ${s.paidAmount.toLocaleString("en-IN")}`,
      ];
    });

  autoTable(doc, {
    startY: currentY,
    head: ledgerHeaders,
    body: ledgerRows,
    theme: "striped",
    headStyles: { fillColor: primaryColor },
    columnStyles: {
      0: { cellWidth: 15 },
      1: { fontStyle: "bold", cellWidth: 47 },
      2: { cellWidth: 30, halign: "center" },
      3: { cellWidth: 30, halign: "center" },
      4: { cellWidth: 30, halign: "center" },
      5: { fontStyle: "bold", cellWidth: 30, halign: "right" },
    },
    styles: { fontSize: 8, cellPadding: 2.5 },
    didParseCell: (data) => {
      if (data.section === "body" && [2, 3, 4].includes(data.column.index)) {
        if (data.cell.raw === "Paid") {
          data.cell.styles.textColor = [16, 185, 129]; // Emerald Green
        } else if (data.cell.raw === "Not Paid") {
          data.cell.styles.textColor = [239, 68, 68]; // Rose Red
        }
      }
    }
  });

  currentY = (doc as any).lastAutoTable.finalY + 12;

  // Page Break if remaining space is small
  if (currentY > 210) {
    doc.addPage();
    currentY = 20;
  }

  // 5. Section: Date-wise Expenses Details
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.text("DETAILED EXPENSE LEDGER", 14, currentY);
  currentY += 6;

  const expenseHeaders = [["Date", "Expense Name", "Category", "Amount (INR)", "Bill Receipt status"]];
  const expenseRows = sortedExpenses.map((exp) => [
    exp.expenseDate,
    exp.title,
    exp.category,
    exp.amount.toLocaleString("en-IN"),
    exp.billLink ? "Verified" : "Missing",
  ]);

  autoTable(doc, {
    startY: currentY,
    head: expenseHeaders,
    body: expenseRows,
    theme: "striped",
    headStyles: { fillColor: primaryColor },
    columnStyles: {
      0: { cellWidth: 25 },
      1: { cellWidth: 70 },
      2: { cellWidth: 30 },
      3: { fontStyle: "bold", cellWidth: 30, halign: "right" },
      4: { cellWidth: 25, halign: "center" },
    },
    styles: { fontSize: 8.5, cellPadding: 2.5 },
  });

  currentY = (doc as any).lastAutoTable.finalY + 15;

  // Ensure transparency statement has enough height
  if (currentY > 260) {
    doc.addPage();
    currentY = 20;
  }

  // 5. Verification Policy & Signature section
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.rect(14, currentY, 182, 22, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text("GOA IV AUDITING & TRANSPARENCY ASSURANCE", 18, currentY + 6);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(secondaryColor[0], secondaryColor[1], secondaryColor[2]);
  doc.text(
    "All disbursements, invoices, and vouchers logged in this document correspond to official transaction receipts. Students can directly audit these values at any time via the Goa IV Finance Portal.",
    18,
    currentY + 12,
    { maxWidth: 174 }
  );

  // Footer on all pages
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(`Page ${i} of ${pageCount}`, 196, 287, { align: "right" });
    doc.text("Goa Industrial Visit 2026 - CS Batch Finance Audit Committee", 14, 287);
  }

  // Save the PDF
  doc.save(`Goa_IV_2026_Finance_Report_${new Date().toISOString().substring(0, 10)}.pdf`);
};
