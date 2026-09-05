"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useTheme } from "../context/ThemeContext";
import { generateFinanceReportPDF } from "../utils/pdfGenerator";
import {
  getStudentsList,
  getExpensesList,
  getAnnouncementsList,
  getSettingsConfig,
  getPaymentsList,
  getSystemTime,
  Student,
  Expense,
  Announcement,
  Payment,
  IVConfig,
} from "../utils/db";
import {
  TrendingUp,
  Receipt,
  Wallet,
  Users,
  Search,
  RefreshCw,
  Calendar,
  Eye,
  Download,
  AlertCircle,
  Megaphone,
  User,
  Bus,
  Hotel,
  Ticket,
  Train,
  Utensils,
  FileText,
  ArrowUpRight,
} from "lucide-react";

// Chart.js registration
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from "chart.js";
import { Doughnut, Bar } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

type CountdownTime = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
};

const getCategoryDetails = (cat: string) => {
  const c = cat.toLowerCase();
  if (c.includes("train") || c.includes("bus") || c.includes("transportation") || c.includes("transport")) {
    return {
      label: "Transportation",
      textColor: "text-blue-400",
      bgColor: "bg-blue-500/10 text-blue-400 border border-blue-500/20",
      iconComponent: c.includes("train") ? <Train className="w-4 h-4" /> : <Bus className="w-4 h-4" />,
    };
  } else if (c.includes("hotel") || c.includes("accommodation") || c.includes("stay") || c.includes("resort")) {
    return {
      label: "Accommodation",
      textColor: "text-purple-400",
      bgColor: "bg-purple-500/10 text-purple-400 border border-purple-500/20",
      iconComponent: <Hotel className="w-4 h-4" />,
    };
  } else if (c.includes("food") || c.includes("catering") || c.includes("meal") || c.includes("buffet")) {
    return {
      label: "Food & Meals",
      textColor: "text-amber-400",
      bgColor: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
      iconComponent: <Utensils className="w-4 h-4" />,
    };
  } else if (c === "iv" || c.includes("industrial visit") || c.includes("permit") || c.includes("entry") || c.includes("ticket") || c.includes("fort")) {
    return {
      label: c === "iv" ? "IV" : "Entry & Permits",
      textColor: "text-cyan-400",
      bgColor: "bg-cyan-500/10 text-cyan-400 border border-cyan-500/20",
      iconComponent: <Ticket className="w-4 h-4" />,
    };
  } else {
    return {
      label: cat,
      textColor: "text-slate-400",
      bgColor: "bg-slate-500/10 text-slate-400 border border-slate-500/20",
      iconComponent: <FileText className="w-4 h-4" />,
    };
  }
};

export default function PublicDashboard() {
  const { showToast } = useToast();
  const { loginAsStudent, user } = useAuth();
  const router = useRouter();

  // Data states
  const [students, setStudents] = useState<Student[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [settings, setSettings] = useState<IVConfig>({
    ivDate: "2026-09-16T09:00:00+05:30",
    expectedAmount: 400000,
  });

  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Student login modal state
  const [isStudentLoginOpen, setIsStudentLoginOpen] = useState(false);
  const [studentRoll, setStudentRoll] = useState("");
  const [studentNameInput, setStudentNameInput] = useState("");
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [showAllExpenses, setShowAllExpenses] = useState(false);

  // Installment Details Modal
  const [statusModal, setStatusModal] = useState<{
    isOpen: boolean;
    studentName: string;
    installment: number;
    status: string;
  }>({
    isOpen: false,
    studentName: "",
    installment: 1,
    status: "",
  });

  // Countdown timer state
  const [countdown, setCountdown] = useState<CountdownTime>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    isExpired: false,
  });
  const [timeSkew, setTimeSkew] = useState(0);

  const handleStudentLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentRoll.trim() || !studentNameInput.trim()) {
      setLoginError("Please enter both roll number and name.");
      return;
    }

    setLoginSubmitting(true);
    setLoginError("");

    try {
      const res = await loginAsStudent(studentRoll.trim(), studentNameInput.trim());
      if (res.success) {
        setIsStudentLoginOpen(false);
        setStudentRoll("");
        setStudentNameInput("");
        showToast("Logged in successfully!", "success");
        router.push("/student/dashboard");
      } else {
        setLoginError(res.error || "Student record not found. Please double-check your credentials.");
      }
    } catch (err: any) {
      setLoginError(err.message || "An unexpected error occurred during login.");
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleViewStatusClick = () => {
    if (user && user.userType === "student") {
      router.push("/student/dashboard");
    } else {
      setIsStudentLoginOpen(true);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const studentData = await getStudentsList();
      const expenseData = await getExpensesList();
      const announcementData = await getAnnouncementsList();
      const paymentData = await getPaymentsList();
      const settingsData = await getSettingsConfig();

      setStudents(studentData);
      setExpenses(expenseData);
      setAnnouncements(announcementData);
      setPayments(paymentData);
      setSettings(settingsData);

      // Sync time with server system time
      try {
        const clientTimeBefore = Date.now();
        const serverTimeData = await getSystemTime();
        const clientTimeAfter = Date.now();
        const clientTimeMid = (clientTimeBefore + clientTimeAfter) / 2;
        const skew = serverTimeData.timestamp - clientTimeMid;
        setTimeSkew(skew);
      } catch (timeErr) {
        console.warn("Could not sync with server time:", timeErr);
      }
    } catch (e: any) {
      console.error(e);
      showToast("Could not load public finance records.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Countdown Timer ticking loop
  useEffect(() => {
    const targetDate = new Date(settings.ivDate).getTime();

    const updateTimer = () => {
      const now = Date.now() + timeSkew;
      const difference = targetDate - now;

      if (difference <= 0) {
        setCountdown({ days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true });
        return;
      }

      const days = Math.floor(difference / (1000 * 60 * 60 * 24));
      const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((difference % (1000 * 60)) / 1000);

      setCountdown({ days, hours, minutes, seconds, isExpired: false });
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [settings.ivDate, timeSkew]);

  // Aggregate metrics (respecting overrides if set)
  const totalStudentsCount = students.length;
  const totalAmountCollected = settings.overrideTotalPaid !== null && settings.overrideTotalPaid !== undefined
    ? settings.overrideTotalPaid
    : students.reduce((sum, s) => sum + s.paidAmount, 0);
  const totalExpenses = settings.overrideTotalExpenses !== null && settings.overrideTotalExpenses !== undefined
    ? settings.overrideTotalExpenses
    : expenses.reduce((sum, e) => sum + e.amount, 0);
  const netBalance = settings.overrideNetBalance !== null && settings.overrideNetBalance !== undefined
    ? settings.overrideNetBalance
    : totalAmountCollected - totalExpenses;
  const expectedAmount = settings.expectedAmount || 457500;
  const collectionProgressPercent = Math.min(
    100,
    expectedAmount > 0 ? (totalAmountCollected / expectedAmount) * 100 : 0
  );

  const inst1Amt = settings.installment1Amount || 1000;
  const inst2Amt = settings.installment2Amount || 3000;
  const inst3Amt = settings.installment3Amount || 3500;

  const inst1Payments = payments.filter(p => p.installmentNumber === 1 && p.status === "Payment Done");
  const inst2Payments = payments.filter(p => p.installmentNumber === 2 && p.status === "Payment Done");
  const inst3Payments = payments.filter(p => p.installmentNumber === 3 && p.status === "Payment Done");

  const inst1Count = inst1Payments.length;
  const inst2Count = inst2Payments.length;
  const inst3Count = inst3Payments.length;

  const inst1Paid = inst1Count * inst1Amt;
  const inst2Paid = inst2Count * inst2Amt;
  const inst3Paid = inst3Count * inst3Amt;

  const inst1Percent = totalStudentsCount > 0 ? (inst1Count / totalStudentsCount) * 100 : 0;
  const inst2Percent = totalStudentsCount > 0 ? (inst2Count / totalStudentsCount) * 100 : 0;
  const inst3Percent = totalStudentsCount > 0 ? (inst3Count / totalStudentsCount) * 100 : 0;

  // Group expenses by category
  const expenseCategories = {
    Train: 0,
    Hotel: 0,
    Food: 0,
    Bus: 0,
    IV: 0,
    Other: 0,
  };

  expenses.forEach((e) => {
    const cat = e.category || "Other";
    if (cat === "Train") expenseCategories.Train += e.amount;
    else if (cat === "Hotel") expenseCategories.Hotel += e.amount;
    else if (cat === "Food") expenseCategories.Food += e.amount;
    else if (cat === "Bus") expenseCategories.Bus += e.amount;
    else if (cat === "IV") expenseCategories.IV += e.amount;
    else expenseCategories.Other += e.amount;
  });

  // Filter students based on search query
  const filteredStudents = students.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.rollNumber.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const triggerPDFDownload = async () => {
    setDownloadingPdf(true);
    try {
      generateFinanceReportPDF(students, expenses, payments, settings);
      showToast("PDF report generated successfully.", "success");
    } catch (err) {
      console.error(err);
      showToast("Failed to compile PDF report.", "error");
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Get status of specific installment for student
  const getInstallmentStatus = (studentId: string, installmentNumber: number): "Payment Done" | "Not Paid" => {
    const match = payments.find(
      (p) => p.studentId === studentId && p.installmentNumber === installmentNumber
    );
    return match ? match.status : "Not Paid";
  };

  const { theme } = useTheme();
  const isDark = theme === "dark";
  const chartTextColor = isDark ? "#94a3b8" : "#64748b";

  // Render Chart Configurations
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom" as const,
        labels: {
          color: chartTextColor,
          font: { size: 11, weight: "bold" as const },
        },
      },
      tooltip: {
        callbacks: {
          label: (context: any) => `₹${context.parsed.toLocaleString("en-IN")}`,
        },
      },
    },
  };

  const chartData = {
    labels: ["Train", "Hotel", "Food", "Bus", "IV", "Other"],
    datasets: [
      {
        label: "Expense Share",
        data: [
          expenseCategories.Train,
          expenseCategories.Hotel,
          expenseCategories.Food,
          expenseCategories.Bus,
          expenseCategories.IV,
          expenseCategories.Other,
        ],
        backgroundColor: [
          "rgba(37, 99, 235, 0.85)",  // Train - Blue
          "rgba(79, 70, 229, 0.85)",  // Hotel - Indigo
          "rgba(16, 185, 129, 0.85)",  // Food - Emerald
          "rgba(245, 158, 11, 0.85)",  // Bus - Amber
          "rgba(6, 182, 212, 0.85)",   // IV - Cyan
          "rgba(239, 68, 68, 0.85)",   // Other - Rose
        ],
        borderColor: [
          "rgb(37, 99, 235)",
          "rgb(79, 70, 229)",
          "rgb(16, 185, 129)",
          "rgb(245, 158, 11)",
          "rgb(6, 182, 212)",
          "rgb(239, 68, 68)",
        ],
        borderWidth: 1.5,
      },
    ],
  };

  const barChartData = {
    labels: ["Train", "Hotel", "Food", "Bus", "IV", "Other"],
    datasets: [
      {
        label: "Expenses (₹)",
        data: [
          expenseCategories.Train,
          expenseCategories.Hotel,
          expenseCategories.Food,
          expenseCategories.Bus,
          expenseCategories.IV,
          expenseCategories.Other,
        ],
        backgroundColor: "rgba(59, 130, 246, 0.85)",
        borderRadius: 8,
      },
    ],
  };

  const barChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      y: {
        grid: { color: "rgba(148, 163, 184, 0.1)" },
        ticks: { color: "currentColor" },
      },
      x: {
        grid: { display: false },
        ticks: { color: "currentColor" },
      },
    },
  };

  return (
    <div className="flex-grow p-4 md:p-8 space-y-8 bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      {/* 1. Jumbotron / Header banner */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 dark:from-blue-900/80 dark:via-indigo-950/80 dark:to-purple-950/80 text-white p-6 md:p-10 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6 border border-white/5">
        <div className="space-y-4 z-10 text-center md:text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 backdrop-blur-md rounded-full border border-white/15 text-[11px] font-bold tracking-wide uppercase text-blue-200">
            🌴 Industrial Visit 2026
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-white via-blue-50 to-indigo-100 bg-clip-text text-transparent">
            Goa Industrial Visit
          </h1>
          <div className="flex flex-col sm:flex-row items-center justify-center md:justify-start gap-2.5 text-blue-100 font-semibold text-xs sm:text-sm">
            <span className="flex items-center gap-1 bg-white/5 px-2.5 py-1 rounded-lg border border-white/5">
              📅 Trip Duration: 16-09-2026 to 19-09-2026
            </span>
            <span className="hidden sm:inline text-white/40">|</span>
            <span className="text-blue-200 font-medium">Destination: Goa, India</span>
          </div>
          <p className="text-blue-100/80 max-w-xl text-xs sm:text-sm font-medium leading-relaxed">
            Welcome to the Goa IV Finance Transparency Dashboard. View payments, verify expenses, and audit budget allocations in real-time.
          </p>
          <div className="flex flex-wrap justify-center md:justify-start gap-3 pt-2">
            <button
              onClick={triggerPDFDownload}
              disabled={downloadingPdf}
              className="flex items-center gap-2 px-5 py-2.5 bg-white text-blue-700 hover:bg-blue-50 font-bold rounded-xl text-xs transition-all shadow-lg hover:shadow-blue-500/10 cursor-pointer disabled:opacity-50 active:scale-95"
            >
              <Download className="w-4 h-4" />
              {downloadingPdf ? "Generating Report..." : "Download Finance PDF"}
            </button>
            <button
              onClick={loadData}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-white/5 text-blue-100 border border-white/10 hover:bg-white/10 rounded-xl text-xs font-semibold cursor-pointer transition-all active:scale-95"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh Feed
            </button>
          </div>
        </div>

        {/* Live Countdown Timer */}
        <div className="bg-white/5 backdrop-blur-xl rounded-3xl p-6 border border-white/10 w-full max-w-xs shrink-0 shadow-2xl text-center relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-purple-500/10 opacity-50 pointer-events-none"></div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-blue-300 mb-4 flex items-center justify-center gap-1.5 z-10 relative">
            <span>✈</span> COUNTDOWN TO DEPARTURE
          </p>
          {countdown.isExpired ? (
            <h3 className="text-xl font-extrabold text-emerald-400 animate-pulse z-10 relative">The Journey Has Started! 🏖</h3>
          ) : (
            <div className="grid grid-cols-4 gap-2 z-10 relative">
              <div className="flex flex-col bg-white/5 rounded-2xl py-3 border border-white/5">
                <span className="text-2xl md:text-3xl font-black text-white tracking-tight">{String(countdown.days).padStart(2, "0")}</span>
                <span className="text-[9px] text-blue-200/60 uppercase font-bold tracking-wider mt-1">Days</span>
              </div>
              <div className="flex flex-col bg-white/5 rounded-2xl py-3 border border-white/5">
                <span className="text-2xl md:text-3xl font-black text-white tracking-tight">{String(countdown.hours).padStart(2, "0")}</span>
                <span className="text-[9px] text-blue-200/60 uppercase font-bold tracking-wider mt-1">Hours</span>
              </div>
              <div className="flex flex-col bg-white/5 rounded-2xl py-3 border border-white/5">
                <span className="text-2xl md:text-3xl font-black text-white tracking-tight">{String(countdown.minutes).padStart(2, "0")}</span>
                <span className="text-[9px] text-blue-200/60 uppercase font-bold tracking-wider mt-1">Mins</span>
              </div>
              <div className="flex flex-col bg-white/5 rounded-2xl py-3 border border-white/5">
                <span className="text-2xl md:text-3xl font-black text-indigo-200 tracking-tight animate-pulse">{String(countdown.seconds).padStart(2, "0")}</span>
                <span className="text-[9px] text-blue-200/60 uppercase font-bold tracking-wider mt-1">Secs</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[40vh]">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-400 font-medium text-sm">Syncing with ledger...</p>
          </div>
        </div>
      ) : (
        <>
          {/* 2. 3-Installment Collection Progress (Dark Glassmorphism Style) */}
          <div className="bg-[#111827]/95 dark:bg-slate-900/60 border border-slate-800 text-white rounded-3xl p-6 shadow-2xl relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-purple-500/5 opacity-50 pointer-events-none"></div>
            
            <div className="relative z-10 flex flex-col gap-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-base font-extrabold text-white tracking-tight">
                    3-Installment Collection Progress
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5 font-semibold">
                    Status across {totalStudentsCount} enrolled students
                  </p>
                </div>
                {/* Micro-badge showing aggregate progress */}
                <div className="px-2.5 py-1 text-xs font-black bg-white/5 border border-white/10 rounded-lg text-slate-300">
                  Total: {collectionProgressPercent.toFixed(1)}%
                </div>
              </div>

              {/* Installments Progress Bars */}
              <div className="space-y-4 pt-1">
                {/* 1st Installment */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-300">1st Installment (Advance ₹{inst1Amt.toLocaleString("en-IN")})</span>
                    <span className="text-emerald-400 font-bold">{inst1Percent.toFixed(0)}% (₹{inst1Paid.toLocaleString("en-IN")})</span>
                  </div>
                  <div className="w-full bg-slate-800/80 h-3 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${inst1Percent}%` }}
                    />
                  </div>
                </div>

                {/* 2nd Installment */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-300">2nd Installment (₹{inst2Amt.toLocaleString("en-IN")})</span>
                    <span className="text-blue-400 font-bold">{inst2Percent.toFixed(0)}% (₹{inst2Paid.toLocaleString("en-IN")})</span>
                  </div>
                  <div className="w-full bg-slate-800/80 h-3 rounded-full overflow-hidden">
                    <div
                      className="bg-blue-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${inst2Percent}%` }}
                    />
                  </div>
                </div>

                {/* 3rd Installment */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-300">3rd Installment (₹{inst3Amt.toLocaleString("en-IN")})</span>
                    <span className="text-purple-400 font-bold">{inst3Percent.toFixed(0)}% (₹{inst3Paid.toLocaleString("en-IN")})</span>
                  </div>
                  <div className="w-full bg-slate-800/80 h-3 rounded-full overflow-hidden">
                    <div
                      className="bg-purple-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${inst3Percent}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3. Finance Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Overall Trip Budget Card */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Overall Trip Budget</span>
                <div className="p-2.5 bg-blue-500/10 text-blue-600 rounded-xl">
                  <Wallet className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  ₹{expectedAmount.toLocaleString("en-IN")}
                </h3>
                <p className="text-xs text-slate-400 mt-1 font-medium">
                  Target for {totalStudentsCount} Students (₹{(expectedAmount / (totalStudentsCount || 1)).toLocaleString("en-IN", {maximumFractionDigits: 0})} / head)
                </p>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Amount Collected</span>
                <div className="p-2.5 bg-emerald-500/10 text-emerald-600 rounded-xl">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  ₹{totalAmountCollected.toLocaleString("en-IN")}
                </h3>
                <p className="text-xs text-slate-400 mt-1 font-medium">Aggregate of all paid installments</p>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Expenses</span>
                <div className="p-2.5 bg-rose-500/10 text-rose-600 rounded-xl">
                  <Receipt className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  ₹{totalExpenses.toLocaleString("en-IN")}
                </h3>
                <p className="text-xs text-slate-400 mt-1 font-medium">Train, hotels, buses, food bills</p>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Current Balance</span>
                <div className="p-2.5 bg-indigo-500/10 text-indigo-600 rounded-xl">
                  <Wallet className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-4">
                <h3 className={`text-2xl font-extrabold ${netBalance >= 0 ? "text-slate-900 dark:text-white" : "text-rose-500"}`}>
                  ₹{netBalance.toLocaleString("en-IN")}
                </h3>
                <p className="text-xs text-slate-400 mt-1 font-medium">Funds in coordinator account</p>
              </div>
            </div>
          </div>

          {/* 4. Student Payment Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm space-y-5">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Student Payment Ledger
                </h3>
                <p className="text-xs text-slate-400 font-medium mt-0.5">
                  Confirm the installment audit statuses for the entire batch.
                </p>
              </div>
              {/* Search */}
              <div className="relative w-full md:max-w-xs">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search Roll Number or Name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 rounded-xl focus:border-blue-500 dark:focus:border-blue-400 outline-none text-slate-900 dark:text-white transition-all"
                />
              </div>
            </div>

            {/* Mobile view (stacked cards) */}
            <div className="md:hidden space-y-4">
              {filteredStudents.length > 0 ? (
                filteredStudents.map((student) => {
                  const pay1 = getInstallmentStatus(student.id, 1);
                  const pay2 = getInstallmentStatus(student.id, 2);
                  const pay3 = getInstallmentStatus(student.id, 3);
                  return (
                    <div key={student.id} className="p-4 bg-slate-50 dark:bg-slate-950/40 border border-slate-100 dark:border-slate-800/40 rounded-2xl space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-slate-400">Roll: {student.rollNumber}</span>
                        <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">{student.name}</h4>
                      </div>
                      
                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/50">
                        {/* Installment 1 */}
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Inst 1</span>
                          <button
                            onClick={() =>
                              setStatusModal({
                                isOpen: true,
                                studentName: student.name,
                                installment: 1,
                                status: pay1,
                              })
                            }
                            className={`w-full py-1.5 rounded-xl text-[10px] font-bold transition-all hover:scale-105
                              ${
                                pay1 === "Payment Done"
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                  : "bg-rose-500/10 text-rose-600 dark:text-rose-455"
                              }`}
                          >
                            {pay1 === "Payment Done" ? "🟢 Paid" : "🔴 Unpaid"}
                          </button>
                        </div>
                        {/* Installment 2 */}
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Inst 2</span>
                          <button
                            onClick={() =>
                              setStatusModal({
                                isOpen: true,
                                studentName: student.name,
                                installment: 2,
                                status: pay2,
                              })
                            }
                            className={`w-full py-1.5 rounded-xl text-[10px] font-bold transition-all hover:scale-105
                              ${
                                pay2 === "Payment Done"
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                  : "bg-rose-500/10 text-rose-600 dark:text-rose-455"
                              }`}
                          >
                            {pay2 === "Payment Done" ? "🟢 Paid" : "🔴 Unpaid"}
                          </button>
                        </div>
                        {/* Installment 3 */}
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Inst 3</span>
                          <button
                            onClick={() =>
                              setStatusModal({
                                isOpen: true,
                                studentName: student.name,
                                installment: 3,
                                status: pay3,
                              })
                            }
                            className={`w-full py-1.5 rounded-xl text-[10px] font-bold transition-all hover:scale-105
                              ${
                                pay3 === "Payment Done"
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                  : "bg-rose-500/10 text-rose-600 dark:text-rose-455"
                              }`}
                          >
                            {pay3 === "Payment Done" ? "🟢 Paid" : "🔴 Unpaid"}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="py-8 text-center text-slate-400 font-medium">
                  No students found matching "{searchQuery}"
                </div>
              )}
            </div>

            {/* Desktop view (table) */}
            <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800/50">
              <table className="w-full text-sm border-collapse text-left">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 text-slate-400 font-bold border-b border-slate-100 dark:border-slate-800/60">
                    <th className="px-5 py-4 font-semibold text-xs uppercase tracking-wider w-24">Roll Number</th>
                    <th className="px-5 py-4 font-semibold text-xs uppercase tracking-wider">Student Name</th>
                    <th className="px-5 py-4 font-semibold text-xs uppercase tracking-wider text-center w-36">1st Payment (₹{(settings.installment1Amount ?? 1000).toLocaleString()})</th>
                    <th className="px-5 py-4 font-semibold text-xs uppercase tracking-wider text-center w-36">2nd Payment (₹{(settings.installment2Amount ?? 3000).toLocaleString()})</th>
                    <th className="px-5 py-4 font-semibold text-xs uppercase tracking-wider text-center w-36">3rd Payment (₹{(settings.installment3Amount ?? 3500).toLocaleString()})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
                  {filteredStudents.length > 0 ? (
                    filteredStudents.map((student) => {
                      const pay1 = getInstallmentStatus(student.id, 1);
                      const pay2 = getInstallmentStatus(student.id, 2);
                      const pay3 = getInstallmentStatus(student.id, 3);

                      return (
                        <tr key={student.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                          <td className="px-5 py-3.5 font-bold text-slate-900 dark:text-white">{student.rollNumber}</td>
                          <td className="px-5 py-3.5 font-semibold text-slate-700 dark:text-slate-200">{student.name}</td>
                          {/* Installment 1 */}
                          <td className="px-5 py-3.5 text-center">
                            <button
                              onClick={() =>
                                setStatusModal({
                                  isOpen: true,
                                  studentName: student.name,
                                  installment: 1,
                                  status: pay1,
                                })
                              }
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all hover:scale-105 inline-flex items-center gap-1
                                ${
                                  pay1 === "Payment Done"
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                    : "bg-rose-500/10 text-rose-600 dark:text-rose-455"
                                }`}
                            >
                              <span>{pay1 === "Payment Done" ? "🟢 Paid" : "🔴 Not Paid"}</span>
                            </button>
                          </td>
                          {/* Installment 2 */}
                          <td className="px-5 py-3.5 text-center">
                            <button
                              onClick={() =>
                                setStatusModal({
                                  isOpen: true,
                                  studentName: student.name,
                                  installment: 2,
                                  status: pay2,
                                })
                              }
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all hover:scale-105 inline-flex items-center gap-1
                                ${
                                  pay2 === "Payment Done"
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                    : "bg-rose-500/10 text-rose-600 dark:text-rose-455"
                                }`}
                            >
                              <span>{pay2 === "Payment Done" ? "🟢 Paid" : "🔴 Not Paid"}</span>
                            </button>
                          </td>
                          {/* Installment 3 */}
                          <td className="px-5 py-3.5 text-center">
                            <button
                              onClick={() =>
                                setStatusModal({
                                  isOpen: true,
                                  studentName: student.name,
                                  installment: 3,
                                  status: pay3,
                                })
                              }
                              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all hover:scale-105 inline-flex items-center gap-1
                                ${
                                  pay3 === "Payment Done"
                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                    : "bg-rose-500/10 text-rose-600 dark:text-rose-455"
                                }`}
                            >
                              <span>{pay3 === "Payment Done" ? "🟢 Paid" : "🔴 Not Paid"}</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-16 text-center text-slate-400 font-medium">
                        No students found matching "{searchQuery}"
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* 5. Expense List & Expense Analytics */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Expense Table List (Recent Trip Transactions) */}
            <div className="lg:col-span-2 bg-[#111827]/95 dark:bg-slate-900/60 border border-slate-800 text-white rounded-3xl p-6 shadow-2xl relative overflow-hidden flex flex-col justify-between">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-purple-500/5 opacity-50 pointer-events-none"></div>
              
              <div className="relative z-10 w-full">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-base font-extrabold text-white tracking-tight">Recent Trip Transactions</h3>
                    <p className="text-xs text-slate-400 mt-0.5 font-semibold">Recorded by the student committee</p>
                  </div>
                  
                  {/* View All Button */}
                  <button
                    onClick={() => setShowAllExpenses(!showAllExpenses)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white font-bold border border-white/10 rounded-xl text-xs transition-all active:scale-95 cursor-pointer"
                  >
                    <span>{showAllExpenses ? "Show Less" : `View All (${expenses.length})`}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-300" />
                  </button>
                </div>

                <div className="overflow-x-auto mt-2">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800/80 text-slate-500 font-bold uppercase tracking-wider text-[9px]">
                        <th className="px-4 py-3">Expense Item</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3 text-center">Status</th>
                        <th className="px-4 py-3 text-center">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/30 text-slate-300">
                      {expenses.length > 0 ? (
                        (showAllExpenses ? expenses : expenses.slice(0, 3)).map((e) => {
                          const catDetails = getCategoryDetails(e.category);
                          return (
                            <tr key={e.id} className="hover:bg-white/5 transition-colors">
                              {/* Expense Item (Icon + Text) */}
                              <td className="px-4 py-3.5 font-semibold max-w-xs">
                                <div className="flex items-center gap-3">
                                  <div className={`p-2 rounded-xl shrink-0 ${catDetails.bgColor}`}>
                                    {catDetails.iconComponent}
                                  </div>
                                  <span className="text-white font-bold leading-snug">{e.title}</span>
                                </div>
                              </td>
                              
                              {/* Category */}
                              <td className={`px-4 py-3.5 font-bold ${catDetails.textColor}`}>
                                {catDetails.label}
                              </td>
                              
                              {/* Date */}
                              <td className="px-4 py-3.5 font-semibold text-slate-400">
                                {e.expenseDate}
                              </td>
                              
                              {/* Amount */}
                              <td className="px-4 py-3.5 font-extrabold text-white text-sm">
                                ₹{e.amount.toLocaleString("en-IN")}
                              </td>
                              
                              {/* Status */}
                              <td className="px-4 py-3.5 text-center">
                                <span className="inline-flex items-center px-2.5 py-1 text-[10px] font-bold bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20">
                                  Paid
                                </span>
                              </td>
                              
                              {/* Receipt */}
                              <td className="px-4 py-3.5 text-center">
                                {e.billLink ? (
                                  <a
                                    href={e.billLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-750 text-white font-bold rounded-xl transition-colors cursor-pointer border border-slate-700 text-[10px]"
                                  >
                                    <FileText className="w-3.5 h-3.5 text-slate-300" />
                                    View
                                  </a>
                                ) : (
                                  <button
                                    disabled
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-850 text-slate-500 font-bold rounded-xl border border-slate-800 text-[10px] cursor-not-allowed"
                                  >
                                    <FileText className="w-3.5 h-3.5 text-slate-600" />
                                    None
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={6} className="py-16 text-center text-slate-500 font-medium">
                            No expenses registered yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Expense Analytics Charts */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm flex flex-col">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">Expense Analytics</h3>
                <p className="text-xs text-slate-400 font-medium mb-4">Allocation profile by key categories.</p>
              </div>

              {expenses.length > 0 ? (
                <>
                  <div className="relative w-full" style={{ minHeight: "220px", maxHeight: "280px" }}>
                    <Doughnut data={chartData} options={chartOptions} />
                  </div>
                  {/* Category breakdown list */}
                  <div className="mt-4 space-y-2 border-t border-slate-100 dark:border-slate-800/50 pt-4">
                    {Object.entries(expenseCategories)
                      .filter(([, val]) => val > 0)
                      .sort(([, a], [, b]) => b - a)
                      .map(([cat, val]) => {
                        const total = Object.values(expenseCategories).reduce((a, b) => a + b, 0);
                        const pct = total > 0 ? ((val / total) * 100).toFixed(1) : "0";
                        return (
                          <div key={cat} className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-700 dark:text-slate-300">{cat}</span>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-slate-400">{pct}%</span>
                              <span className="font-extrabold text-slate-900 dark:text-white">₹{val.toLocaleString("en-IN")}</span>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-400 gap-1 py-16">
                  <AlertCircle className="w-6 h-6 text-slate-300" />
                  <span className="text-xs font-semibold">No expense records found.</span>
                </div>
              )}
            </div>
          </div>

          {/* 6. Updates & Announcement Feed */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
              <Megaphone className="w-5 h-5 text-blue-600" />
              Latest Announcements
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {announcements.length > 0 ? (
                announcements.map((ann) => (
                  <div
                    key={ann.id}
                    className="p-5 bg-slate-50 dark:bg-slate-950/40 rounded-2xl border border-slate-100/50 dark:border-slate-800/50 hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">{ann.title}</h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                        {ann.content}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-[10px] font-bold text-slate-400 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {typeof ann.createdAt === "object" && ann.createdAt?.seconds
                        ? new Date(ann.createdAt.seconds * 1000).toLocaleDateString()
                        : typeof ann.createdAt === "string"
                        ? new Date(ann.createdAt).toLocaleDateString()
                        : "Date Unavailable"}
                    </div>
                  </div>
                ))
              ) : (
                <div className="md:col-span-3 py-16 text-center text-slate-400 font-medium">
                  No announcements published yet.
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Payment installment click popup modal */}
      {statusModal.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 p-6 max-w-sm w-full shadow-2xl space-y-4 animate-modal-slide-up text-center">
            <h4 className="text-base font-extrabold text-slate-900 dark:text-white">Payment Status Audit</h4>
            <div className="py-2 space-y-1">
              <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Student Name</p>
              <p className="text-sm font-extrabold text-slate-800 dark:text-slate-200">{statusModal.studentName}</p>
            </div>
            <div className="grid grid-cols-2 gap-4 py-2 border-y border-slate-50 dark:border-slate-800/80">
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase">Installment</p>
                <p className="text-sm font-extrabold text-slate-800 dark:text-slate-100">#{statusModal.installment}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase">Audit Result</p>
                <p
                  className={`text-sm font-extrabold ${
                    statusModal.status === "Payment Done" ? "text-emerald-500" : "text-rose-500"
                  }`}
                >
                  {statusModal.status === "Payment Done" ? "Paid" : "Not Paid"}
                </p>
              </div>
            </div>
            <button
              onClick={() => setStatusModal({ ...statusModal, isOpen: false })}
              className="w-full py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Student Portal Login Modal */}
      {isStudentLoginOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 p-6 max-w-sm w-full shadow-2xl space-y-4 animate-modal-slide-up">
            <div className="text-center space-y-1">
              <h4 className="text-base font-extrabold text-slate-900 dark:text-white">Student Portal Access</h4>
              <p className="text-[11px] text-slate-400 font-semibold">Enter your credentials to view your personal ledger</p>
            </div>
            
            <form onSubmit={handleStudentLoginSubmit} className="space-y-4">
              {loginError && (
                <div className="p-3 text-xs font-semibold bg-rose-500/15 border border-rose-500/20 text-rose-600 dark:text-rose-400 rounded-xl">
                  {loginError}
                </div>
              )}
              
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Roll Number
                </label>
                <input
                  type="text"
                  value={studentRoll}
                  onChange={(e) => setStudentRoll(e.target.value)}
                  placeholder="e.g. 35"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 focus:border-blue-500 dark:focus:border-blue-400 outline-none text-slate-900 dark:text-white text-xs font-semibold transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Full Name (As Registered)
                </label>
                <input
                  type="text"
                  value={studentNameInput}
                  onChange={(e) => setStudentNameInput(e.target.value)}
                  placeholder="e.g. JOYAL JESTIN"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 focus:border-blue-500 dark:focus:border-blue-400 outline-none text-slate-900 dark:text-white text-xs font-semibold transition-all"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsStudentLoginOpen(false);
                    setLoginError("");
                  }}
                  className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loginSubmitting}
                  className="flex-grow py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-xl text-xs transition-all shadow-md shadow-blue-500/10 cursor-pointer disabled:opacity-50"
                >
                  {loginSubmitting ? "Verifying..." : "Access Ledger"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
