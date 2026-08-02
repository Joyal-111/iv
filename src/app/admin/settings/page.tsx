"use client";

import React, { useState, useEffect } from "react";
import AdminGuard from "../../../components/AdminGuard";
import {
  getSettingsConfig,
  updateSettingsConfig,
  updateAdminPass,
  getAdminProfile,
  resetAllDatabaseData,
  IVConfig
} from "../../../utils/db";
import { useToast } from "../../../context/ToastContext";
import { useAuth } from "../../../context/AuthContext";
import { hashPassword } from "../../../utils/hash";
import { Settings, KeyRound, Database, Trash2, ShieldAlert, Calendar, DollarSign, RefreshCw } from "lucide-react";

export default function AdminSettings() {
  const { user } = useAuth();
  const adminUser = user && user.userType === "admin" ? user : null;
  const { showToast } = useToast();

  // Campaign config fields
  const [ivDate, setIvDate] = useState("");
  const [expectedAmount, setExpectedAmount] = useState(457500);
  const [overrideTotalPaid, setOverrideTotalPaid] = useState<number | "">("");
  const [overrideTotalExpenses, setOverrideTotalExpenses] = useState<number | "">("");
  const [overrideNetBalance, setOverrideNetBalance] = useState<number | "">("");
  const [installment1Amount, setInstallment1Amount] = useState(1000);
  const [installment2Amount, setInstallment2Amount] = useState(3000);
  const [installment3Amount, setInstallment3Amount] = useState(3500);
  const [updatingConfig, setUpdatingConfig] = useState(false);
  const [fetchingConfig, setFetchingConfig] = useState(true);

  // Change password fields
  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [updatingPass, setUpdatingPass] = useState(false);

  // Database reset fields
  const [confirmText, setConfirmText] = useState("");
  const [resettingDb, setResettingDb] = useState(false);

  const fetchSettings = async () => {
    setFetchingConfig(true);
    try {
      const config = await getSettingsConfig();
      // Format ISO string to datetime-local input string format (YYYY-MM-DDTHH:MM) in IST (+05:30)
      if (config.ivDate) {
        const d = new Date(config.ivDate);
        const istTime = new Date(d.getTime() + 5.5 * 60 * 60 * 1000);
        const pad = (num: number) => String(num).padStart(2, "0");
        const formatted = `${istTime.getUTCFullYear()}-${pad(istTime.getUTCMonth() + 1)}-${pad(istTime.getUTCDate())}T${pad(istTime.getUTCHours())}:${pad(istTime.getUTCMinutes())}`;
        setIvDate(formatted);
      }
      setExpectedAmount(config.expectedAmount || 457500);
      setOverrideTotalPaid(config.overrideTotalPaid != null ? config.overrideTotalPaid : "");
      setOverrideTotalExpenses(config.overrideTotalExpenses != null ? config.overrideTotalExpenses : "");
      setOverrideNetBalance(config.overrideNetBalance != null ? config.overrideNetBalance : "");
      setInstallment1Amount(config.installment1Amount !== undefined ? config.installment1Amount : 1000);
      setInstallment2Amount(config.installment2Amount !== undefined ? config.installment2Amount : 3000);
      setInstallment3Amount(config.installment3Amount !== undefined ? config.installment3Amount : 3500);
    } catch (e) {
      showToast("Failed to load settings from database.", "error");
    } finally {
      setFetchingConfig(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleUpdateConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ivDate || expectedAmount <= 0) {
      showToast("Please fill campaign settings correctly.", "error");
      return;
    }

    setUpdatingConfig(true);
    try {
      // Ensure the datetime-local value is parsed as IST (+05:30)
      const isoDate = new Date(ivDate + "+05:30").toISOString();
      const finalPaid = overrideTotalPaid !== "" ? Number(overrideTotalPaid) : null;
      const finalExpenses = overrideTotalExpenses !== "" ? Number(overrideTotalExpenses) : null;
      const finalBalance = overrideNetBalance !== "" ? Number(overrideNetBalance) : null;
      await updateSettingsConfig(
        isoDate,
        Number(expectedAmount),
        finalPaid,
        finalExpenses,
        finalBalance,
        Number(installment1Amount),
        Number(installment2Amount),
        Number(installment3Amount)
      );
      showToast("Campaign parameters saved successfully.", "success");
    } catch (err: any) {
      showToast("Failed to save campaign parameters.", "error");
    } finally {
      setUpdatingConfig(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminUser) return;
    if (newPass !== confirmPass) {
      showToast("New passwords do not match.", "error");
      return;
    }

    setUpdatingPass(true);
    try {
      // 1. Verify current password
      const adminData = await getAdminProfile(adminUser.username);
      if (!adminData) {
        showToast("Administrator profile not found.", "error");
        return;
      }

      const hashedCurrent = hashPassword(currentPass);
      if (adminData.passwordHash !== hashedCurrent) {
        showToast("Incorrect current password.", "error");
        return;
      }

      // 2. Update to new password
      await updateAdminPass(adminUser.username, hashPassword(newPass));

      showToast("Password updated successfully.", "success");
      setCurrentPass("");
      setNewPass("");
      setConfirmPass("");
    } catch (e: any) {
      console.error(e);
      showToast("Failed to modify password credentials.", "error");
    } finally {
      setUpdatingPass(false);
    }
  };

  const handleResetDatabase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (confirmText !== "WIPE ALL DATA") {
      showToast("Please type the confirmation phrase exactly.", "error");
      return;
    }

    if (!confirm("CRITICAL WARNING: This action is permanent! It will completely wipe all student profiles, payments, expenses, and announcements. Do you wish to continue?")) {
      return;
    }

    setResettingDb(true);
    try {
      await resetAllDatabaseData();
      showToast("Database successfully reset. All campaign records wiped.", "success");
      setConfirmText("");
      fetchSettings();
    } catch (e: any) {
      console.error(e);
      showToast("Failed to execute database wipe operations.", "error");
    } finally {
      setResettingDb(false);
    }
  };

  return (
    <AdminGuard>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Settings className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            Portal Settings
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm font-medium mt-1">
            Manage departure countdown, budget targets, coordinator passwords, or system resets.
          </p>
        </div>

        {fetchingConfig ? (
          <div className="flex items-center justify-center min-h-[30vh]">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-slate-400 font-medium text-xs">Syncing configurations...</p>
            </div>
          </div>
        ) : (
          <>
            {/* 1. Campaign Settings Card */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Campaign Configurations</h3>
                  <p className="text-xs text-slate-400 font-medium">Update the departure countdown time and budget goal.</p>
                </div>
              </div>

              <form onSubmit={handleUpdateConfig} className="space-y-4 max-w-md">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Departure Date & Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={ivDate}
                    onChange={(e) => setIvDate(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 focus:border-blue-500 dark:focus:border-blue-400 outline-none text-slate-900 dark:text-white text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Expected Collection Target (₹)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="number"
                      required
                      value={expectedAmount}
                      onChange={(e) => setExpectedAmount(Number(e.target.value))}
                      placeholder="400000"
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 focus:border-blue-500 dark:focus:border-blue-400 outline-none text-slate-900 dark:text-white text-sm font-medium"
                    />
                  </div>
                </div>
                
                {/* Customizable Installment Fields */}
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">1st Payment Amount (₹)</label>
                    <input
                      type="number"
                      required
                      value={installment1Amount}
                      onChange={(e) => setInstallment1Amount(Number(e.target.value))}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 focus:border-blue-500 dark:focus:border-blue-400 outline-none text-slate-900 dark:text-white text-sm font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">2nd Payment Amount (₹)</label>
                    <input
                      type="number"
                      required
                      value={installment2Amount}
                      onChange={(e) => setInstallment2Amount(Number(e.target.value))}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 focus:border-blue-500 dark:focus:border-blue-400 outline-none text-slate-900 dark:text-white text-sm font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">3rd Payment Amount (₹)</label>
                    <input
                      type="number"
                      required
                      value={installment3Amount}
                      onChange={(e) => setInstallment3Amount(Number(e.target.value))}
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 focus:border-blue-500 dark:focus:border-blue-400 outline-none text-slate-900 dark:text-white text-sm font-medium"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Override Total Class Paid (₹) (Optional)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="number"
                      value={overrideTotalPaid}
                      onChange={(e) => setOverrideTotalPaid(e.target.value === "" ? "" : Number(e.target.value))}
                      placeholder="Leave blank to calculate dynamically"
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 focus:border-blue-500 dark:focus:border-blue-400 outline-none text-slate-900 dark:text-white text-sm font-medium"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Override Total Expenses (₹) (Optional)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="number"
                      value={overrideTotalExpenses}
                      onChange={(e) => setOverrideTotalExpenses(e.target.value === "" ? "" : Number(e.target.value))}
                      placeholder="Leave blank to calculate dynamically"
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 focus:border-blue-500 dark:focus:border-blue-400 outline-none text-slate-900 dark:text-white text-sm font-medium"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Override Net Balance (₹) (Optional)</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="number"
                      value={overrideNetBalance}
                      onChange={(e) => setOverrideNetBalance(e.target.value === "" ? "" : Number(e.target.value))}
                      placeholder="Leave blank to calculate dynamically"
                      className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 focus:border-blue-500 dark:focus:border-blue-400 outline-none text-slate-900 dark:text-white text-sm font-medium"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={updatingConfig}
                  className="py-2.5 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-all cursor-pointer shadow-md shadow-blue-500/10"
                >
                  {updatingConfig ? "Saving parameters..." : "Save Parameters"}
                </button>
              </form>
            </div>

            {/* 2. Change password card */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Change Credentials</h3>
                  <p className="text-xs text-slate-400 font-medium">Update password for admin username: <span className="font-semibold text-slate-500">{adminUser?.username}</span></p>
                </div>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Current Password</label>
                  <input
                    type="password"
                    required
                    value={currentPass}
                    onChange={(e) => setCurrentPass(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 focus:border-blue-500 dark:focus:border-blue-400 outline-none text-slate-900 dark:text-white text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">New Password</label>
                  <input
                    type="password"
                    required
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 focus:border-blue-500 dark:focus:border-blue-400 outline-none text-slate-900 dark:text-white text-sm font-medium"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Confirm New Password</label>
                  <input
                    type="password"
                    required
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 focus:border-blue-500 dark:focus:border-blue-400 outline-none text-slate-900 dark:text-white text-sm font-medium"
                  />
                </div>
                <button
                  type="submit"
                  disabled={updatingPass}
                  className="py-2.5 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-all cursor-pointer shadow-md shadow-blue-500/10"
                >
                  {updatingPass ? "Updating password..." : "Change Password"}
                </button>
              </form>
            </div>

            {/* 3. Database wipe card */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-xl">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Reset Database</h3>
                  <p className="text-xs text-slate-400 font-medium">Completely reset the portal by deleting all records.</p>
                </div>
              </div>

              <div className="flex items-start gap-2 text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 p-3.5 rounded-xl max-w-xl">
                <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="text-xs font-semibold leading-relaxed">
                  Wiping database will delete all students, payments, expenses, and announcements. It does NOT delete admin credentials. This operation cannot be undone.
                </div>
              </div>

              <form onSubmit={handleResetDatabase} className="space-y-4 max-w-md">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                    Type <span className="font-bold text-rose-600 dark:text-rose-455">WIPE ALL DATA</span> to confirm
                  </label>
                  <input
                    type="text"
                    required
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    placeholder="Type confirmation phrase"
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 focus:border-rose-500 dark:focus:border-rose-400 outline-none text-slate-900 dark:text-white text-sm font-medium"
                  />
                </div>
                <button
                  type="submit"
                  disabled={resettingDb || confirmText !== "WIPE ALL DATA"}
                  className="py-2.5 px-6 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm transition-all disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  {resettingDb ? "Resetting database..." : "Wipe Database"}
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </AdminGuard>
  );
}
