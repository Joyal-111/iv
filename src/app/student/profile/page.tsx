"use client";

import { useEffect, useState } from "react";
import StudentGuard from "../../../components/StudentGuard";
import { useAuth } from "../../../context/AuthContext";
import { getStudentsList, getPaymentsList, getSettingsConfig, Payment, IVConfig } from "../../../utils/db";
import { useToast } from "../../../context/ToastContext";
import {
  User,
  Phone,
  BookOpen,
  CreditCard,
  Printer,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

type MappedPayment = {
  id: string;
  amount: number;
  method: string;
  remarks: string;
  paymentDate: string;
};

export default function StudentProfile() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [payments, setPayments] = useState<MappedPayment[]>([]);
  const [dbStudent, setDbStudent] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  const student = user && user.userType === "student" ? user : null;

  const fetchPayments = async () => {
    if (!student) return;
    setLoading(true);
    try {
      const studentsList = await getStudentsList();
      const currentStudent = studentsList.find(s => s.id === student.id);
      if (currentStudent) {
        setDbStudent(currentStudent);
      }

      const allPayments = await getPaymentsList();
      const config = await getSettingsConfig();
      const studentPayments = allPayments.filter(p => p.studentId === student.id);

      const list: MappedPayment[] = [];
      studentPayments.forEach(p => {
        if (p.status === "Payment Done") {
          let amt = config.installment1Amount || 1000;
          if (p.installmentNumber === 2) amt = config.installment2Amount || 3000;
          if (p.installmentNumber === 3) amt = config.installment3Amount || 3500;
          list.push({
            id: p.id,
            amount: amt,
            method: "UPI",
            remarks: `Installment #${p.installmentNumber}`,
            paymentDate: "Verified",
          });
        }
      });

      setPayments(list);
    } catch (e: any) {
      console.error(e);
      showToast("Error retrieving payment statement.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, [student?.id]);

  if (!student) return null;

  const handlePrint = () => {
    window.print();
  };

  const activeStudent = dbStudent || student;
  const paidAmount = activeStudent.paidAmount || 0;
  const totalFee = activeStudent.totalFee || 0;
  const pendingAmount = activeStudent.pendingAmount || 0;
  const paidPercent = totalFee > 0 ? (paidAmount / totalFee) * 100 : 0;
  const isFullyPaid = paidAmount >= totalFee && totalFee > 0;

  return (
    <StudentGuard>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-slide-in print:py-0 print:max-w-full">
        {/* Print Header banner */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Student Profile
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mt-1">
              Your registered details and verified payment statements.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={fetchPayments}
              className="p-2.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
              title="Refresh ledger"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-850 rounded-xl transition-all shadow-sm cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print Receipt
            </button>
          </div>
        </div>

        {/* Profile Card */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Details */}
          <div className="md:col-span-1 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm space-y-6">
            <div className="flex flex-col items-center text-center space-y-3">
              <div className="w-20 h-20 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-full flex items-center justify-center font-extrabold text-2xl shadow-inner border border-blue-500/10">
                {student.name.charAt(0)}
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-slate-950 dark:text-white">{student.name}</h3>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mt-0.5">Roll No: {student.rollNumber}</p>
              </div>
            </div>

            <div className="space-y-4 pt-4 border-t border-slate-50 dark:border-slate-800/60 text-sm font-semibold text-slate-600 dark:text-slate-350">
              <div className="flex items-center gap-3">
                <BookOpen className="w-4 h-4 text-slate-400 shrink-0" />
                <div className="text-xs font-medium">
                  <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Department</p>
                  <p className="mt-0.5">{student.department || "Computer Science"}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Ledger Status card */}
          <div className="md:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col justify-between">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-blue-600" />
                  Ledger Statement
                </h3>
                {isFullyPaid ? (
                  <span className="flex items-center gap-1 px-3 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold rounded-full border border-emerald-500/20">
                    <ShieldCheck className="w-4 h-4" />
                    Fully Settled
                  </span>
                ) : (
                  <span className="flex items-center gap-1 px-3 py-1 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs font-bold rounded-full border border-amber-500/20">
                    <AlertTriangle className="w-4 h-4" />
                    Outstanding Dues
                  </span>
                )}
              </div>

              {/* Progress metrics */}
              <div className="grid grid-cols-3 gap-4 py-4 bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-slate-100/50 dark:border-slate-800/50 text-center">
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Total Fee</p>
                  <h4 className="text-base font-extrabold text-slate-800 dark:text-slate-100 mt-1">₹{totalFee.toLocaleString()}</h4>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Paid Amount</p>
                  <h4 className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">₹{paidAmount.toLocaleString()}</h4>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Pending Dues</p>
                  <h4 className="text-base font-extrabold text-rose-500 mt-1">₹{pendingAmount.toLocaleString()}</h4>
                </div>
              </div>

              {/* Progress bar */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-semibold text-slate-400">
                  <span>Settlement progress</span>
                  <span>{paidPercent.toFixed(0)}% Paid</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                  <div
                    className="bg-emerald-500 h-full rounded-full transition-all duration-300"
                    style={{ width: `${paidPercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Print receipt footer */}
            <p className="text-[10px] text-slate-400 mt-6 font-semibold leading-relaxed print:block hidden">
              Disclaimer: This ledger receipt serves as a verified confirmation of installment settlement. Generated from the Goa IV 2026 Finance Management Portal.
            </p>
          </div>
        </div>

        {/* Mapped Payments statements lists */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
          <h3 className="font-bold text-slate-950 dark:text-white text-base">Installments Audit History</h3>
          <div className="border border-slate-100 dark:border-slate-800/60 rounded-2xl overflow-hidden">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-950 text-slate-400 font-bold text-xs uppercase tracking-wider border-b border-slate-100 dark:border-slate-800/60">
                  <th className="px-5 py-3">Reference / Remarks</th>
                  <th className="px-5 py-3">Audit Date</th>
                  <th className="px-5 py-3 text-right">Settled Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40 text-slate-700 dark:text-slate-200">
                {payments.length > 0 ? (
                  payments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-5 py-3.5 font-bold text-slate-950 dark:text-white">{p.remarks}</td>
                      <td className="px-5 py-3.5 font-semibold text-slate-500">{p.paymentDate}</td>
                      <td className="px-5 py-3.5 text-right font-extrabold text-emerald-600 dark:text-emerald-450">
                        ₹{p.amount.toLocaleString()}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className="py-12 text-center text-slate-455 font-medium">
                      No installment payments verified yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </StudentGuard>
  );
}
