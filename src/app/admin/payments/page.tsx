"use client";

import { useEffect, useState } from "react";
import AdminGuard from "../../../components/AdminGuard";
import {
  getStudentsList,
  getPaymentsList,
  getSettingsConfig,
  getExpensesList,
  updateInstallmentStatus,
  Student,
  Payment,
  Expense,
  IVConfig,
} from "../../../utils/db";
import { useToast } from "../../../context/ToastContext";
import { Search, RefreshCw, AlertCircle, CheckCircle, XCircle, TrendingUp, Wallet, Receipt } from "lucide-react";

export default function AdminPayments() {
  const { showToast } = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [settings, setSettings] = useState<IVConfig | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [togglingId, setTogglingId] = useState<string | null>(null); // To show spinner during toggle

  const fetchData = async () => {
    setLoading(true);
    try {
      const studentList = await getStudentsList();
      const paymentList = await getPaymentsList();
      const settingsConfig = await getSettingsConfig();
      const expenseList = await getExpensesList();
      setStudents(studentList);
      setPayments(paymentList);
      setSettings(settingsConfig);
      setExpenses(expenseList);
    } catch (e: any) {
      console.error(e);
      showToast("Error loading payments matrix.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getInstallmentStatus = (studentId: string, installmentNumber: number): "Payment Done" | "Not Paid" => {
    const match = payments.find(
      (p) => p.studentId === studentId && p.installmentNumber === installmentNumber
    );
    return match ? match.status : "Not Paid";
  };

  const handleToggleStatus = async (studentId: string, studentName: string, installmentNumber: number) => {
    const currentStatus = getInstallmentStatus(studentId, installmentNumber);
    const newStatus = currentStatus === "Payment Done" ? "Not Paid" : "Payment Done";
    const toggleKey = `${studentId}_${installmentNumber}`;

    setTogglingId(toggleKey);
    try {
      await updateInstallmentStatus(studentId, installmentNumber, newStatus);
      showToast(`Updated Installment #${installmentNumber} for ${studentName} to ${newStatus}.`, "success");
      
      // Update local state without full reload for instant response
      setPayments((prev) => {
        const copy = [...prev];
        const matchIdx = copy.findIndex(
          (p) => p.studentId === studentId && p.installmentNumber === installmentNumber
        );
        if (matchIdx !== -1) {
          copy[matchIdx].status = newStatus;
        } else {
          copy.push({
            id: `temp_${Date.now()}`,
            studentId,
            installmentNumber,
            status: newStatus,
          });
        }
        return copy;
      });

      // Recalculate student totals
      setStudents((prevStudents) => {
        return prevStudents.map(student => {
          if (student.id !== studentId) return student;

          let paidAmount = 0;
          const totalFee = student.totalFee || 7500;
          const inst1 = settings?.installment1Amount ?? 1000;
          const inst2 = settings?.installment2Amount ?? 3000;
          const inst3 = settings?.installment3Amount ?? 3500;

          // Compute temporary paid amount
          [1, 2, 3].forEach(inst => {
            const status = inst === installmentNumber ? newStatus : getInstallmentStatus(studentId, inst);
            if (status === "Payment Done") {
              if (inst === 1) paidAmount += inst1;
              else if (inst === 2) paidAmount += inst2;
              else if (inst === 3) paidAmount += inst3;
            }
          });

          return {
            ...student,
            paidAmount,
            pendingAmount: totalFee - paidAmount
          };
        });
      });
      
    } catch (e: any) {
      console.error(e);
      showToast("Failed to toggle payment status.", "error");
    } finally {
      setTogglingId(null);
    }
  };

  const filtered = students.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.rollNumber.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminGuard>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Mark Payments Matrix
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mt-1">
              Toggle installment statuses directly by clicking on status badges.
            </p>
          </div>
          <div>
            <button
              onClick={fetchData}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all shadow-sm cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              Sync Ledger
            </button>
          </div>
        </div>

        {/* Info panel */}
        <div className="flex items-start gap-3 p-4 bg-blue-500/10 border border-blue-500/10 rounded-2xl max-w-4xl text-xs font-semibold text-blue-600 dark:text-blue-400">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold">Coordination Financial Settings:</p>
            <p className="font-medium text-slate-500 leading-relaxed">
              Installment amounts are configured at: <strong>1st Payment = ₹{(settings?.installment1Amount ?? 1000).toLocaleString()}</strong>, <strong>2nd Payment = ₹{(settings?.installment2Amount ?? 3000).toLocaleString()}</strong>, and <strong>3rd Payment = ₹{(settings?.installment3Amount ?? 3500).toLocaleString()}</strong>. Total paid and pending amounts will recalculate automatically.
            </p>
          </div>
        </div>

        {/* Class Financial Metrics Banner */}
        {(() => {
          // Always compute Total Class Paid from actual student payments so it syncs with toggles
          const totalClassPaid = students.reduce((acc, s) => acc + (s.paidAmount || 0), 0);

          const totalExpense = settings?.overrideTotalExpenses != null
            ? settings.overrideTotalExpenses
            : expenses.reduce((acc, e) => acc + e.amount, 0);

          const netBalance = totalClassPaid - totalExpense;

          return (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {/* Total Class Paid */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Class Paid</span>
                  <div className="p-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-4">
                  <h3 className="text-2xl font-black text-slate-950 dark:text-white">
                    ₹{totalClassPaid.toLocaleString("en-IN")}
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-1 font-medium">
                    Synced with student payments
                  </p>
                </div>
              </div>

              {/* Total Expenses */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Expenses</span>
                  <div className="p-2 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-xl">
                    <Receipt className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-4">
                  <h3 className="text-2xl font-black text-slate-950 dark:text-white">
                    ₹{totalExpense.toLocaleString("en-IN")}
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-1 font-medium">
                    {settings?.overrideTotalExpenses != null ? "Coordinator Override Active" : "Aggregate outflows"}
                  </p>
                </div>
              </div>

              {/* Current Balance */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Net Balance</span>
                  <div className="p-2 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl">
                    <Wallet className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-4">
                  <h3 className={`text-2xl font-black ${netBalance >= 0 ? "text-slate-950 dark:text-white" : "text-rose-500"}`}>
                    ₹{netBalance.toLocaleString("en-IN")}
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-1 font-medium">
                    Synced with student payments
                  </p>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search roll number or name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl focus:border-blue-500 outline-none text-slate-900 dark:text-white transition-all shadow-sm"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center min-h-[40vh]">
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-400 font-medium text-sm">Syncing ledger records...</p>
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/85 rounded-3xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 text-slate-400 font-bold border-b border-slate-100 dark:border-slate-800/60 uppercase tracking-wider text-xs">
                    <th className="px-6 py-4 w-28">Roll</th>
                    <th className="px-6 py-4">Name</th>
                    <th className="px-6 py-4 text-center w-40">1st Payment (₹{(settings?.installment1Amount ?? 1000).toLocaleString()})</th>
                    <th className="px-6 py-4 text-center w-40">2nd Payment (₹{(settings?.installment2Amount ?? 3000).toLocaleString()})</th>
                    <th className="px-6 py-4 text-center w-40">3rd Payment (₹{(settings?.installment3Amount ?? 3500).toLocaleString()})</th>
                    <th className="px-6 py-4 text-right w-36">Total Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40 text-slate-700 dark:text-slate-200">
                  {filtered.length > 0 ? (
                    filtered.map((s) => {
                      const pay1 = getInstallmentStatus(s.id, 1);
                      const pay2 = getInstallmentStatus(s.id, 2);
                      const pay3 = getInstallmentStatus(s.id, 3);

                      return (
                        <tr key={s.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                          <td className="px-6 py-4 font-bold text-slate-950 dark:text-white">{s.rollNumber}</td>
                          <td className="px-6 py-4 font-bold text-slate-800 dark:text-slate-200">{s.name}</td>
                          
                          {/* Installment 1 Toggle */}
                          <td className="px-6 py-4 text-center">
                            <button
                              disabled={togglingId !== null}
                              onClick={() => handleToggleStatus(s.id, s.name, 1)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all hover:scale-105 active:scale-95 disabled:opacity-50 inline-flex items-center gap-1
                                ${
                                  pay1 === "Payment Done"
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                    : "bg-rose-500/10 text-rose-600 dark:text-rose-455"
                                }`}
                            >
                              {togglingId === `${s.id}_1` ? (
                                <div className="w-3 h-3 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
                              ) : pay1 === "Payment Done" ? (
                                <>
                                  <CheckCircle className="w-3.5 h-3.5" />
                                  🟢 Paid
                                </>
                              ) : (
                                <>
                                  <XCircle className="w-3.5 h-3.5" />
                                  🔴 Not Paid
                                </>
                              )}
                            </button>
                          </td>

                          {/* Installment 2 Toggle */}
                          <td className="px-6 py-4 text-center">
                            <button
                              disabled={togglingId !== null}
                              onClick={() => handleToggleStatus(s.id, s.name, 2)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all hover:scale-105 active:scale-95 disabled:opacity-50 inline-flex items-center gap-1
                                ${
                                  pay2 === "Payment Done"
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                    : "bg-rose-500/10 text-rose-600 dark:text-rose-455"
                                }`}
                            >
                              {togglingId === `${s.id}_2` ? (
                                <div className="w-3 h-3 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
                              ) : pay2 === "Payment Done" ? (
                                <>
                                  <CheckCircle className="w-3.5 h-3.5" />
                                  🟢 Paid
                                </>
                              ) : (
                                <>
                                  <XCircle className="w-3.5 h-3.5" />
                                  🔴 Not Paid
                                </>
                              )}
                            </button>
                          </td>

                          {/* Installment 3 Toggle */}
                          <td className="px-6 py-4 text-center">
                            <button
                              disabled={togglingId !== null}
                              onClick={() => handleToggleStatus(s.id, s.name, 3)}
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all hover:scale-105 active:scale-95 disabled:opacity-50 inline-flex items-center gap-1
                                ${
                                  pay3 === "Payment Done"
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                    : "bg-rose-500/10 text-rose-600 dark:text-rose-455"
                                }`}
                            >
                              {togglingId === `${s.id}_3` ? (
                                <div className="w-3 h-3 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
                              ) : pay3 === "Payment Done" ? (
                                <>
                                  <CheckCircle className="w-3.5 h-3.5" />
                                  🟢 Paid
                                </>
                              ) : (
                                <>
                                  <XCircle className="w-3.5 h-3.5" />
                                  🔴 Not Paid
                                </>
                              )}
                            </button>
                          </td>

                          <td className="px-6 py-4 text-right font-extrabold text-slate-900 dark:text-white">
                            ₹{s.paidAmount.toLocaleString()}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-16 text-center text-slate-400 font-medium">
                        No students found matching your query.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminGuard>
  );
}
