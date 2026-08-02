"use client";

import { useEffect, useState } from "react";
import AdminGuard from "../../../components/AdminGuard";
import {
  getStudentsList,
  getExpensesList,
  getPaymentsList,
  getSettingsConfig,
  Student,
  Expense,
  Payment,
  IVConfig
} from "../../../utils/db";
import { useToast } from "../../../context/ToastContext";
import { useTheme } from "../../../context/ThemeContext";
import { BarChart3, TrendingUp, Wallet, Receipt, RefreshCw, Info, X } from "lucide-react";

// Chart.js imports
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js";
import { Bar, Pie, Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

type CategoryItem = {
  name: string;
  value: number;
  percentage: number;
};

export default function AdminAnalytics() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);

  // Financial values
  const [targetCollection, setTargetCollection] = useState(0);
  const [actualCollection, setActualCollection] = useState(0);
  const [outstandingCollection, setOutstandingCollection] = useState(0);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [currentBalance, setCurrentBalance] = useState(0);
  const [studentCount, setStudentCount] = useState(0);

  // Payment & settings data for installment summary
  const [students, setStudents] = useState<Student[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [settingsData, setSettingsData] = useState<IVConfig | null>(null);

  // Modal for showing student names on badge click
  const [studentListModal, setStudentListModal] = useState<{
    isOpen: boolean;
    title: string;
    status: "paid" | "notPaid";
    names: string[];
  }>({
    isOpen: false,
    title: "",
    status: "paid",
    names: [],
  });

  const openStudentListModal = (installmentLabel: string, installmentNumber: number, statusType: "paid" | "notPaid") => {
    const filtered = students.filter(s => {
      const status = getInstallmentStatus(s.id, installmentNumber);
      return statusType === "paid" ? status === "Payment Done" : status === "Not Paid";
    });
    setStudentListModal({
      isOpen: true,
      title: `${installmentLabel} — ${statusType === "paid" ? "Paid" : "Not Paid"}`,
      status: statusType,
      names: filtered.map(s => `${s.rollNumber} - ${s.name}`),
    });
  };

  // Categorized
  const [categoriesList, setCategoriesList] = useState<CategoryItem[]>([]);
  const [monthlyTrends, setMonthlyTrends] = useState<{ labels: string[]; data: number[] }>({
    labels: [],
    data: [],
  });

  // Helper to get installment status from payments array
  const getInstallmentStatus = (studentId: string, installmentNumber: number): "Payment Done" | "Not Paid" => {
    const match = payments.find(
      (p) => p.studentId === studentId && p.installmentNumber === installmentNumber
    );
    return match ? match.status : "Not Paid";
  };

  const fetchAnalyticsData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Students & Payments
      const studentsList = await getStudentsList();
      const paymentList = await getPaymentsList();
      setStudents(studentsList);
      setPayments(paymentList);

      let target = 0;
      let collected = 0;
      let outstanding = 0;
      let count = 0;

      studentsList.forEach((s) => {
        target += Number(s.totalFee || 0);
        collected += Number(s.paidAmount || 0);
        outstanding += Number(s.pendingAmount || 0);
        count++;
      });

      // Override target with Expected Collection Amount from settings for accurate progress
      const settings = await getSettingsConfig();
      setSettingsData(settings);
      if (settings && settings.expectedAmount) {
        target = settings.expectedAmount;
      }

      const overrideTotalPaid = settings?.overrideTotalPaid;
      const overrideTotalExpenses = settings?.overrideTotalExpenses;
      const overrideNetBalance = settings?.overrideNetBalance;

      const finalCollected = overrideTotalPaid !== null && overrideTotalPaid !== undefined ? overrideTotalPaid : collected;
      const finalOutstanding = target - finalCollected;

      setTargetCollection(target);
      setActualCollection(finalCollected);
      setOutstandingCollection(finalOutstanding);
      setStudentCount(count);

      // 2. Fetch Expenses
      const expensesList = await getExpensesList();
      let expensesTotal = 0;
      const categoryMap: { [key: string]: number } = {};
      const monthlyMap: { [key: string]: number } = {};

      expensesList.forEach((e) => {
        const amt = Number(e.amount || 0);
        expensesTotal += amt;

        // Group by category
        const cat = e.category || "Other";
        categoryMap[cat] = (categoryMap[cat] || 0) + amt;

        // Group by month
        const dateStr = e.expenseDate || ""; // e.g. "2026-08-01"
        if (dateStr) {
          const monthKey = dateStr.substring(0, 7); // "2026-08"
          monthlyMap[monthKey] = (monthlyMap[monthKey] || 0) + amt;
        }
      });

      const finalExpenses = overrideTotalExpenses !== null && overrideTotalExpenses !== undefined ? overrideTotalExpenses : expensesTotal;
      const finalBalance = overrideNetBalance !== null && overrideNetBalance !== undefined ? overrideNetBalance : (finalCollected - finalExpenses);

      setTotalExpenses(finalExpenses);
      setCurrentBalance(finalBalance);

      // Map Categories
      const categoriesMapped: CategoryItem[] = Object.keys(categoryMap).map((catName) => {
        const value = categoryMap[catName];
        return {
          name: catName,
          value,
          percentage: expensesTotal > 0 ? (value / expensesTotal) * 100 : 0,
        };
      });
      setCategoriesList(categoriesMapped);

      // Sort months chronologically
      const sortedMonths = Object.keys(monthlyMap).sort();
      setMonthlyTrends({
        labels: sortedMonths.map((m) => {
          const [year, month] = m.split("-");
          const date = new Date(Number(year), Number(month) - 1, 1);
          return date.toLocaleString("default", { month: "short", year: "2-digit" });
        }),
        data: sortedMonths.map((m) => monthlyMap[m]),
      });

    } catch (e: any) {
      console.error(e);
      showToast("Failed to compile financial analytics reports.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  // Collection Chart (Target vs Collected vs Pending)
  const collectionPieData = {
    labels: ["Amount Collected", "Outstanding Balance"],
    datasets: [
      {
        data: [actualCollection, outstandingCollection],
        backgroundColor: ["rgba(16, 185, 129, 0.8)", "rgba(245, 158, 11, 0.8)"],
        borderColor: ["rgb(16, 185, 129)", "rgb(245, 158, 11)"],
        borderWidth: 1,
      },
    ],
  };

  // Category Pie Data
  const categoryPieData = {
    labels: categoriesList.map((c) => c.name),
    datasets: [
      {
        data: categoriesList.map((c) => c.value),
        backgroundColor: [
          "rgba(37, 99, 235, 0.75)",
          "rgba(79, 70, 229, 0.75)",
          "rgba(16, 185, 129, 0.75)",
          "rgba(245, 158, 11, 0.75)",
          "rgba(239, 68, 68, 0.75)",
        ],
        borderColor: [
          "rgb(37, 99, 235)",
          "rgb(79, 70, 229)",
          "rgb(16, 185, 129)",
          "rgb(245, 158, 11)",
          "rgb(239, 68, 68)",
        ],
        borderWidth: 1,
      },
    ],
  };

  // Monthly Outflow Line Chart
  const trendLineData = {
    labels: monthlyTrends.labels.length > 0 ? monthlyTrends.labels : ["No Data"],
    datasets: [
      {
        label: "Outflow Rate (₹)",
        data: monthlyTrends.data.length > 0 ? monthlyTrends.data : [0],
        borderColor: "rgb(37, 99, 235)",
        backgroundColor: "rgba(37, 99, 235, 0.1)",
        fill: true,
        tension: 0.35,
        borderWidth: 2.5,
        pointBackgroundColor: "rgb(37, 99, 235)",
        pointHoverRadius: 6,
      },
    ],
  };

  const { theme } = useTheme();
  const isDark = theme === "dark";
  const chartTextColor = isDark ? "#94a3b8" : "#64748b";
  const chartGridColor = isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(148, 163, 184, 0.1)";

  const trendLineOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      y: {
        grid: { color: chartGridColor },
        ticks: { color: chartTextColor },
      },
      x: {
        grid: { display: false },
        ticks: { color: chartTextColor },
      },
    },
  };

  const pieOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom" as const,
        labels: {
          color: chartTextColor,
          font: { size: 10, weight: "bold" as const },
        },
      },
    },
  };

  const collectionPercent = targetCollection > 0 ? (actualCollection / targetCollection) * 100 : 0;

  return (
    <AdminGuard>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              Financial Analytics
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mt-1">
              Visual reports and budget execution metrics for Goa Industrial Visit.
            </p>
          </div>
          <div>
            <button
              onClick={fetchAnalyticsData}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all shadow-sm cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center min-h-[50vh]">
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-400 font-medium text-sm">Compiling financial metrics...</p>
            </div>
          </div>
        ) : (
          <>
            {/* Main Stats Block */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Card 1 */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex items-center gap-4">
                <div className="p-3.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-2xl">
                  <TrendingUp className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Campaign Target Achievement</p>
                  <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {collectionPercent.toFixed(1)}% Achieved
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    ₹{actualCollection.toLocaleString()} of ₹{targetCollection.toLocaleString()} target
                  </p>
                </div>
              </div>

              {/* Card 2 */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex items-center gap-4">
                <div className="p-3.5 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-2xl">
                  <Receipt className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Disbursed Outflow</p>
                  <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    ₹{totalExpenses.toLocaleString()}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Spent across {categoriesList.length} categories
                  </p>
                </div>
              </div>

              {/* Card 3 */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex items-center gap-4">
                <div className="p-3.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-2xl">
                  <Wallet className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Net Cash Position</p>
                  <h3 className={`text-xl font-extrabold mt-1 ${currentBalance >= 0 ? "text-emerald-600" : "text-rose-500"}`}>
                    ₹{currentBalance.toLocaleString()}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Net cash currently on hand
                  </p>
                </div>
              </div>
            </div>

            {/* Installment Payment Summary Table */}
            {(() => {
              const inst1Amt = settingsData?.installment1Amount ?? 1000;
              const inst2Amt = settingsData?.installment2Amount ?? 3000;
              const inst3Amt = settingsData?.installment3Amount ?? 3500;

              const inst1Paid = students.filter(s => getInstallmentStatus(s.id, 1) === "Payment Done").length;
              const inst1NotPaid = students.length - inst1Paid;
              const inst1Collected = inst1Paid * inst1Amt;

              const inst2Paid = students.filter(s => getInstallmentStatus(s.id, 2) === "Payment Done").length;
              const inst2NotPaid = students.length - inst2Paid;
              const inst2Collected = inst2Paid * inst2Amt;

              const inst3Paid = students.filter(s => getInstallmentStatus(s.id, 3) === "Payment Done").length;
              const inst3NotPaid = students.length - inst3Paid;
              const inst3Collected = inst3Paid * inst3Amt;

              const grandCollected = inst1Collected + inst2Collected + inst3Collected;

              return (
                <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Installment Payment Summary</h3>
                  <p className="text-xs text-slate-400 font-medium mb-4">Breakdown of paid vs not paid for each installment across {students.length} students.</p>
                  <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800/50">
                    <table className="w-full text-sm text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 dark:bg-slate-950 text-slate-400 font-bold border-b border-slate-100 dark:border-slate-800/60 uppercase tracking-wider text-xs">
                          <th className="px-5 py-3.5">Installment</th>
                          <th className="px-5 py-3.5 text-center">Amount</th>
                          <th className="px-5 py-3.5 text-center"><span className="text-emerald-500">Paid</span></th>
                          <th className="px-5 py-3.5 text-center"><span className="text-rose-500">Not Paid</span></th>
                          <th className="px-5 py-3.5 text-right">Total Collected</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
                        <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                          <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">1st Payment</td>
                          <td className="px-5 py-3.5 text-center text-slate-500 font-semibold">₹{inst1Amt.toLocaleString("en-IN")}</td>
                          <td className="px-5 py-3.5 text-center">
                            <span
                              onClick={() => openStudentListModal("1st Payment", 1, "paid")}
                              className="px-2.5 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg text-xs font-bold cursor-pointer hover:bg-emerald-500/20 transition-colors"
                            >{inst1Paid}</span>
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <span
                              onClick={() => openStudentListModal("1st Payment", 1, "notPaid")}
                              className="px-2.5 py-1 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-lg text-xs font-bold cursor-pointer hover:bg-rose-500/20 transition-colors"
                            >{inst1NotPaid}</span>
                          </td>
                          <td className="px-5 py-3.5 text-right font-extrabold text-slate-900 dark:text-white">₹{inst1Collected.toLocaleString("en-IN")}</td>
                        </tr>
                        <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                          <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">2nd Payment</td>
                          <td className="px-5 py-3.5 text-center text-slate-500 font-semibold">₹{inst2Amt.toLocaleString("en-IN")}</td>
                          <td className="px-5 py-3.5 text-center">
                            <span
                              onClick={() => openStudentListModal("2nd Payment", 2, "paid")}
                              className="px-2.5 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg text-xs font-bold cursor-pointer hover:bg-emerald-500/20 transition-colors"
                            >{inst2Paid}</span>
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <span
                              onClick={() => openStudentListModal("2nd Payment", 2, "notPaid")}
                              className="px-2.5 py-1 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-lg text-xs font-bold cursor-pointer hover:bg-rose-500/20 transition-colors"
                            >{inst2NotPaid}</span>
                          </td>
                          <td className="px-5 py-3.5 text-right font-extrabold text-slate-900 dark:text-white">₹{inst2Collected.toLocaleString("en-IN")}</td>
                        </tr>
                        <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                          <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">3rd Payment</td>
                          <td className="px-5 py-3.5 text-center text-slate-500 font-semibold">₹{inst3Amt.toLocaleString("en-IN")}</td>
                          <td className="px-5 py-3.5 text-center">
                            <span
                              onClick={() => openStudentListModal("3rd Payment", 3, "paid")}
                              className="px-2.5 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg text-xs font-bold cursor-pointer hover:bg-emerald-500/20 transition-colors"
                            >{inst3Paid}</span>
                          </td>
                          <td className="px-5 py-3.5 text-center">
                            <span
                              onClick={() => openStudentListModal("3rd Payment", 3, "notPaid")}
                              className="px-2.5 py-1 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-lg text-xs font-bold cursor-pointer hover:bg-rose-500/20 transition-colors"
                            >{inst3NotPaid}</span>
                          </td>
                          <td className="px-5 py-3.5 text-right font-extrabold text-slate-900 dark:text-white">₹{inst3Collected.toLocaleString("en-IN")}</td>
                        </tr>
                      </tbody>
                      <tfoot>
                        <tr className="bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-700">
                          <td className="px-5 py-3.5 font-extrabold text-slate-900 dark:text-white" colSpan={2}>Grand Total</td>
                          <td className="px-5 py-3.5 text-center"><span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg text-xs font-bold">{inst1Paid + inst2Paid + inst3Paid}</span></td>
                          <td className="px-5 py-3.5 text-center"><span className="px-2.5 py-1 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-lg text-xs font-bold">{inst1NotPaid + inst2NotPaid + inst3NotPaid}</span></td>
                          <td className="px-5 py-3.5 text-right font-black text-emerald-600 dark:text-emerald-400 text-base">₹{grandCollected.toLocaleString("en-IN")}</td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              );
            })()}

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Collection target share */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex flex-col h-80">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Collection Target Share</h3>
                <div className="relative flex-grow">
                  <Pie data={collectionPieData} options={pieOptions} />
                </div>
              </div>

              {/* Categorized Outflow Share */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex flex-col h-80">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">Categorized Outflow Share</h3>
                <div className="relative flex-grow">
                  {categoriesList.length > 0 ? (
                    <Pie data={categoryPieData} options={pieOptions} />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-slate-455 text-xs font-semibold">
                      No expense categorization records found.
                    </div>
                  )}
                </div>
              </div>

              {/* Monthly Disbursements Outflow Rate */}
              <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex flex-col h-96">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">Disbursement Outflow Trend</h3>
                <p className="text-xs text-slate-400 font-medium mb-4">Visual rate of outflows mapped by month.</p>
                <div className="relative flex-grow">
                  <Line data={trendLineData} options={trendLineOptions} />
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Student Names Modal */}
      {studentListModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 p-6 max-w-md w-full shadow-2xl space-y-4 animate-modal-slide-up">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-extrabold text-slate-900 dark:text-white">{studentListModal.title}</h4>
              <button
                onClick={() => setStudentListModal({ ...studentListModal, isOpen: false })}
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                studentListModal.status === "paid"
                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400"
              }`}>
                {studentListModal.names.length} {studentListModal.status === "paid" ? "Paid" : "Not Paid"}
              </span>
            </div>
            <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
              {studentListModal.names.length > 0 ? (
                studentListModal.names.map((name, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2.5 p-2.5 bg-slate-50 dark:bg-slate-950/40 border border-slate-100/50 dark:border-slate-800/30 rounded-xl"
                  >
                    <span className={`w-2 h-2 rounded-full shrink-0 ${
                      studentListModal.status === "paid" ? "bg-emerald-500" : "bg-rose-500"
                    }`} />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{name}</span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 text-center py-6 font-medium">No students in this category.</p>
              )}
            </div>
            <button
              onClick={() => setStudentListModal({ ...studentListModal, isOpen: false })}
              className="w-full py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl cursor-pointer transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </AdminGuard>
  );
}
