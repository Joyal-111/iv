import { supabase, isSupabaseConfigured } from "./supabase";
import { hashPassword } from "./hash";

// Define Types
export type Student = {
  id: string;
  rollNumber: string;
  name: string;
  department: string;
  phone: string;
  totalFee: number;
  paidAmount: number;
  pendingAmount: number;
};

export type Payment = {
  id: string;
  studentId: string;
  installmentNumber: number; // 1, 2, 3
  status: "Payment Done" | "Not Paid";
};

export type Expense = {
  id: string;
  title: string; // maps to expense_name
  category: string;
  amount: number;
  expenseDate: string; // maps to date
  billLink: string; // maps to google_drive_bill_link
};

export type Announcement = {
  id: string;
  title: string;
  content: string; // maps to description
  createdAt: { seconds: number } | string; // date
};

export type IVConfig = {
  ivDate: string;
  expectedAmount: number;
  overrideTotalPaid?: number | null;
  overrideTotalExpenses?: number | null;
  overrideNetBalance?: number | null;
  installment1Amount?: number;
  installment2Amount?: number;
  installment3Amount?: number;
};

// -------------------------------------------------------------
// LOCAL STORAGE MOCK SEED DATA & FUNCTIONS
// -------------------------------------------------------------

const DEFAULT_STUDENTS = [
  { rollNumber: "1", name: "AAMIR AZEEZ" },
  { rollNumber: "2", name: "ABHIRAMI P BIJU" },
  { rollNumber: "3", name: "ABHISHEK T K" },
  { rollNumber: "4", name: "ABIN SAJI" },
  { rollNumber: "5", name: "ADITHYANATH P V" },
  { rollNumber: "6", name: "AKSHAYA DILEEP" },
  { rollNumber: "7", name: "ALAN SAJEEV" },
  { rollNumber: "8", name: "ALEN JOSE MATHEW" },
  { rollNumber: "9", name: "ALEX WILSON" },
  { rollNumber: "10", name: "ALI IHSAN RIYAS" },
  { rollNumber: "11", name: "AMITHA SANTHOSH" },
  { rollNumber: "12", name: "ANNA AJAY" },
  { rollNumber: "13", name: "ANUSHA K B" },
  { rollNumber: "14", name: "APPU VIJAYAN" },
  { rollNumber: "15", name: "ARCHANA ANILKUMAR" },
  { rollNumber: "16", name: "ARUNIMA ANIL" },
  { rollNumber: "17", name: "ASWATHY RAJAN" },
  { rollNumber: "18", name: "ASWIN S" },
  { rollNumber: "19", name: "C K MUHAMMED SINAN" },
  { rollNumber: "20", name: "DIVYA P SAJI" },
  { rollNumber: "21", name: "EDWIN PIOUSON" },
  { rollNumber: "22", name: "EDWIN THOMAS" },
  { rollNumber: "23", name: "ELWIN THADATHIL" },
  { rollNumber: "24", name: "FARHAN KABEER" },
  { rollNumber: "25", name: "FAZIN RAHMAN N" },
  { rollNumber: "26", name: "GEO JOMI" },
  { rollNumber: "27", name: "GEORGE TOM" },
  { rollNumber: "28", name: "GODWIN ROY" },
  { rollNumber: "29", name: "HANNA MARIAM JOY" },
  { rollNumber: "30", name: "HEGAL MARGRET" },
  { rollNumber: "31", name: "HIMA K" },
  { rollNumber: "32", name: "ISHIN ISAAC" },
  { rollNumber: "33", name: "JERIN JOICE" },
  { rollNumber: "34", name: "JESWIN GIGO" },
  { rollNumber: "35", name: "JOYAL JESTIN" },
  { rollNumber: "36", name: "KEERTHANA SANTHOSH" },
  { rollNumber: "37", name: "KEVIN THOMSON" },
  { rollNumber: "38", name: "KRISHNANAND MANOJ" },
  { rollNumber: "39", name: "KRISHNA PRIYA K S" },
  { rollNumber: "40", name: "KURIAS BIJU" },
  { rollNumber: "41", name: "LIS MARIA BENOY" },
  { rollNumber: "42", name: "LIYA SHIBU" },
  { rollNumber: "43", name: "LIZ ANN TOAS" },
  { rollNumber: "44", name: "MARTIN THOMAS MANAYANI" },
  { rollNumber: "45", name: "MIKHA MARTIN" },
  { rollNumber: "46", name: "MILAN LALU" },
  { rollNumber: "47", name: "MILSA MARIA HANCIL" },
  { rollNumber: "48", name: "MUHAMMED ARSHAD K H" },
  { rollNumber: "49", name: "MUHAMMED SALEEM SHEEFER" },
  { rollNumber: "50", name: "NANDANA BIJU" },
  { rollNumber: "51", name: "NEERAJA SUNIL" },
  { rollNumber: "52", name: "PAUL BABU" },
  { rollNumber: "53", name: "SANDRA TREESA MANOJ" },
  { rollNumber: "54", name: "SARATH V SASI" },
  { rollNumber: "55", name: "SILNA NASSAR" },
  { rollNumber: "56", name: "SREEKUTTY AJISH" },
  { rollNumber: "57", name: "TOJ T JOJO" },
  { rollNumber: "58", name: "T S SREERAG" },
  { rollNumber: "59", name: "UJJWAL JOJY" },
  { rollNumber: "60", name: "VARGHESE BIJU KATTARUKUDY" },
  { rollNumber: "61", name: "VIVEK RAJEEV" },
];

const DEFAULT_EXPENSES = [
  {
    id: "exp_1",
    title: "IRCTC Train Bookings (Round Trip)",
    category: "Train",
    amount: 145000,
    expenseDate: "2026-07-15",
    billLink: "https://drive.google.com/file/d/1A2B3C4D5E6F7G8H9I0J/view",
  },
  {
    id: "exp_2",
    title: "Hotel Holiday Inn Goa Advance Booking",
    category: "Hotel",
    amount: 110000,
    expenseDate: "2026-07-20",
    billLink: "https://drive.google.com/file/d/1K2L3M4N5O6P7Q8R9S0T/view",
  },
  {
    id: "exp_3",
    title: "Luxury Tourist Bus Rental (Advance)",
    category: "Bus",
    amount: 45000,
    expenseDate: "2026-07-22",
    billLink: "https://drive.google.com/file/d/1U2V3W4X5Y6Z7A8B9C0D/view",
  },
  {
    id: "exp_4",
    title: "Industrial Visit Entry Permits & Coordinator Charges",
    category: "Other Expenses",
    amount: 15000,
    expenseDate: "2026-07-25",
    billLink: "https://drive.google.com/file/d/1E2F3G4H5I6J7K8L9M0N/view",
  },
  {
    id: "exp_5",
    title: "Student Evening Buffet Catering (Day 1)",
    category: "Food",
    amount: 25000,
    expenseDate: "2026-07-28",
    billLink: "https://drive.google.com/file/d/1Q2R3S4T5U6V7W8X9Y0Z/view",
  }
];

const DEFAULT_ANNOUNCEMENTS = [
  {
    id: "ann_1",
    title: "Train Tickets Booked",
    content: "Confirming that round-trip train tickets have been booked for all 61 students. Copy of the group ticket is attached.",
    createdAt: { seconds: Date.now() / 1000 - 86400 * 3 },
  },
  {
    id: "ann_2",
    title: "Hotel Bookings Confirmed",
    content: "We have confirmed rooms at Holiday Inn Goa. Rooms are allocated on a 3-sharing basis.",
    createdAt: { seconds: Date.now() / 1000 - 86400 * 2 },
  },
  {
    id: "ann_3",
    title: "First Installment Payment Deadline",
    content: "Please pay the 1st Installment (₹3,000) by the end of this week to finalize booking manifests.",
    createdAt: { seconds: Date.now() / 1000 - 86400 * 1 },
  }
];

// Initialize Mock database
const initMockDB = () => {
  if (typeof window === "undefined") return;

  const storedStudentsRaw = localStorage.getItem("goa_iv_students");
  let needsReset = false;
  if (storedStudentsRaw) {
    try {
      const students = JSON.parse(storedStudentsRaw);
      if (students.length > 0 && (students[0].totalFee !== 7500 || !students[0].totalFee)) {
        needsReset = true;
      }
    } catch (e) {
      needsReset = true;
    }
  }

  if (!storedStudentsRaw || needsReset) {
    const seededStudents = DEFAULT_STUDENTS.map(s => ({
      id: "student_" + s.rollNumber,
      rollNumber: s.rollNumber,
      name: s.name,
      department: "Computer Science",
      phone: "+91 90000 000" + s.rollNumber.padStart(2, "0"),
      totalFee: 7500,
    }));
    localStorage.setItem("goa_iv_students", JSON.stringify(seededStudents));

    // Seed mock payment installments (1st Paid, others Unpaid)
    const seededPayments: Payment[] = [];
    seededStudents.forEach((student, idx) => {
      seededPayments.push({
        id: `pay_${student.rollNumber}_1`,
        studentId: student.id,
        installmentNumber: 1,
        status: "Payment Done",
      });

      seededPayments.push({
        id: `pay_${student.rollNumber}_2`,
        studentId: student.id,
        installmentNumber: 2,
        status: "Not Paid",
      });

      seededPayments.push({
        id: `pay_${student.rollNumber}_3`,
        studentId: student.id,
        installmentNumber: 3,
        status: "Not Paid",
      });
    });
    localStorage.setItem("goa_iv_payments", JSON.stringify(seededPayments));
    localStorage.setItem("goa_iv_expenses", JSON.stringify(DEFAULT_EXPENSES));
    localStorage.setItem("goa_iv_announcements", JSON.stringify(DEFAULT_ANNOUNCEMENTS));
    localStorage.setItem(
      "goa_iv_settings",
      JSON.stringify({
        ivDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
        expectedAmount: 457500,
        overrideTotalPaid: null,
        overrideTotalExpenses: null,
        overrideNetBalance: null,
        installment1Amount: 1000,
        installment2Amount: 3000,
        installment3Amount: 3500,
      })
    );

    // Seed default admins
    const seededAdmins = [
      { id: "admin_1", username: "admin", passwordHash: hashPassword("admin"), role: "admin" },
      { id: "admin_2", username: "ABIN SAJI", passwordHash: hashPassword("brep_s5_csc"), role: "admin" },
      { id: "admin_3", username: "JOYAL JESTIN", passwordHash: hashPassword("joyal987???"), role: "admin" }
    ];
    localStorage.setItem("goa_iv_admins", JSON.stringify(seededAdmins));
  }
};

// Local storage helpers
const getLocal = (key: string): any[] => {
  if (typeof window === "undefined") return [];
  initMockDB();
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : [];
};

const setLocal = (key: string, data: any) => {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(data));
};

// Calculate personal student financials based on their payment records
const computeStudentData = (student: any, paymentsList: Payment[]): Student => {
  const studentPayments = paymentsList.filter(p => p.studentId === student.id);
  let paidAmount = 0;
  const totalFee = student.totalFee || 7500;

  // Retrieve custom installment amounts from local storage settings fallback
  let inst1 = 1000;
  let inst2 = 3000;
  let inst3 = 3500;
  if (typeof window !== "undefined") {
    const settingsRaw = localStorage.getItem("goa_iv_settings");
    if (settingsRaw) {
      try {
        const settings = JSON.parse(settingsRaw);
        if (settings.installment1Amount !== undefined) inst1 = Number(settings.installment1Amount);
        if (settings.installment2Amount !== undefined) inst2 = Number(settings.installment2Amount);
        if (settings.installment3Amount !== undefined) inst3 = Number(settings.installment3Amount);
      } catch (e) {}
    }
  }

  studentPayments.forEach(p => {
    if (p.status === "Payment Done") {
      if (p.installmentNumber === 1) paidAmount += inst1;
      else if (p.installmentNumber === 2) paidAmount += inst2;
      else if (p.installmentNumber === 3) paidAmount += inst3;
    }
  });

  return {
    id: student.id,
    rollNumber: student.rollNumber,
    name: student.name,
    department: student.department || "Computer Science",
    phone: student.phone || "",
    totalFee,
    paidAmount,
    pendingAmount: totalFee - paidAmount,
  };
};

// -------------------------------------------------------------
// DATABASE SERVICE EXPORTS (Live Python API + Live Supabase + Mock Router)
// -------------------------------------------------------------

const getApiUrl = () => {
  return process.env.NEXT_PUBLIC_PYTHON_API_URL || "http://localhost:8000";
};

async function apiFetch(endpoint: string, options: RequestInit = {}): Promise<any> {
  const url = `${getApiUrl()}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `API error: ${response.status} ${response.statusText}`);
  }
  return response.json();
}

export const getStudentsList = async (): Promise<Student[]> => {
  try {
    return await apiFetch("/api/students");
  } catch (err) {
    console.warn("Python API getStudentsList failed, falling back to local/Supabase:", err);
    if (isSupabaseConfigured()) {
      const { data: students, error: studentErr } = await supabase
        .from("students")
        .select("*")
        .order("roll_number", { ascending: true });

      const { data: payments, error: paymentErr } = await supabase
        .from("payments")
        .select("*");

      if (studentErr || paymentErr) {
        console.error("Supabase students error:", studentErr || paymentErr);
        throw new Error("Failed to load students from Supabase.");
      }

      const payList = (payments || []).map(p => ({
        id: p.id,
        studentId: p.student_id,
        installmentNumber: p.installment_number,
        status: p.status as "Payment Done" | "Not Paid",
      }));

      return (students || []).map(s => {
        const studentObj = {
          id: s.id,
          rollNumber: s.roll_number,
          name: s.name,
          department: s.department,
          phone: s.phone,
        };
        return computeStudentData(studentObj, payList);
      });
    } else {
      const students = getLocal("goa_iv_students");
      const payments = getLocal("goa_iv_payments");
      return students.map(s => computeStudentData(s, payments));
    }
  }
};

export const addStudentProfile = async (
  rollNumber: string,
  name: string,
  department: string = "Computer Science",
  phone: string = "",
  totalFee: number = 7500
): Promise<Student> => {
  try {
    return await apiFetch("/api/students", {
      method: "POST",
      body: JSON.stringify({ rollNumber, name, department, phone, totalFee }),
    });
  } catch (err) {
    console.warn("Python API addStudentProfile failed, falling back:", err);
    if (isSupabaseConfigured()) {
      const { data: student, error: studentErr } = await supabase
        .from("students")
        .insert([{ roll_number: rollNumber, name: name, department, phone, total_fee: totalFee }])
        .select()
        .single();

      if (studentErr || !student) {
        throw new Error(studentErr?.message || "Failed to add student in Supabase.");
      }

      const defaultPayments = [
        { student_id: student.id, installment_number: 1, status: "Not Paid" },
        { student_id: student.id, installment_number: 2, status: "Not Paid" },
        { student_id: student.id, installment_number: 3, status: "Not Paid" }
      ];

      const { error: paymentErr } = await supabase
        .from("payments")
        .insert(defaultPayments);

      if (paymentErr) {
        console.error("Failed to seed default payments in Supabase:", paymentErr);
      }

      return computeStudentData(
        { id: student.id, rollNumber: student.roll_number, name: student.name, department: student.department, phone: student.phone },
        defaultPayments.map((p, idx) => ({
          id: `pay_${student.id}_${idx+1}`,
          studentId: student.id,
          installmentNumber: p.installment_number,
          status: "Not Paid",
        }))
      );
    } else {
      const students = getLocal("goa_iv_students");
      const payments = getLocal("goa_iv_payments");

      if (students.find(s => s.rollNumber === rollNumber)) {
        throw new Error(`Roll Number ${rollNumber} already exists.`);
      }

      const newStudent = {
        id: "student_" + Date.now(),
        rollNumber,
        name,
        department,
        phone,
      };

      students.push(newStudent);
      setLocal("goa_iv_students", students);

      const newPayments: Payment[] = [
        { id: `pay_${newStudent.id}_1`, studentId: newStudent.id, installmentNumber: 1, status: "Not Paid" },
        { id: `pay_${newStudent.id}_2`, studentId: newStudent.id, installmentNumber: 2, status: "Not Paid" },
        { id: `pay_${newStudent.id}_3`, studentId: newStudent.id, installmentNumber: 3, status: "Not Paid" }
      ];
      payments.push(...newPayments);
      setLocal("goa_iv_payments", payments);

      return computeStudentData(newStudent, payments);
    }
  }
};

export const updateStudentProfile = async (
  id: string,
  rollNumber: string,
  name: string,
  department: string,
  phone: string,
  totalFee: number,
  paidAmount: number,
  pendingAmount: number
): Promise<void> => {
  try {
    await apiFetch(`/api/students/${id}`, {
      method: "PUT",
      body: JSON.stringify({ rollNumber, name, department, phone, totalFee, paidAmount, pendingAmount }),
    });
  } catch (err) {
    console.warn("Python API updateStudentProfile failed, falling back:", err);
    if (isSupabaseConfigured()) {
      const { error } = await supabase
        .from("students")
        .update({ roll_number: rollNumber, name: name, department, phone, total_fee: totalFee, paid_amount: paidAmount, pending_amount: pendingAmount })
        .eq("id", id);
      if (error) throw new Error(error.message);
    } else {
      const students = getLocal("goa_iv_students");
      const idx = students.findIndex(s => s.id === id);
      if (idx !== -1) {
        students[idx].rollNumber = rollNumber;
        students[idx].name = name;
        students[idx].department = department;
        students[idx].phone = phone;
        students[idx].totalFee = totalFee;
        students[idx].paidAmount = paidAmount;
        students[idx].pendingAmount = pendingAmount;
        setLocal("goa_iv_students", students);
      }
    }
  }
};

export const deleteStudentProfile = async (id: string): Promise<void> => {
  try {
    await apiFetch(`/api/students/${id}`, {
      method: "DELETE",
    });
  } catch (err) {
    console.warn("Python API deleteStudentProfile failed, falling back:", err);
    if (isSupabaseConfigured()) {
      const { error } = await supabase
        .from("students")
        .delete()
        .eq("id", id);
      if (error) throw new Error(error.message);
    } else {
      const students = getLocal("goa_iv_students");
      const payments = getLocal("goa_iv_payments");

      setLocal("goa_iv_students", students.filter(s => s.id !== id));
      setLocal("goa_iv_payments", payments.filter(p => p.studentId !== id));
    }
  }
};

// -------------------------------------------------------------
// PAYMENTS MANAGEMENT
// -------------------------------------------------------------

export const getPaymentsList = async (): Promise<Payment[]> => {
  try {
    return await apiFetch("/api/payments");
  } catch (err) {
    console.warn("Python API getPaymentsList failed, falling back:", err);
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.from("payments").select("*");
      if (error) throw new Error(error.message);
      return (data || []).map(p => ({
        id: p.id,
        studentId: p.student_id,
        installmentNumber: p.installment_number,
        status: p.status as "Payment Done" | "Not Paid",
      }));
    } else {
      return getLocal("goa_iv_payments");
    }
  }
};

export const updateInstallmentStatus = async (
  studentId: string,
  installmentNumber: number,
  status: "Payment Done" | "Not Paid"
): Promise<void> => {
  try {
    await apiFetch("/api/payments", {
      method: "POST",
      body: JSON.stringify({ studentId, installmentNumber, status }),
    });
  } catch (err) {
    console.warn("Python API updateInstallmentStatus failed, falling back:", err);
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from("payments")
        .update({ status })
        .eq("student_id", studentId)
        .eq("installment_number", installmentNumber)
        .select();

      if (error) throw new Error(error.message);

      if (!data || data.length === 0) {
        const { error: insertErr } = await supabase
          .from("payments")
          .insert([{ student_id: studentId, installment_number: installmentNumber, status }]);
        if (insertErr) throw new Error(insertErr.message);
      }
    } else {
      const payments = getLocal("goa_iv_payments");
      const idx = payments.findIndex(
        p => p.studentId === studentId && p.installmentNumber === installmentNumber
      );

      if (idx !== -1) {
        payments[idx].status = status;
      } else {
        payments.push({
          id: `pay_${studentId}_${installmentNumber}_${Date.now()}`,
          studentId,
          installmentNumber,
          status,
        });
      }
      setLocal("goa_iv_payments", payments);
    }
  }
};

// -------------------------------------------------------------
// EXPENSES MANAGEMENT
// -------------------------------------------------------------

export const getExpensesList = async (): Promise<Expense[]> => {
  try {
    return await apiFetch("/api/expenses");
  } catch (err) {
    console.warn("Python API getExpensesList failed, falling back:", err);
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from("expenses")
        .select("*")
        .order("date", { ascending: false });
      if (error) throw new Error(error.message);
      return (data || []).map(e => ({
        id: e.id,
        title: e.expense_name,
        category: e.category,
        amount: Number(e.amount),
        expenseDate: e.date,
        billLink: e.google_drive_bill_link || "",
      }));
    } else {
      return getLocal("goa_iv_expenses");
    }
  }
};

export const addExpenseItem = async (
  title: string,
  category: string,
  amount: number,
  expenseDate: string,
  billLink: string
): Promise<Expense> => {
  try {
    return await apiFetch("/api/expenses", {
      method: "POST",
      body: JSON.stringify({ title, category, amount, expenseDate, billLink }),
    });
  } catch (err) {
    console.warn("Python API addExpenseItem failed, falling back:", err);
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from("expenses")
        .insert([
          {
            expense_name: title,
            category,
            amount,
            date: expenseDate,
            google_drive_bill_link: billLink,
          },
        ])
        .select()
        .single();

      if (error || !data) throw new Error(error?.message || "Failed to log expense in Supabase.");
      return {
        id: data.id,
        title: data.expense_name,
        category: data.category,
        amount: Number(data.amount),
        expenseDate: data.date,
        billLink: data.google_drive_bill_link || "",
      };
    } else {
      const expenses = getLocal("goa_iv_expenses");
      const newExp = {
        id: "exp_" + Date.now(),
        title,
        category,
        amount,
        expenseDate,
        billLink,
      };
      expenses.push(newExp);
      setLocal("goa_iv_expenses", expenses);
      return newExp;
    }
  }
};

export const updateExpenseItem = async (
  id: string,
  title: string,
  category: string,
  amount: number,
  expenseDate: string,
  billLink: string
): Promise<void> => {
  try {
    await apiFetch(`/api/expenses/${id}`, {
      method: "PUT",
      body: JSON.stringify({ title, category, amount, expenseDate, billLink }),
    });
  } catch (err) {
    console.warn("Python API updateExpenseItem failed, falling back:", err);
    if (isSupabaseConfigured()) {
      const { error } = await supabase
        .from("expenses")
        .update({
          expense_name: title,
          category,
          amount,
          date: expenseDate,
          google_drive_bill_link: billLink,
        })
        .eq("id", id);
      if (error) throw new Error(error.message);
    } else {
      const expenses = getLocal("goa_iv_expenses");
      const idx = expenses.findIndex(e => e.id === id);
      if (idx !== -1) {
        expenses[idx] = { id, title, category, amount, expenseDate, billLink };
        setLocal("goa_iv_expenses", expenses);
      }
    }
  }
};

export const deleteExpenseItem = async (id: string): Promise<void> => {
  try {
    await apiFetch(`/api/expenses/${id}`, {
      method: "DELETE",
    });
  } catch (err) {
    console.warn("Python API deleteExpenseItem failed, falling back:", err);
    if (isSupabaseConfigured()) {
      const { error } = await supabase.from("expenses").delete().eq("id", id);
      if (error) throw new Error(error.message);
    } else {
      const expenses = getLocal("goa_iv_expenses");
      setLocal("goa_iv_expenses", expenses.filter(e => e.id !== id));
    }
  }
};

// -------------------------------------------------------------
// ANNOUNCEMENTS MANAGEMENT
// -------------------------------------------------------------

export const getAnnouncementsList = async (): Promise<Announcement[]> => {
  try {
    return await apiFetch("/api/announcements");
  } catch (err) {
    console.warn("Python API getAnnouncementsList failed, falling back:", err);
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from("announcements")
        .select("*")
        .order("date", { ascending: false });
      if (error) throw new Error(error.message);
      return (data || []).map(a => ({
        id: a.id,
        title: a.title,
        content: a.description,
        createdAt: a.date,
      }));
    } else {
      return getLocal("goa_iv_announcements");
    }
  }
};

export const addAnnouncementItem = async (title: string, content: string): Promise<Announcement> => {
  try {
    return await apiFetch("/api/announcements", {
      method: "POST",
      body: JSON.stringify({ title, content }),
    });
  } catch (err) {
    console.warn("Python API addAnnouncementItem failed, falling back:", err);
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from("announcements")
        .insert([{ title, description: content }])
        .select()
        .single();

      if (error || !data) throw new Error(error?.message || "Failed to log announcement.");
      return {
        id: data.id,
        title: data.title,
        content: data.description,
        createdAt: data.date,
      };
    } else {
      const announcements = getLocal("goa_iv_announcements");
      const newAnn = {
        id: "ann_" + Date.now(),
        title,
        content,
        createdAt: { seconds: Date.now() / 1000 },
      };
      announcements.unshift(newAnn);
      setLocal("goa_iv_announcements", announcements);
      return newAnn;
    }
  }
};

export const deleteAnnouncementItem = async (id: string): Promise<void> => {
  try {
    await apiFetch(`/api/announcements/${id}`, {
      method: "DELETE",
    });
  } catch (err) {
    console.warn("Python API deleteAnnouncementItem failed, falling back:", err);
    if (isSupabaseConfigured()) {
      const { error } = await supabase.from("announcements").delete().eq("id", id);
      if (error) throw new Error(error.message);
    } else {
      const announcements = getLocal("goa_iv_announcements");
      setLocal("goa_iv_announcements", announcements.filter(a => a.id !== id));
    }
  }
};

// -------------------------------------------------------------
// SETTINGS MANAGEMENT
// -------------------------------------------------------------

export const getSettingsConfig = async (): Promise<IVConfig> => {
  try {
    return await apiFetch("/api/settings");
  } catch (err) {
    console.warn("Python API getSettingsConfig failed, falling back:", err);
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from("settings")
        .select("*")
        .eq("id", 1)
        .single();

      if (error) {
        console.warn("Could not load Settings from Supabase:", error.message);
        return {
          ivDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
          expectedAmount: 457500,
          overrideTotalPaid: null,
          overrideTotalExpenses: null,
          overrideNetBalance: null,
          installment1Amount: 1000,
          installment2Amount: 3000,
          installment3Amount: 3500,
        };
      }

      return {
        ivDate: data.iv_date,
        expectedAmount: Number(data.expected_amount),
        overrideTotalPaid: data.override_total_paid != null ? Number(data.override_total_paid) : null,
        overrideTotalExpenses: data.override_total_expenses != null ? Number(data.override_total_expenses) : null,
        overrideNetBalance: data.override_net_balance != null ? Number(data.override_net_balance) : null,
        installment1Amount: data.installment_1_amount != null ? Number(data.installment_1_amount) : 1000,
        installment2Amount: data.installment_2_amount != null ? Number(data.installment_2_amount) : 3000,
        installment3Amount: data.installment_3_amount != null ? Number(data.installment_3_amount) : 3500,
      };
    } else {
      initMockDB();
      const settings = localStorage.getItem("goa_iv_settings");
      if (settings) {
        const parsed = JSON.parse(settings);
        return {
          ivDate: parsed.ivDate,
          expectedAmount: parsed.expectedAmount,
          overrideTotalPaid: parsed.overrideTotalPaid !== undefined ? parsed.overrideTotalPaid : null,
          overrideTotalExpenses: parsed.overrideTotalExpenses !== undefined ? parsed.overrideTotalExpenses : null,
          overrideNetBalance: parsed.overrideNetBalance !== undefined ? parsed.overrideNetBalance : null,
          installment1Amount: parsed.installment1Amount !== undefined ? parsed.installment1Amount : 1000,
          installment2Amount: parsed.installment2Amount !== undefined ? parsed.installment2Amount : 3000,
          installment3Amount: parsed.installment3Amount !== undefined ? parsed.installment3Amount : 3500,
        };
      }
      return {
        ivDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
        expectedAmount: 457500,
        overrideTotalPaid: null,
        overrideTotalExpenses: null,
        overrideNetBalance: null,
        installment1Amount: 1000,
        installment2Amount: 3000,
        installment3Amount: 3500,
      };
    }
  }
};

export const getSystemTime = async (): Promise<{ iso: string; timestamp: number }> => {
  try {
    return await apiFetch("/api/systime");
  } catch (err) {
    console.warn("Python API getSystemTime failed, falling back to local client clock:", err);
    const now = Date.now();
    return {
      iso: new Date(now).toISOString(),
      timestamp: now,
    };
  }
};

export const updateSettingsConfig = async (
  ivDate: string,
  expectedAmount: number,
  overrideTotalPaid: number | null = null,
  overrideTotalExpenses: number | null = null,
  overrideNetBalance: number | null = null,
  installment1Amount: number = 1000,
  installment2Amount: number = 3000,
  installment3Amount: number = 3500
): Promise<void> => {
  try {
    await apiFetch("/api/settings", {
      method: "PUT",
      body: JSON.stringify({ ivDate, expectedAmount, overrideTotalPaid, overrideTotalExpenses, overrideNetBalance, installment1Amount, installment2Amount, installment3Amount }),
    });
  } catch (err) {
    console.warn("Python API updateSettingsConfig failed, falling back:", err);
    if (isSupabaseConfigured()) {
      const { error } = await supabase
        .from("settings")
        .upsert({
          id: 1,
          iv_date: ivDate,
          expected_amount: expectedAmount,
          override_total_paid: overrideTotalPaid,
          override_total_expenses: overrideTotalExpenses,
          override_net_balance: overrideNetBalance,
          installment_1_amount: installment1Amount,
          installment_2_amount: installment2Amount,
          installment_3_amount: installment3Amount,
          updated_at: new Date().toISOString()
        });
      if (error) throw new Error(error.message);
    } else {
      setLocal("goa_iv_settings", { ivDate, expectedAmount, overrideTotalPaid, overrideTotalExpenses, overrideNetBalance, installment1Amount, installment2Amount, installment3Amount });
    }
  }
};

// -------------------------------------------------------------
// ADMIN USER MANAGEMENT (For Auth context)
// -------------------------------------------------------------

export const checkAdminExists = async (): Promise<boolean> => {
  try {
    return await apiFetch("/api/admins/exists");
  } catch (err) {
    console.warn("Python API checkAdminExists failed, falling back:", err);
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase.from("admins").select("id").limit(1);
      if (error) return false;
      return data && data.length > 0;
    } else {
      const admins = getLocal("goa_iv_admins");
      return admins.length > 0;
    }
  }
};

export const registerAdmin = async (username: string, passwordHash: string): Promise<void> => {
  try {
    await apiFetch("/api/admins", {
      method: "POST",
      body: JSON.stringify({ username, passwordHash }),
    });
  } catch (err) {
    console.warn("Python API registerAdmin failed, falling back:", err);
    if (isSupabaseConfigured()) {
      const { error } = await supabase
        .from("admins")
        .insert([{ username, password_hash: passwordHash }]);
      if (error) throw new Error(error.message);
    } else {
      const admins = getLocal("goa_iv_admins");
      admins.push({
        id: "admin_" + Date.now(),
        username,
        passwordHash,
        role: "admin",
      });
      setLocal("goa_iv_admins", admins);
    }
  }
};

export const getAdminProfile = async (username: string): Promise<any | null> => {
  try {
    return await apiFetch(`/api/admins/${username}`);
  } catch (err) {
    console.warn("Python API getAdminProfile failed, falling back:", err);
    if (isSupabaseConfigured()) {
      const { data, error } = await supabase
        .from("admins")
        .select("*")
        .eq("username", username)
        .limit(1)
        .single();

      if (error || !data) return null;
      return {
        username: data.username,
        passwordHash: data.password_hash,
        role: data.role,
      };
    } else {
      const admins = getLocal("goa_iv_admins");
      const found = admins.find(a => a.username.trim().toLowerCase() === username.trim().toLowerCase());
      return found ? { username: found.username, passwordHash: found.passwordHash, role: found.role } : null;
    }
  }
};

export const updateAdminPass = async (username: string, newPasswordHash: string): Promise<void> => {
  try {
    await apiFetch(`/api/admins/${username}/password`, {
      method: "PUT",
      body: JSON.stringify({ passwordHash: newPasswordHash }),
    });
  } catch (err) {
    console.warn("Python API updateAdminPass failed, falling back:", err);
    if (isSupabaseConfigured()) {
      const { error } = await supabase
        .from("admins")
        .update({ password_hash: newPasswordHash })
        .eq("username", username);
      if (error) throw new Error(error.message);
    } else {
      const admins = getLocal("goa_iv_admins");
      const idx = admins.findIndex(a => a.username === username);
      if (idx !== -1) {
        admins[idx].passwordHash = newPasswordHash;
        setLocal("goa_iv_admins", admins);
      }
    }
  }
};

// -------------------------------------------------------------
// RESET DATABASE UTILITY
// -------------------------------------------------------------
export const resetAllDatabaseData = async (): Promise<void> => {
  try {
    await apiFetch("/api/reset", {
      method: "POST",
    });
  } catch (err) {
    console.warn("Python API resetAllDatabaseData failed, falling back:", err);
    if (isSupabaseConfigured()) {
      await supabase.from("payments").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      await supabase.from("students").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      await supabase.from("expenses").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      await supabase.from("announcements").delete().neq("id", "00000000-0000-0000-0000-000000000000");
      await supabase.from("settings").upsert({ id: 1, iv_date: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(), expected_amount: 400000 });
    } else {
      localStorage.removeItem("goa_iv_students");
      localStorage.removeItem("goa_iv_payments");
      localStorage.removeItem("goa_iv_expenses");
      localStorage.removeItem("goa_iv_announcements");
      localStorage.removeItem("goa_iv_settings");
      initMockDB();
    }
  }
};
