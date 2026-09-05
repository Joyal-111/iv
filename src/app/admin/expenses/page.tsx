"use client";

import { useEffect, useState } from "react";
import AdminGuard from "../../../components/AdminGuard";
import {
  getExpensesList,
  addExpenseItem,
  updateExpenseItem,
  deleteExpenseItem,
  Expense
} from "../../../utils/db";
import { useToast } from "../../../context/ToastContext";
import Modal from "../../../components/Modal";
import { Plus, Search, Edit, Trash2, Link2, Eye, Calendar, RefreshCw } from "lucide-react";

export default function AdminExpenses() {
  const { showToast } = useToast();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Modals
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<Expense | null>(null);

  // Form Fields
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Train"); // Set Train as default category
  const [amount, setAmount] = useState(0);
  const [billLink, setBillLink] = useState("");
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().substring(0, 10));

  const [submitting, setSubmitting] = useState(false);

  const fetchExpenses = async () => {
    setLoading(true);
    try {
      const list = await getExpensesList();
      setExpenses(list);
    } catch (e: any) {
      console.error(e);
      showToast("Failed to fetch expenses list.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  const validateBillLink = (link: string): boolean => {
    if (!link.trim()) return true; // Optional is fine
    try {
      const url = new URL(link);
      const host = url.hostname.toLowerCase();
      if (host === "drive.google.com" || host === "docs.google.com" || host.endsWith(".google.com")) {
        return true;
      }
      return false;
    } catch (err) {
      return false;
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || amount <= 0 || !expenseDate) {
      showToast("Please fill all required fields correctly.", "error");
      return;
    }

    if (!validateBillLink(billLink)) {
      showToast("Please provide a valid Google Drive bill URL.", "error");
      return;
    }

    setSubmitting(true);
    try {
      await addExpenseItem(
        title.trim(),
        category,
        Number(amount),
        expenseDate,
        billLink.trim()
      );

      showToast("Expense logged successfully.", "success");
      setIsAddOpen(false);
      resetForm();
      fetchExpenses();
    } catch (e: any) {
      showToast(e.message || "Failed to log expense.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExpense) return;
    if (!title.trim() || amount <= 0 || !expenseDate) {
      showToast("Please fill all required fields correctly.", "error");
      return;
    }

    if (!validateBillLink(billLink)) {
      showToast("Please provide a valid Google Drive bill URL.", "error");
      return;
    }

    setSubmitting(true);
    try {
      await updateExpenseItem(
        selectedExpense.id,
        title.trim(),
        category,
        Number(amount),
        expenseDate,
        billLink.trim()
      );

      showToast("Expense updated successfully.", "success");
      setIsEditOpen(false);
      setSelectedExpense(null);
      resetForm();
      fetchExpenses();
    } catch (e: any) {
      showToast("Failed to update expense item.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (!confirm("Are you sure you want to delete this expense record?")) return;
    try {
      await deleteExpenseItem(id);
      showToast("Expense item deleted.", "success");
      fetchExpenses();
    } catch (e: any) {
      showToast("Failed to delete expense item.", "error");
    }
  };

  const resetForm = () => {
    setTitle("");
    setCategory("Train");
    setAmount(0);
    setBillLink("");
    setExpenseDate(new Date().toISOString().substring(0, 10));
  };

  const openEditModal = (exp: Expense) => {
    setSelectedExpense(exp);
    setTitle(exp.title);
    setCategory(exp.category);
    setAmount(exp.amount);
    setBillLink(exp.billLink);
    setExpenseDate(exp.expenseDate);
    setIsEditOpen(true);
  };

  const filtered = expenses.filter(
    (e) =>
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      e.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminGuard>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Campaign Expenses
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mt-1">
              Add, edit, or delete disbursements and attach Google Drive bill links.
            </p>
          </div>
          <div>
            <button
              onClick={() => setIsAddOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all shadow-md shadow-blue-500/10 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Expense
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="flex items-center justify-between gap-4">
          <div className="relative max-w-md w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search expenses by name or category..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl focus:border-blue-500 outline-none text-slate-900 dark:text-white transition-all shadow-sm"
            />
          </div>
          <button
            onClick={fetchExpenses}
            className="p-2.5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
            title="Refresh List"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center min-h-[40vh]">
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-400 font-medium text-sm">Fetching expenses ledger...</p>
            </div>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/85 rounded-3xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 text-slate-400 font-bold border-b border-slate-100 dark:border-slate-800/60 uppercase tracking-wider text-xs">
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Expense Name</th>
                    <th className="px-6 py-4">Category</th>
                    <th className="px-6 py-4 text-right">Amount</th>
                    <th className="px-6 py-4 text-center">Google Drive Bill</th>
                    <th className="px-6 py-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40 text-slate-700 dark:text-slate-200">
                  {filtered.length > 0 ? (
                    filtered.map((e) => (
                      <tr key={e.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                        <td className="px-6 py-4 font-semibold text-slate-500 flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-slate-400" />
                          {e.expenseDate}
                        </td>
                        <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">{e.title}</td>
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-0.5 text-xs font-bold bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-full">
                            {e.category}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right font-extrabold text-slate-950 dark:text-white">
                          ₹{e.amount.toLocaleString("en-IN")}
                        </td>
                        <td className="px-6 py-4 text-center">
                          {e.billLink ? (
                            <a
                              href={e.billLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-750 dark:text-white font-bold rounded-lg transition-colors cursor-pointer text-xs"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View Bill
                            </a>
                          ) : (
                            <span className="text-xs text-slate-300 dark:text-slate-700 font-bold uppercase">No Link</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => openEditModal(e)}
                              className="p-2 text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                              title="Edit Expense"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteExpense(e.id)}
                              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                              title="Delete Expense"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-16 text-center text-slate-400 font-medium">
                        No expenses logged matching search query.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Modal: Add Expense */}
        <Modal isOpen={isAddOpen} onClose={() => { setIsAddOpen(false); resetForm(); }} title="Log Travel/Activity Expense">
          <form onSubmit={handleAddExpense} className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Expense Name *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Hotel advance booking"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all dark:text-white"
              >
                <option value="Train">Train</option>
                <option value="Hotel">Hotel</option>
                <option value="Food">Food</option>
                <option value="Bus">Bus</option>
                <option value="IV">IV</option>
                <option value="Other">Other Expenses</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Amount (₹) *</label>
              <input
                type="number"
                required
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                placeholder="e.g. 5000"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Date *</label>
              <input
                type="date"
                required
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Google Drive Bill Link</label>
              <div className="relative">
                <Link2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="url"
                  value={billLink}
                  onChange={(e) => setBillLink(e.target.value)}
                  placeholder="https://drive.google.com/file/d/..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all"
                />
              </div>
            </div>
            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-all shadow-md shadow-blue-500/10 cursor-pointer disabled:opacity-50"
              >
                {submitting ? "Logging Expense..." : "Log Expense"}
              </button>
            </div>
          </form>
        </Modal>

        {/* Modal: Edit Expense */}
        <Modal isOpen={isEditOpen} onClose={() => { setIsEditOpen(false); resetForm(); }} title="Modify Expense Item">
          <form onSubmit={handleEditExpense} className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Expense Name *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all dark:text-white"
              >
                <option value="Train">Train</option>
                <option value="Hotel">Hotel</option>
                <option value="Food">Food</option>
                <option value="Bus">Bus</option>
                <option value="IV">IV</option>
                <option value="Other">Other Expenses</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Amount (₹) *</label>
              <input
                type="number"
                required
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Date *</label>
              <input
                type="date"
                required
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-2">Google Drive Bill Link</label>
              <div className="relative">
                <Link2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="url"
                  value={billLink}
                  onChange={(e) => setBillLink(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 outline-none text-sm font-semibold transition-all"
                />
              </div>
            </div>
            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition-all shadow-md shadow-blue-500/10 cursor-pointer disabled:opacity-50"
              >
                {submitting ? "Saving Changes..." : "Save Changes"}
              </button>
            </div>
          </form>
        </Modal>
      </div>
    </AdminGuard>
  );
}
