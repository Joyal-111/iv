"use client";

import { useEffect, useState } from "react";

import { getExpensesList, Expense } from "../../../utils/db";
import { useToast } from "../../../context/ToastContext";
import {
  Receipt,
  Search,
  RefreshCw,
  Calendar,
  Filter,
  Eye,
} from "lucide-react";

export default function StudentExpenses() {
  const { showToast } = useToast();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const fetchExpenses = async () => {
    setLoading(true);
    try {
      const list = await getExpensesList();
      setExpenses(list);
    } catch (e: any) {
      console.error(e);
      showToast("Failed to fetch campaign expense ledger.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  const totalCampaignOutflow = expenses.reduce((acc, exp) => acc + exp.amount, 0);

  // Extract unique categories for filter
  const categories = ["All", ...Array.from(new Set(expenses.map((e) => e.category)))];

  const filteredExpenses = expenses.filter((exp) => {
    const matchesSearch = exp.title.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "All" || exp.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-slide-in">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Receipt className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              Transparency Ledger
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mt-1">
              Complete, real-time audit of all expenses logged for the Goa Industrial Visit.
            </p>
          </div>
          <button
            onClick={fetchExpenses}
            disabled={loading}
            className="flex items-center gap-2 self-start sm:self-center px-4 py-2.5 text-sm font-semibold border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-all shadow-sm cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh Ledger
          </button>
        </div>

        {/* Overview banner */}
        <div className="p-6 bg-gradient-to-tr from-slate-900 via-slate-850 to-slate-950 text-white rounded-3xl border border-white/5 shadow-xl flex items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Disbursements</p>
            <h3 className="text-2xl font-extrabold mt-1 text-slate-100">
              ₹{totalCampaignOutflow.toLocaleString("en-IN")}
            </h3>
          </div>
          <span className="px-3 py-1 text-xs font-semibold bg-white/10 rounded-xl border border-white/10">
            {expenses.length} Logged Transactions
          </span>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
          {/* Search */}
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by expense name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 text-xs border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl focus:border-blue-500 outline-none text-slate-900 dark:text-white transition-all shadow-sm"
            />
          </div>

          {/* Category tabs */}
          <div className="flex gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 shrink-0">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer shrink-0
                  ${
                    selectedCategory === cat
                      ? "bg-blue-600 border-blue-600 text-white shadow-sm"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-350 hover:bg-slate-50"
                  }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Table list */}
        {loading ? (
          <div className="py-20 flex justify-center">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/85 rounded-3xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 text-slate-400 font-bold border-b border-slate-100 dark:border-slate-800/60 uppercase tracking-wider text-xs">
                    <th className="px-6 py-4">Date</th>
                    <th className="px-6 py-4">Expense Activity</th>
                    <th className="px-6 py-4">Category</th>
                    <th className="px-6 py-4 text-right">Amount Paid</th>
                    <th className="px-6 py-4 text-center">Receipt Bill</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40 text-slate-700 dark:text-slate-200">
                  {filteredExpenses.length > 0 ? (
                    filteredExpenses.map((e) => (
                      <tr key={e.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                        <td className="px-6 py-4 font-semibold text-slate-500 shrink-0">
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-4 h-4 text-slate-400" />
                            {e.expenseDate}
                          </span>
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
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-16 text-center text-slate-400 font-medium">
                        No expenses logged matching criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
  );
}
