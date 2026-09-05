"use client";

import { useEffect, useState } from "react";
import AdminGuard from "../../../components/AdminGuard";
import { useToast } from "../../../context/ToastContext";
import Modal from "../../../components/Modal";
import {
  getStudentsList,
  getExpensesList,
  getAnnouncementsList,
  getPaymentsList,
  updateStudentProfile,
  deleteStudentProfile,
  updateInstallmentStatus,
  addExpenseItem,
  updateExpenseItem,
  deleteExpenseItem,
  addAnnouncementItem,
  deleteAnnouncementItem,
  getSettingsConfig,
  updateSettingsConfig,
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
  Plus,
  Edit,
  Trash2,
  Calendar,
  CreditCard,
  Eye,
  User,
  CheckCircle2,
  XCircle,
  Users,
} from "lucide-react";

export default function AdminDashboard() {
  const { showToast } = useToast();

  // Data lists
  const [students, setStudents] = useState<Student[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  // Selected Student for editing and personal payment view
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // States
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Modals state
  const [isEditStudentOpen, setIsEditStudentOpen] = useState(false);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isEditExpenseOpen, setIsEditExpenseOpen] = useState(false);
  const [isAddAnnouncementOpen, setIsAddAnnouncementOpen] = useState(false);

  // Edit Student Form Fields
  const [editName, setEditName] = useState("");
  const [editDept, setEditDept] = useState("Computer Science");
  const [editPhone, setEditPhone] = useState("");
  const [editTotalFee, setEditTotalFee] = useState(7500);
  const [editPaidAmount, setEditPaidAmount] = useState(0);
  const [editPendingAmount, setEditPendingAmount] = useState(0);

  // Settings & Overrides Form Fields
  const [settings, setSettings] = useState<IVConfig | null>(null);
  const [isEditOverridesOpen, setIsEditOverridesOpen] = useState(false);
  const [overridePaidChecked, setOverridePaidChecked] = useState(false);
  const [overridePaidVal, setOverridePaidVal] = useState<number | "">("");
  const [overrideExpensesChecked, setOverrideExpensesChecked] = useState(false);
  const [overrideExpensesVal, setOverrideExpensesVal] = useState<number | "">("");
  const [overrideBalanceChecked, setOverrideBalanceChecked] = useState(false);
  const [overrideBalanceVal, setOverrideBalanceVal] = useState<number | "">("");

  // Expense Form Fields
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [expTitle, setExpTitle] = useState("");
  const [expCategory, setExpCategory] = useState("Train");
  const [expAmount, setExpAmount] = useState(0);
  const [expDate, setExpDate] = useState("");
  const [expBillLink, setExpBillLink] = useState("");

  // Announcement Form Fields
  const [annTitle, setAnnTitle] = useState("");
  const [annContent, setAnnContent] = useState("");

  // Fetch all dashboard data
  const fetchDashboardData = async (shouldSelectDefault = false) => {
    setLoading(true);
    try {
      const studentList = await getStudentsList();
      const expenseList = await getExpensesList();
      const announcementList = await getAnnouncementsList();
      const paymentList = await getPaymentsList();
      const settingsData = await getSettingsConfig();

      setStudents(studentList);
      setExpenses(expenseList);
      setAnnouncements(announcementList);
      setPayments(paymentList);
      setSettings(settingsData);

      // Default select the first student or maintain selection
      if (studentList.length > 0) {
        if (shouldSelectDefault || !selectedStudent) {
          setSelectedStudent(studentList[0]);
        } else {
          const currentSelected = studentList.find(s => s.id === selectedStudent.id);
          setSelectedStudent(currentSelected || studentList[0]);
        }
      } else {
        setSelectedStudent(null);
      }
    } catch (e: any) {
      console.error(e);
      showToast("Failed to fetch dashboard records.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData(true);
  }, []);

  // Sync / Refresh handler
  const handleSync = () => {
    fetchDashboardData(false);
    showToast("Dashboard synchronized successfully.", "success");
  };

  // Student Profile Select Handler
  const handleStudentChange = (roll: string) => {
    const found = students.find((s) => s.rollNumber === roll);
    if (found) {
      setSelectedStudent(found);
    }
  };

  // Toggle Installment Payment Status
  const handleTogglePayment = async (installmentNumber: number, currentStatus: string) => {
    if (!selectedStudent) return;
    const newStatus = currentStatus === "Payment Done" ? "Not Paid" : "Payment Done";

    try {
      await updateInstallmentStatus(selectedStudent.id, installmentNumber, newStatus);
      showToast(`Installment #${installmentNumber} updated successfully.`, "success");
      await fetchDashboardData(false);
    } catch (e: any) {
      showToast("Failed to update installment status.", "error");
    }
  };

  // Open Edit Student Modal
  const openEditStudent = () => {
    if (!selectedStudent) return;
    setEditName(selectedStudent.name);
    setEditDept(selectedStudent.department || "Computer Science");
    setEditPhone(selectedStudent.phone || "");
    setEditTotalFee(selectedStudent.totalFee || 7500);
    setEditPaidAmount(selectedStudent.paidAmount || 0);
    setEditPendingAmount(selectedStudent.pendingAmount || 0);
    setIsEditStudentOpen(true);
  };

  // Save Student Profile Changes
  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    if (!editName.trim()) {
      showToast("Student Name is required.", "error");
      return;
    }

    setSaving(true);
    try {
      await updateStudentProfile(
        selectedStudent.id,
        selectedStudent.rollNumber,
        editName.trim(),
        editDept.trim(),
        editPhone.trim(),
        Number(editTotalFee),
        Number(editPaidAmount),
        Number(editPendingAmount)
      );
      showToast("Student profile updated successfully.", "success");
      setIsEditStudentOpen(false);
      await fetchDashboardData(false);
    } catch (err: any) {
      showToast(err.message || "Failed to update profile.", "error");
    } finally {
      setSaving(false);
    }
  };

  // Delete Student Profile
  const handleDeleteStudent = async () => {
    if (!selectedStudent) return;
    if (!confirm(`Are you sure you want to delete ${selectedStudent.name}? All payment history will be permanently wiped.`)) return;

    try {
      await deleteStudentProfile(selectedStudent.id);
      showToast("Student profile deleted successfully.", "success");
      await fetchDashboardData(true);
    } catch (e: any) {
      showToast("Failed to delete student.", "error");
    }
  };

  // Add Expense Handler
  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expTitle.trim() || expAmount <= 0 || !expDate) {
      showToast("Please fill all required fields correctly.", "error");
      return;
    }

    setSaving(true);
    try {
      await addExpenseItem(
        expTitle.trim(),
        expCategory,
        Number(expAmount),
        expDate,
        expBillLink.trim()
      );
      showToast("Expense logged successfully.", "success");
      setIsAddExpenseOpen(false);
      // Reset fields
      setExpTitle("");
      setExpCategory("Train");
      setExpAmount(0);
      setExpDate("");
      setExpBillLink("");
      await fetchDashboardData(false);
    } catch (e: any) {
      showToast("Failed to log expense.", "error");
    } finally {
      setSaving(false);
    }
  };

  // Edit Expense Trigger
  const openEditExpense = (expense: Expense) => {
    setEditingExpenseId(expense.id);
    setExpTitle(expense.title);
    setExpCategory(expense.category);
    setExpAmount(expense.amount);
    setExpDate(expense.expenseDate);
    setExpBillLink(expense.billLink || "");
    setIsEditExpenseOpen(true);
  };

  // Save Expense Changes
  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExpenseId) return;
    if (!expTitle.trim() || expAmount <= 0 || !expDate) {
      showToast("Please fill all required fields correctly.", "error");
      return;
    }

    setSaving(true);
    try {
      await updateExpenseItem(
        editingExpenseId,
        expTitle.trim(),
        expCategory,
        Number(expAmount),
        expDate,
        expBillLink.trim()
      );
      showToast("Expense updated successfully.", "success");
      setIsEditExpenseOpen(false);
      setEditingExpenseId(null);
      await fetchDashboardData(false);
    } catch (e: any) {
      showToast("Failed to update expense.", "error");
    } finally {
      setSaving(false);
    }
  };

  // Delete Expense Handler
  const handleDeleteExpense = async (id: string) => {
    if (!confirm("Are you sure you want to delete this expense record?")) return;
    try {
      await deleteExpenseItem(id);
      showToast("Expense record removed.", "success");
      await fetchDashboardData(false);
    } catch (e: any) {
      showToast("Failed to delete expense.", "error");
    }
  };

  // Add Announcement Handler
  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle.trim() || !annContent.trim()) {
      showToast("Title and Description are required.", "error");
      return;
    }

    setSaving(true);
    try {
      await addAnnouncementItem(annTitle.trim(), annContent.trim());
      showToast("Announcement published successfully.", "success");
      setIsAddAnnouncementOpen(false);
      setAnnTitle("");
      setAnnContent("");
      await fetchDashboardData(false);
    } catch (e: any) {
      showToast("Failed to publish update.", "error");
    } finally {
      setSaving(false);
    }
  };

  // Delete Announcement Handler
  const handleDeleteAnnouncement = async (id: string) => {
    if (!confirm("Are you sure you want to delete this announcement?")) return;
    try {
      await deleteAnnouncementItem(id);
      showToast("Announcement deleted.", "success");
      await fetchDashboardData(false);
    } catch (e: any) {
      showToast("Failed to delete announcement.", "error");
    }
  };

  // Aggregated financials (respecting overrides if set)
  const totalClassPaid = settings?.overrideTotalPaid !== null && settings?.overrideTotalPaid !== undefined
    ? settings.overrideTotalPaid
    : students.reduce((sum, s) => sum + s.paidAmount, 0);

  const totalExpense = settings?.overrideTotalExpenses !== null && settings?.overrideTotalExpenses !== undefined
    ? settings.overrideTotalExpenses
    : expenses.reduce((sum, e) => sum + e.amount, 0);

  const netBalance = settings?.overrideNetBalance !== null && settings?.overrideNetBalance !== undefined
    ? settings.overrideNetBalance
    : totalClassPaid - totalExpense;

  // Retrieve installment status helper
  const getInstallmentStatus = (studentId: string, installmentNumber: number): "Payment Done" | "Not Paid" => {
    const match = payments.find(
      (p) => p.studentId === studentId && p.installmentNumber === installmentNumber
    );
    return match ? match.status : "Not Paid";
  };

  const handleSaveOverrides = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    
    setSaving(true);
    try {
      const finalPaid = overridePaidChecked && overridePaidVal !== "" ? Number(overridePaidVal) : null;
      const finalExpenses = overrideExpensesChecked && overrideExpensesVal !== "" ? Number(overrideExpensesVal) : null;
      const finalBalance = overrideBalanceChecked && overrideBalanceVal !== "" ? Number(overrideBalanceVal) : null;
      
      await updateSettingsConfig(
        settings.ivDate,
        settings.expectedAmount,
        finalPaid,
        finalExpenses,
        finalBalance
      );
      showToast("Class metric overrides updated successfully.", "success");
      setIsEditOverridesOpen(false);
      await fetchDashboardData(false);
    } catch (err: any) {
      showToast("Failed to update metric overrides.", "error");
    } finally {
      setSaving(false);
    }
  };

  const openEditOverrides = () => {
    if (!settings) return;
    setOverridePaidChecked(settings.overrideTotalPaid !== null && settings.overrideTotalPaid !== undefined);
    setOverridePaidVal(settings.overrideTotalPaid != null ? settings.overrideTotalPaid : "");
    
    setOverrideExpensesChecked(settings.overrideTotalExpenses !== null && settings.overrideTotalExpenses !== undefined);
    setOverrideExpensesVal(settings.overrideTotalExpenses != null ? settings.overrideTotalExpenses : "");
    
    setOverrideBalanceChecked(settings.overrideNetBalance !== null && settings.overrideNetBalance !== undefined);
    setOverrideBalanceVal(settings.overrideNetBalance != null ? settings.overrideNetBalance : "");
    
    setIsEditOverridesOpen(true);
  };

  return (
    <AdminGuard>
      <>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-slide-in">
        
        {/* Welcome Section / Student Selector Dropdown */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-700 text-white rounded-3xl p-6 sm:p-8 shadow-2xl">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Admin Control Center
            </h1>
            <p className="text-blue-100 text-sm font-medium">
              Goa Industrial Visit 2026 Financial Auditing. Select a student profile to inspect and edit details.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Student Dropdown Selector */}
            <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-xl px-3 py-2 shrink-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-100 shrink-0">Inspecting:</span>
              <select
                value={selectedStudent?.rollNumber || ""}
                onChange={(e) => handleStudentChange(e.target.value)}
                className="bg-transparent text-white font-bold text-xs outline-none cursor-pointer border-none p-0 pr-6 shrink-0"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.rollNumber} className="text-slate-900 font-medium">
                    Roll {s.rollNumber} - {s.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={handleSync}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider bg-white/10 hover:bg-white/20 active:bg-white/30 border border-white/20 rounded-xl transition-all justify-center cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Sync Ledger
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center min-h-[40vh]">
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-400 font-medium text-sm">Syncing system ledger...</p>
            </div>
          </div>
        ) : (
          <>
            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Left Column: Selected Student's Profile Details & Installments */}
              {selectedStudent ? (
                <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex flex-col justify-between space-y-6">
                  <div>
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/50 pb-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-blue-500/10 text-blue-600 rounded-2xl">
                          <User className="w-6 h-6" />
                        </div>
                        <div>
                          <h3 className="text-base font-extrabold text-slate-950 dark:text-white">
                            {selectedStudent.name}
                          </h3>
                          <p className="text-xs text-slate-400 font-medium mt-0.5">
                            Roll #{selectedStudent.rollNumber}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={openEditStudent}
                          className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700/80 dark:text-slate-200 rounded-xl cursor-pointer transition-colors"
                          title="Edit Student Info"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={handleDeleteStudent}
                          className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 dark:text-rose-400 rounded-xl cursor-pointer transition-colors"
                          title="Delete Student"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                     {/* Financial details breakdown - computed from payment statuses */}
                    {(() => {
                      const inst1 = settings?.installment1Amount ?? 1000;
                      const inst2 = settings?.installment2Amount ?? 3000;
                      const inst3 = settings?.installment3Amount ?? 3500;
                      const pay1 = getInstallmentStatus(selectedStudent.id, 1);
                      const pay2 = getInstallmentStatus(selectedStudent.id, 2);
                      const pay3 = getInstallmentStatus(selectedStudent.id, 3);
                      const computedPaid =
                        (pay1 === "Payment Done" ? inst1 : 0) +
                        (pay2 === "Payment Done" ? inst2 : 0) +
                        (pay3 === "Payment Done" ? inst3 : 0);
                      const totalFee = selectedStudent.totalFee || (inst1 + inst2 + inst3);
                      const computedPending = totalFee - computedPaid;

                      return (
                        <div className="grid grid-cols-3 gap-3 py-5 text-center">
                          <div
                            onClick={openEditStudent}
                            className="p-2.5 bg-slate-50 dark:bg-slate-950/50 border border-slate-100/50 dark:border-slate-800/40 rounded-xl cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800/40 transition-colors"
                            title="Click to edit Total Fee"
                          >
                            <p className="text-[9px] font-bold text-slate-400 uppercase">Total Fee</p>
                            <p className="text-xs font-bold text-slate-900 dark:text-white mt-1">₹{totalFee.toLocaleString("en-IN")}</p>
                          </div>
                          <div
                            className="p-2.5 bg-emerald-500/5 border border-emerald-500/10 rounded-xl"
                          >
                            <p className="text-[9px] font-bold text-slate-400 uppercase">Total Paid</p>
                            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-1">₹{computedPaid.toLocaleString("en-IN")}</p>
                          </div>
                          <div
                            className="p-2.5 bg-amber-500/5 border border-amber-500/10 rounded-xl"
                          >
                            <p className="text-[9px] font-bold text-slate-400 uppercase">Pending</p>
                            <p className="text-xs font-bold text-amber-600 dark:text-amber-400 mt-1">₹{computedPending.toLocaleString("en-IN")}</p>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Installments toggles */}
                    <div className="space-y-3.5">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                        Installments Audit Toggles
                      </h4>
                      <div className="space-y-2.5">
                        {/* Installment 1 */}
                        {(() => {
                          const status = getInstallmentStatus(selectedStudent.id, 1);
                          const inst1 = settings?.installment1Amount || 1000;
                          return (
                            <div className="p-3 bg-slate-50 dark:bg-slate-950/30 border border-slate-100/50 dark:border-slate-800/20 rounded-2xl flex items-center justify-between gap-4">
                              <div>
                                <p className="text-xs font-bold text-slate-950 dark:text-white">Installment #1</p>
                                <p className="text-[10px] text-slate-400 mt-0.5 font-medium">Amount: ₹{inst1.toLocaleString("en-IN")}</p>
                              </div>
                              <button
                                onClick={() => handleTogglePayment(1, status)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-1
                                  ${status === "Payment Done"
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20"
                                    : "bg-rose-500/10 text-rose-600 hover:bg-rose-500/20"
                                  }`}
                              >
                                {status === "Payment Done" ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                                <span>{status === "Payment Done" ? "Done" : "Not Paid"}</span>
                              </button>
                            </div>
                          );
                        })()}

                        {/* Installment 2 */}
                        {(() => {
                          const status = getInstallmentStatus(selectedStudent.id, 2);
                          const inst2 = settings?.installment2Amount || 3000;
                          return (
                            <div className="p-3 bg-slate-50 dark:bg-slate-950/30 border border-slate-100/50 dark:border-slate-800/20 rounded-2xl flex items-center justify-between gap-4">
                              <div>
                                <p className="text-xs font-bold text-slate-950 dark:text-white">Installment #2</p>
                                <p className="text-[10px] text-slate-400 mt-0.5 font-medium">Amount: ₹{inst2.toLocaleString("en-IN")}</p>
                              </div>
                              <button
                                onClick={() => handleTogglePayment(2, status)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-1
                                  ${status === "Payment Done"
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20"
                                    : "bg-rose-500/10 text-rose-600 hover:bg-rose-500/20"
                                  }`}
                              >
                                {status === "Payment Done" ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                                <span>{status === "Payment Done" ? "Done" : "Not Paid"}</span>
                              </button>
                            </div>
                          );
                        })()}

                        {/* Installment 3 */}
                        {(() => {
                          const status = getInstallmentStatus(selectedStudent.id, 3);
                          const inst3 = settings?.installment3Amount || 3500;
                          return (
                            <div className="p-3 bg-slate-50 dark:bg-slate-950/30 border border-slate-100/50 dark:border-slate-800/20 rounded-2xl flex items-center justify-between gap-4">
                              <div>
                                <p className="text-xs font-bold text-slate-950 dark:text-white">Installment #3</p>
                                <p className="text-[10px] text-slate-400 mt-0.5 font-medium">Amount: ₹{inst3.toLocaleString("en-IN")}</p>
                              </div>
                              <button
                                onClick={() => handleTogglePayment(3, status)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-1
                                  ${status === "Payment Done"
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20"
                                    : "bg-rose-500/10 text-rose-600 hover:bg-rose-500/20"
                                  }`}
                              >
                                {status === "Payment Done" ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                                <span>{status === "Payment Done" ? "Done" : "Not Paid"}</span>
                              </button>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  </div>


                </div>
              ) : (
                <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex items-center justify-center min-h-[300px]">
                  <p className="text-slate-400 text-sm font-medium">No students registered yet.</p>
                </div>
              )}

              {/* Middle Column: Campaign Financial Stats & Recent Payments Feed */}
              <div className="lg:col-span-2 flex flex-col space-y-6">
                {/* Class Financial Metrics Header */}
                <div className="flex justify-between items-center mb-1 bg-white dark:bg-slate-900 border border-slate-100/50 dark:border-slate-800/50 p-4 rounded-2xl shadow-sm">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    Class Financial Metrics
                  </h3>
                  <button
                    onClick={openEditOverrides}
                    className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    Override Metrics
                  </button>
                </div>
                
                {/* Total Stats Banner */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {/* Overall Trip Budget */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Overall Trip Budget</span>
                      <div className="p-2 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-xl">
                        <Wallet className="w-4 h-4" />
                      </div>
                    </div>
                    <div className="mt-4">
                      <h3 className="text-2xl font-black text-slate-950 dark:text-white">
                        ₹{(settings?.expectedAmount || 457500).toLocaleString("en-IN")}
                      </h3>
                      <p className="text-[10px] text-slate-400 mt-1 font-medium">
                        ₹{((settings?.expectedAmount || 457500) / (students.length || 1)).toLocaleString("en-IN", {maximumFractionDigits: 0})} / head × {students.length} students
                      </p>
                    </div>
                  </div>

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
                      <p className="text-[10px] text-slate-400 mt-1 font-medium">Aggregate collections</p>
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
                      <p className="text-[10px] text-slate-400 mt-1 font-medium">Aggregate outflows</p>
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
                      <p className="text-[10px] text-slate-400 mt-1 font-medium">Funds in coordinator hand</p>
                    </div>
                  </div>
                </div>

                {/* Installment Payment Summary Table */}
                {(() => {
                  const inst1Amt = settings?.installment1Amount ?? 1000;
                  const inst2Amt = settings?.installment2Amount ?? 3000;
                  const inst3Amt = settings?.installment3Amount ?? 3500;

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
                      <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
                        Installment Payment Summary
                      </h3>
                      <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800/50">
                        <table className="w-full text-sm text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 dark:bg-slate-950 text-slate-400 font-bold border-b border-slate-100 dark:border-slate-800/60 uppercase tracking-wider text-xs">
                              <th className="px-5 py-3.5">Installment</th>
                              <th className="px-5 py-3.5 text-center">Amount</th>
                              <th className="px-5 py-3.5 text-center">
                                <span className="text-emerald-500">Paid</span>
                              </th>
                              <th className="px-5 py-3.5 text-center">
                                <span className="text-rose-500">Not Paid</span>
                              </th>
                              <th className="px-5 py-3.5 text-right">Total Collected</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
                            <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                              <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">1st Payment</td>
                              <td className="px-5 py-3.5 text-center text-slate-500 font-semibold">₹{inst1Amt.toLocaleString("en-IN")}</td>
                              <td className="px-5 py-3.5 text-center">
                                <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg text-xs font-bold">{inst1Paid}</span>
                              </td>
                              <td className="px-5 py-3.5 text-center">
                                <span className="px-2.5 py-1 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-lg text-xs font-bold">{inst1NotPaid}</span>
                              </td>
                              <td className="px-5 py-3.5 text-right font-extrabold text-slate-900 dark:text-white">₹{inst1Collected.toLocaleString("en-IN")}</td>
                            </tr>
                            <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                              <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">2nd Payment</td>
                              <td className="px-5 py-3.5 text-center text-slate-500 font-semibold">₹{inst2Amt.toLocaleString("en-IN")}</td>
                              <td className="px-5 py-3.5 text-center">
                                <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg text-xs font-bold">{inst2Paid}</span>
                              </td>
                              <td className="px-5 py-3.5 text-center">
                                <span className="px-2.5 py-1 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-lg text-xs font-bold">{inst2NotPaid}</span>
                              </td>
                              <td className="px-5 py-3.5 text-right font-extrabold text-slate-900 dark:text-white">₹{inst2Collected.toLocaleString("en-IN")}</td>
                            </tr>
                            <tr className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                              <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">3rd Payment</td>
                              <td className="px-5 py-3.5 text-center text-slate-500 font-semibold">₹{inst3Amt.toLocaleString("en-IN")}</td>
                              <td className="px-5 py-3.5 text-center">
                                <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg text-xs font-bold">{inst3Paid}</span>
                              </td>
                              <td className="px-5 py-3.5 text-center">
                                <span className="px-2.5 py-1 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-lg text-xs font-bold">{inst3NotPaid}</span>
                              </td>
                              <td className="px-5 py-3.5 text-right font-extrabold text-slate-900 dark:text-white">₹{inst3Collected.toLocaleString("en-IN")}</td>
                            </tr>
                          </tbody>
                          <tfoot>
                            <tr className="bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-700">
                              <td className="px-5 py-3.5 font-extrabold text-slate-900 dark:text-white" colSpan={2}>Grand Total</td>
                              <td className="px-5 py-3.5 text-center">
                                <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-lg text-xs font-bold">{inst1Paid + inst2Paid + inst3Paid}</span>
                              </td>
                              <td className="px-5 py-3.5 text-center">
                                <span className="px-2.5 py-1 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-lg text-xs font-bold">{inst1NotPaid + inst2NotPaid + inst3NotPaid}</span>
                              </td>
                              <td className="px-5 py-3.5 text-right font-black text-emerald-600 dark:text-emerald-400 text-base">₹{grandCollected.toLocaleString("en-IN")}</td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                    </div>
                  );
                })()}

                {/* Recent Payments Feed */}
                <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex-grow flex flex-col justify-between">
                  <div>
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
                      Real-time Payments Ledger
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[190px] overflow-y-auto pr-1">
                      {students.map((s) => {
                        const pay1 = getInstallmentStatus(s.id, 1);
                        const pay2 = getInstallmentStatus(s.id, 2);
                        const pay3 = getInstallmentStatus(s.id, 3);
                        return (
                          <div
                            key={s.id}
                            className="p-3 bg-slate-50 dark:bg-slate-950/40 border border-slate-100/50 dark:border-slate-800/30 rounded-2xl flex items-center justify-between text-xs"
                          >
                            <div className="space-y-0.5">
                              <p className="font-bold text-slate-900 dark:text-white">{s.name}</p>
                              <p className="text-[10px] text-slate-400 font-semibold">Roll: {s.rollNumber}</p>
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <span className={`w-4 h-4 rounded-full border border-white/5 inline-flex items-center justify-center text-[8px] font-black
                                ${pay1 === "Payment Done" ? "bg-emerald-500 text-white" : "bg-slate-200 dark:bg-slate-800 text-slate-400"}`}
                                title="Inst 1"
                              >
                                1
                              </span>
                              <span className={`w-4 h-4 rounded-full border border-white/5 inline-flex items-center justify-center text-[8px] font-black
                                ${pay2 === "Payment Done" ? "bg-emerald-500 text-white" : "bg-slate-200 dark:bg-slate-800 text-slate-400"}`}
                                title="Inst 2"
                              >
                                2
                              </span>
                              <span className={`w-4 h-4 rounded-full border border-white/5 inline-flex items-center justify-center text-[8px] font-black
                                ${pay3 === "Payment Done" ? "bg-emerald-500 text-white" : "bg-slate-200 dark:bg-slate-800 text-slate-400"}`}
                                title="Inst 3"
                              >
                                3
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="pt-4 border-t border-slate-50 dark:border-slate-800/50 flex justify-between items-center text-xs font-bold text-slate-400 mt-4">
                    <span>Total Students</span>
                    <span className="text-slate-900 dark:text-white">{students.length}</span>
                  </div>
                </div>

              </div>
            </div>

            {/* Bottom Row: Expenses and Announcements / Updates */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Campaign Expenses List */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex flex-col">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Campaign Expenses</h3>
                  <button
                    onClick={() => setIsAddExpenseOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-md cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Log Expense
                  </button>
                </div>

                <div className="flex-grow divide-y divide-slate-50 dark:divide-slate-800/50">
                  {expenses.length > 0 ? (
                    expenses.map((exp) => (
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
                              ₹{exp.amount.toLocaleString("en-IN")} • {exp.category} • {exp.expenseDate}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {exp.billLink && (
                            <a
                              href={exp.billLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-800/50 rounded-xl transition-all cursor-pointer"
                              title="View Receipt"
                            >
                              <Eye className="w-4.5 h-4.5" />
                            </a>
                          )}
                          <button
                            onClick={() => openEditExpense(exp)}
                            className="p-2 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-slate-800/50 rounded-xl transition-all cursor-pointer"
                            title="Edit Expense"
                          >
                            <Edit className="w-4.5 h-4.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteExpense(exp.id)}
                            className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-slate-800/50 rounded-xl transition-all cursor-pointer"
                            title="Delete Expense"
                          >
                            <Trash2 className="w-4.5 h-4.5" />
                          </button>
                        </div>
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

              {/* Updates Feed / Announcements */}
              <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex flex-col">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Campaign Updates</h3>
                  <button
                    onClick={() => setIsAddAnnouncementOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-all shadow-md cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New Update
                  </button>
                </div>

                <div className="flex-grow divide-y divide-slate-50 dark:divide-slate-800/50">
                  {announcements.length > 0 ? (
                    announcements.map((ann) => (
                      <div key={ann.id} className="py-4 flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                            {ann.title}
                          </h4>
                          <div className="flex items-center gap-3">
                            <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1 shrink-0">
                              <Calendar className="w-3.5 h-3.5" />
                              {ann.createdAt && typeof ann.createdAt === "object" && ann.createdAt.seconds
                                ? new Date(ann.createdAt.seconds * 1000).toLocaleDateString()
                                : ann.createdAt && typeof ann.createdAt === "string"
                                ? new Date(ann.createdAt).toLocaleDateString()
                                : "Just now"}
                            </span>
                            <button
                              onClick={() => handleDeleteAnnouncement(ann.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-slate-800/50 rounded-lg transition-all cursor-pointer"
                              title="Delete Announcement"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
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

      {/* MODAL 1: Edit Student Profile */}
        <Modal
          isOpen={isEditStudentOpen}
          onClose={() => setIsEditStudentOpen(false)}
          title={`Edit Student Profile (Roll #${selectedStudent?.rollNumber})`}
        >
          <form onSubmit={handleSaveStudent} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Student Name
              </label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Department
              </label>
              <input
                type="text"
                value={editDept}
                onChange={(e) => setEditDept(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Total Fee (₹)
                </label>
                <input
                  type="number"
                  value={editTotalFee}
                  onChange={(e) => {
                    const fee = Number(e.target.value);
                    setEditTotalFee(fee);
                    setEditPendingAmount(fee - editPaidAmount);
                  }}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Total Paid (₹)
                </label>
                <input
                  type="number"
                  value={editPaidAmount}
                  onChange={(e) => {
                    const paid = Number(e.target.value);
                    setEditPaidAmount(paid);
                    setEditPendingAmount(editTotalFee - paid);
                  }}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Pending (₹)
                </label>
                <input
                  type="number"
                  value={editPendingAmount}
                  onChange={(e) => {
                    const pending = Number(e.target.value);
                    setEditPendingAmount(pending);
                    setEditPaidAmount(editTotalFee - pending);
                  }}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Saving Changes..." : "Save Changes"}
            </button>
          </form>
        </Modal>

        {/* MODAL 2: Add Expense */}
        <Modal
          isOpen={isAddExpenseOpen}
          onClose={() => setIsAddExpenseOpen(false)}
          title="Log New Campaign Expense"
        >
          <form onSubmit={handleAddExpense} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Expense Title
              </label>
              <input
                type="text"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                placeholder="e.g. Train Booking Advance"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Category
                </label>
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="Train">Train</option>
                  <option value="Hotel">Hotel</option>
                  <option value="Food">Food</option>
                  <option value="Bus">Bus</option>
                  <option value="IV">IV</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  value={expAmount}
                  onChange={(e) => setExpAmount(Number(e.target.value))}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Expense Date
              </label>
              <input
                type="date"
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Google Drive Bill Link (Optional)
              </label>
              <input
                type="url"
                value={expBillLink}
                onChange={(e) => setExpBillLink(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Logging..." : "Log Expense"}
            </button>
          </form>
        </Modal>

        {/* MODAL 3: Edit Expense */}
        <Modal
          isOpen={isEditExpenseOpen}
          onClose={() => {
            setIsEditExpenseOpen(false);
            setEditingExpenseId(null);
          }}
          title="Edit Expense Record"
        >
          <form onSubmit={handleSaveExpense} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Expense Title
              </label>
              <input
                type="text"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Category
                </label>
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="Train">Train</option>
                  <option value="Hotel">Hotel</option>
                  <option value="Food">Food</option>
                  <option value="Bus">Bus</option>
                  <option value="IV">IV</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  value={expAmount}
                  onChange={(e) => setExpAmount(Number(e.target.value))}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Expense Date
              </label>
              <input
                type="date"
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Google Drive Bill Link (Optional)
              </label>
              <input
                type="url"
                value={expBillLink}
                onChange={(e) => setExpBillLink(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Saving Changes..." : "Save Changes"}
            </button>
          </form>
        </Modal>

        {/* MODAL 4: Add Announcement / Update */}
        <Modal
          isOpen={isAddAnnouncementOpen}
          onClose={() => setIsAddAnnouncementOpen(false)}
          title="Publish New Update / Announcement"
        >
          <form onSubmit={handleAddAnnouncement} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Title
              </label>
              <input
                type="text"
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="e.g. Flight/Train updates"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Description Content
              </label>
              <textarea
                value={annContent}
                onChange={(e) => setAnnContent(e.target.value)}
                rows={4}
                placeholder="Details of the announcement..."
                required
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-medium outline-none focus:border-blue-500"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Publishing..." : "Publish Announcement"}
            </button>
          </form>
        </Modal>

        {/* MODAL 5: Edit Class Financial Overrides */}
        <Modal
          isOpen={isEditOverridesOpen}
          onClose={() => setIsEditOverridesOpen(false)}
          title="Edit Class Financial Overrides"
        >
          <form onSubmit={handleSaveOverrides} className="space-y-4">
            <div className="p-3 bg-blue-500/5 border border-blue-500/10 rounded-2xl mb-2 text-xs font-medium text-slate-500 dark:text-slate-400 leading-relaxed">
              Enable an override checkbox to replace the dynamically calculated metric with a static custom value across all dashboards. Leave disabled to calculate dynamically.
            </div>
            
            {/* Total Class Paid Override */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="overridePaidChecked"
                  checked={overridePaidChecked}
                  onChange={(e) => {
                    setOverridePaidChecked(e.target.checked);
                    if (!e.target.checked) setOverridePaidVal("");
                  }}
                  className="rounded border-slate-300 dark:border-slate-800 focus:ring-blue-500 h-4 w-4 text-blue-600 cursor-pointer"
                />
                <label htmlFor="overridePaidChecked" className="text-xs font-bold uppercase tracking-wider text-slate-400 cursor-pointer">
                  Override Total Class Paid (₹)
                </label>
              </div>
              {overridePaidChecked && (
                <input
                  type="number"
                  value={overridePaidVal}
                  onChange={(e) => setOverridePaidVal(e.target.value === "" ? "" : Number(e.target.value))}
                  required
                  placeholder="e.g. 500000"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500"
                />
              )}
            </div>

            {/* Total Expenses Override */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="overrideExpensesChecked"
                  checked={overrideExpensesChecked}
                  onChange={(e) => {
                    setOverrideExpensesChecked(e.target.checked);
                    if (!e.target.checked) setOverrideExpensesVal("");
                  }}
                  className="rounded border-slate-300 dark:border-slate-800 focus:ring-blue-500 h-4 w-4 text-blue-600 cursor-pointer"
                />
                <label htmlFor="overrideExpensesChecked" className="text-xs font-bold uppercase tracking-wider text-slate-400 cursor-pointer">
                  Override Total Expenses (₹)
                </label>
              </div>
              {overrideExpensesChecked && (
                <input
                  type="number"
                  value={overrideExpensesVal}
                  onChange={(e) => setOverrideExpensesVal(e.target.value === "" ? "" : Number(e.target.value))}
                  required
                  placeholder="e.g. 300000"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500"
                />
              )}
            </div>

            {/* Net Balance Override */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="overrideBalanceChecked"
                  checked={overrideBalanceChecked}
                  onChange={(e) => {
                    setOverrideBalanceChecked(e.target.checked);
                    if (!e.target.checked) setOverrideBalanceVal("");
                  }}
                  className="rounded border-slate-300 dark:border-slate-800 focus:ring-blue-500 h-4 w-4 text-blue-600 cursor-pointer"
                />
                <label htmlFor="overrideBalanceChecked" className="text-xs font-bold uppercase tracking-wider text-slate-400 cursor-pointer">
                  Override Net Balance (₹)
                </label>
              </div>
              {overrideBalanceChecked && (
                <input
                  type="number"
                  value={overrideBalanceVal}
                  onChange={(e) => setOverrideBalanceVal(e.target.value === "" ? "" : Number(e.target.value))}
                  required
                  placeholder="e.g. 200000"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-slate-900 dark:text-white text-sm font-semibold outline-none focus:border-blue-500"
                />
              )}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition-all disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Saving Overrides..." : "Save Overrides"}
            </button>
          </form>
        </Modal>

      </>
    </AdminGuard>
  );
}
