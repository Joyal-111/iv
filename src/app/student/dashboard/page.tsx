"use client";

import { useEffect, useState } from "react";
import { useToast } from "../../../context/ToastContext";
import {
  getStudentsList,
  getExpensesList,
  getAnnouncementsList,
  getPaymentsList,
  getSettingsConfig,
  Student,
  Expense,
  Announcement,
  Payment,
  IVConfig,
} from "../../../utils/db";
import {
  TrendingUp,
  Receipt,
  Wallet,
  Megaphone,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  Calendar,
  CreditCard,
  Eye,
  Download,
  Users,
} from "lucide-react";
import Link from "next/link";
import { generateFinanceReportPDF } from "../../../utils/pdfGenerator";

type TotalTransaction = {
  id: string;
  studentName: string;
  studentRoll: string;
  amount: number;
  method: string;
  paymentDate: string;
};

export default function StudentDashboard() {
  const { showToast } = useToast();
  
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [totalTransactions, setTotalTransactions] = useState<TotalTransaction[]>([]);
  const [totalClassPaid, setTotalClassPaid] = useState(0);
  const [totalExpense, setTotalExpense] = useState(0);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [settings, setSettings] = useState<IVConfig>({
    ivDate: "2026-09-16T09:00:00+05:30",
    expectedAmount: 400000,
  });
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const triggerPDFDownload = async () => {
    if (students.length === 0 || payments.length === 0) {
      showToast("Finance records are still loading. Please try again in a moment.", "error");
      return;
    }
    setDownloadingPdf(true);
    try {
      generateFinanceReportPDF(students, expenses, payments, settings);
      showToast("PDF report generated successfully.", "success");
    } catch (e) {
      console.error(e);
      showToast("Failed to generate PDF report.", "error");
    } finally {
      setDownloadingPdf(false);
    }
  };

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Students & Payments & Settings config
      const studentList = await getStudentsList();
      setStudents(studentList);
      const allPayments = await getPaymentsList();
      const settings = await getSettingsConfig();
      const inst1 = settings.installment1Amount || 1000;
      const inst2 = settings.installment2Amount || 3000;
      const inst3 = settings.installment3Amount || 3500;

      // 2. Map total campaign transactions (all paid installments)
      const txList: TotalTransaction[] = [];
      let classPaidSum = 0;

      studentList.forEach(s => {
        classPaidSum += s.paidAmount;
        
        // Find verified payments for this student
        const sPays = allPayments.filter(p => p.studentId === s.id && p.status === "Payment Done");
        sPays.forEach(p => {
          let amt = inst1;
          if (p.installmentNumber === 2) amt = inst2;
          else if (p.installmentNumber === 3) amt = inst3;
          txList.push({
            id: p.id,
            studentName: s.name,
            studentRoll: s.rollNumber,
            amount: amt,
            method: "UPI",
            paymentDate: "Verified",
          });
        });
      });
      
      // Sort payments chronologically/by roll
      txList.sort((a, b) => Number(a.studentRoll) - Number(b.studentRoll));
      setTotalTransactions(txList);
      setTotalClassPaid(classPaidSum);

      // 3. Fetch Announcements
      const annList = await getAnnouncementsList();
      setAnnouncements(annList.slice(0, 3));

      // 4. Apply overrides
      const overrideTotalPaid = settings.overrideTotalPaid;
      const overrideTotalExpenses = settings.overrideTotalExpenses;

      const finalClassPaid = overrideTotalPaid !== null && overrideTotalPaid !== undefined
        ? overrideTotalPaid
        : classPaidSum;

      // 5. Fetch Expenses
      const expenseList = await getExpensesList();
      const expenseSum = expenseList.reduce((sum, e) => sum + e.amount, 0);
      const finalExpense = overrideTotalExpenses !== null && overrideTotalExpenses !== undefined
        ? overrideTotalExpenses
        : expenseSum;

      setTotalClassPaid(finalClassPaid);
      setTotalExpense(finalExpense);
      setExpenses(expenseList);
      setPayments(allPayments);
      setSettings(settings);

    } catch (e: any) {
      console.error(e);
      showToast("Failed to refresh dashboard details.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const completedPaymentsCount = payments.filter(p => p.status === "Payment Done").length;

  const inst1Count = payments.filter(p => p.installmentNumber === 1 && p.status === "Payment Done").length;
  const inst2Count = payments.filter(p => p.installmentNumber === 2 && p.status === "Payment Done").length;
  const inst3Count = payments.filter(p => p.installmentNumber === 3 && p.status === "Payment Done").length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-slide-in">
      {/* Welcome Section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-600/90 dark:to-indigo-600/90 text-white rounded-3xl p-6 sm:p-8 shadow-xl shadow-blue-500/10">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Class Transparency Ledger
          </h1>
          <p className="text-blue-100 text-sm font-medium">
            Student Campaign Treasury • Goa Industrial Visit 2026
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <button
            onClick={fetchDashboardData}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider bg-white/10 hover:bg-white/20 active:bg-white/30 border border-white/20 rounded-xl transition-all justify-center cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh Feed
          </button>

          <button
            onClick={triggerPDFDownload}
            disabled={downloadingPdf}
            className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider bg-white text-blue-600 hover:bg-blue-50 border border-transparent rounded-xl transition-all justify-center cursor-pointer shadow-sm disabled:opacity-50"
          >
            <Download className={`w-3.5 h-3.5 ${downloadingPdf ? "animate-bounce" : ""}`} />
            Download Report
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[40vh]">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-400 font-medium text-sm">Synchronizing ledger...</p>
          </div>
        </div>
      ) : (
        <>
          {/* Financial Overview & Progress */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Total Campaign Overview Card */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex flex-col justify-between min-h-[380px]">
              <div className="space-y-6">
                {/* Two Part Summary Stats */}
                <div className="grid grid-cols-2 gap-4">
                  {/* Part 1: Total Class Paid */}
                  <div className="p-4 bg-blue-500/5 border border-blue-500/10 rounded-2xl">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Class Paid</p>
                    <h4 className="text-lg font-extrabold text-blue-600 dark:text-blue-400 mt-1">
                      ₹{totalClassPaid.toLocaleString("en-IN")}
                    </h4>
                    <p className="text-[9px] text-slate-400 mt-0.5">
                      Verified class funds
                    </p>
                  </div>

                  {/* Part 2: Total Expense */}
                  <div className="p-4 bg-amber-500/5 border border-amber-500/10 rounded-2xl">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Expense</p>
                    <h4 className="text-lg font-extrabold text-amber-600 dark:text-amber-400 mt-1">
                      ₹{totalExpense.toLocaleString("en-IN")}
                    </h4>
                    <p className="text-[9px] text-slate-400 mt-0.5">
                      Verified outflows
                    </p>
                  </div>
                </div>

                {/* Scrolling Transactions list */}
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
                    Recent Class Payments
                  </h4>
                  <div className="space-y-2.5 max-h-[180px] overflow-y-auto pr-1">
                    {totalTransactions.length > 0 ? (
                      totalTransactions.map((tx) => (
                        <div
                          key={tx.id}
                          className="p-3 bg-slate-50 dark:bg-slate-950/40 border border-slate-100/50 dark:border-slate-800/30 rounded-2xl flex items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-950 dark:text-white">
                              {tx.studentName}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-0.5 font-medium">
                              Roll: {tx.studentRoll}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-bold text-emerald-600 dark:text-emerald-400">
                              ₹{tx.amount.toLocaleString("en-IN")}
                            </p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="py-12 flex flex-col items-center justify-center text-slate-400 text-sm gap-2">
                        <CreditCard className="w-8 h-8 text-slate-300" />
                        <span>No transactions recorded.</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Stat Breakdown cards */}
            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Confirmed Students Card */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Enrolled Students</span>
                  <div className="p-2.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-2xl">
                    <Users className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4">
                  <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white">
                    {students.length}
                  </h3>
                  <p className="text-xs text-slate-400 mt-2 font-medium">
                    Total students confirmed for Goa Industrial Visit
                  </p>
                </div>
              </div>

              {/* Payments breakdown statement */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex flex-col justify-between min-h-[220px]">
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Payments Breakdown</span>
                    <div className="p-1.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl">
                      <CreditCard className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="space-y-3 pr-1 text-xs">
                    <div className="flex justify-between items-center py-1">
                      <span className="font-bold text-slate-650 dark:text-slate-400">1st Installment Paid</span>
                      <span className="font-extrabold text-slate-900 dark:text-white">{inst1Count} / {students.length}</span>
                    </div>
                    <div className="flex justify-between items-center py-1 border-t border-slate-50 dark:border-slate-800/20">
                      <span className="font-bold text-slate-650 dark:text-slate-400">2nd Installment Paid</span>
                      <span className="font-extrabold text-slate-900 dark:text-white">{inst2Count} / {students.length}</span>
                    </div>
                    <div className="flex justify-between items-center py-1 border-t border-slate-50 dark:border-slate-800/20">
                      <span className="font-bold text-slate-650 dark:text-slate-400">3rd Installment Paid</span>
                      <span className="font-extrabold text-slate-900 dark:text-white">{inst3Count} / {students.length}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-slate-50 dark:border-slate-800/50 flex justify-between items-center text-xs font-bold text-slate-500 dark:text-slate-400 mt-2">
                  <span>Total Payments Verified</span>
                  <span className="text-emerald-600 dark:text-emerald-400">{completedPaymentsCount}</span>
                </div>
              </div>

              {/* Info Note Card */}
              <div className="sm:col-span-2 bg-gradient-to-br from-slate-50 to-slate-100/50 dark:from-slate-900 dark:to-slate-950 border border-slate-100 dark:border-slate-800/50 rounded-3xl p-6 shadow-inner flex items-center gap-4">
                <div className="p-3 bg-blue-600 rounded-2xl text-white shadow-lg shadow-blue-500/10 shrink-0">
                  <Receipt className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">Transparency Guarantee</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium leading-relaxed">
                    Every rupee spent is documented. You can view receipts and vendor payments under the **Expenses** tab to audit the campaign budget in real time.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom details: Payments list & Announcements list */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Campaign Expenses List */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex flex-col">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Campaign Expenses</h3>
                <Link
                  href="/student/expenses"
                  className="flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Audits & Ledger
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="flex-grow divide-y divide-slate-50 dark:divide-slate-800/50">
                {expenses.length > 0 ? (
                  expenses.slice(0, 3).map((exp) => (
                    <div key={exp.id} className="py-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-amber-50 dark:bg-slate-800 border border-amber-100/30 dark:border-slate-700/50 rounded-xl text-amber-600 dark:text-amber-400 shrink-0">
                          <Receipt className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">
                            {exp.title}
                          </p>
                          <p className="text-xs text-slate-400 mt-0.5 font-medium">
                            ₹{exp.amount.toLocaleString("en-IN")} • {exp.category}
                          </p>
                        </div>
                      </div>
                      {exp.billLink ? (
                        <a
                          href={exp.billLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800/50 rounded-xl transition-all cursor-pointer"
                          title="View Receipt"
                        >
                          <Eye className="w-5 h-5" />
                        </a>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-300 dark:text-slate-700 uppercase tracking-wider">
                          No Bill
                        </span>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-slate-400 font-medium text-sm gap-2">
                    <Receipt className="w-8 h-8 text-slate-300" />
                    <span>No campaign expenses logged yet.</span>
                  </div>
                )}
              </div>
            </div>

            {/* Updates Feed */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex flex-col">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Campaign Updates</h3>
                <Link
                  href="/student/updates"
                  className="flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                >
                  View Timeline
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="flex-grow divide-y divide-slate-50 dark:divide-slate-800/50">
                {announcements.length > 0 ? (
                  announcements.map((ann) => (
                    <div key={ann.id} className="py-4 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                          {ann.title}
                        </h4>
                        <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1 shrink-0">
                          <Calendar className="w-3.5 h-3.5" />
                          {ann.createdAt && typeof ann.createdAt === "object" && ann.createdAt.seconds
                            ? new Date(ann.createdAt.seconds * 1000).toLocaleDateString()
                            : ann.createdAt && typeof ann.createdAt === "string"
                            ? new Date(ann.createdAt).toLocaleDateString()
                            : "Just now"}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                        {ann.content}
                      </p>
                    </div>
                  ))
                ) : (
                  <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-slate-400 font-medium text-sm gap-2">
                    <Megaphone className="w-8 h-8 text-slate-300" />
                    <span>No announcements posted yet.</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
