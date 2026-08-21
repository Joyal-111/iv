import { hashPassword } from "./hash";
import { rtdb } from "../firebase/config";
import { ref, get, set, remove, update } from "firebase/database";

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

// Default Admins (Seeded if database is reset/empty)
const DEFAULT_ADMINS = [
  { id: "admin_1", username: "admin", passwordHash: hashPassword("admin"), role: "admin" },
  { id: "admin_2", username: "ABIN SAJI", passwordHash: hashPassword("brep_s5_csc"), role: "admin" },
  { id: "admin_3", username: "JOYAL JESTIN", passwordHash: hashPassword("joyal987???"), role: "admin" },
  { id: "admin_4", username: "LIZ ANN TOAS", passwordHash: hashPassword("brep_s5_csc"), role: "admin" }
];

// Helper to normalize username for path key
const getNormalizedUsername = (username: string) => {
  return username.trim().toLowerCase().replace(/[^a-z0-9]/g, "_");
};

// -------------------------------------------------------------
// GET / SET HELPERS FOR FIREBASE
// -------------------------------------------------------------
const getRef = (path: string) => ref(rtdb, path);

const getVal = async (path: string): Promise<any> => {
  const snapshot = await get(getRef(path));
  return snapshot.exists() ? snapshot.val() : null;
};

// -------------------------------------------------------------
// STUDENTS MANAGEMENT
// -------------------------------------------------------------
export const getStudentsList = async (): Promise<Student[]> => {
  try {
    const studentsMap = await getVal("students");
    const paymentsMap = await getVal("payments");
    const settings = await getVal("settings") || {};

    const students: any[] = studentsMap ? Object.values(studentsMap) : [];
    const paymentsList: Payment[] = paymentsMap ? Object.values(paymentsMap) : [];

    const inst1 = settings.installment1Amount !== undefined ? Number(settings.installment1Amount) : 1000;
    const inst2 = settings.installment2Amount !== undefined ? Number(settings.installment2Amount) : 3000;
    const inst3 = settings.installment3Amount !== undefined ? Number(settings.installment3Amount) : 3500;

    const sumInstallments = inst1 + inst2 + inst3;
    const result = students.map(student => {
      const studentPayments = paymentsList.filter(p => p.studentId === student.id);
      let paidAmount = 0;
      const totalFee = (student.totalFee === 7500 && sumInstallments !== 7500)
        ? sumInstallments
        : (student.totalFee || sumInstallments || 7500);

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
    });

    // Sort numerically by roll number
    result.sort((a, b) => {
      const rA = parseInt(a.rollNumber, 10);
      const rB = parseInt(b.rollNumber, 10);
      if (!isNaN(rA) && !isNaN(rB)) {
        return rA - rB;
      }
      return a.rollNumber.localeCompare(b.rollNumber);
    });

    return result;
  } catch (err) {
    console.error("Firebase getStudentsList failed:", err);
    throw err;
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
    const studentsList = await getStudentsList();
    if (studentsList.find(s => s.rollNumber.trim().toLowerCase() === rollNumber.trim().toLowerCase())) {
      throw new Error(`Roll Number ${rollNumber} already exists.`);
    }

    const settings = await getSettingsConfig();
    const inst1 = settings.installment1Amount !== undefined ? settings.installment1Amount : 1000;
    const inst2 = settings.installment2Amount !== undefined ? settings.installment2Amount : 3000;
    const inst3 = settings.installment3Amount !== undefined ? settings.installment3Amount : 3500;
    const sumInstallments = inst1 + inst2 + inst3;
    const finalTotalFee = totalFee === 7500 ? sumInstallments : totalFee;

    const studentId = "student_" + Date.now();
    const newStudent = {
      id: studentId,
      rollNumber,
      name,
      department,
      phone,
      totalFee: finalTotalFee
    };

    // Save student to Firebase
    await set(getRef(`students/${studentId}`), newStudent);

    // Save payments to Firebase
    const paymentsUpdates: Record<string, any> = {};
    for (let i = 1; i <= 3; i++) {
      const payId = `pay_${studentId}_${i}`;
      paymentsUpdates[`payments/${payId}`] = {
        id: payId,
        studentId,
        installmentNumber: i,
        status: "Not Paid"
      };
    }
    await update(ref(rtdb), paymentsUpdates);

    // Return the student with computed fees
    return {
      ...newStudent,
      paidAmount: 0,
      pendingAmount: totalFee
    };
  } catch (err) {
    console.error("Firebase addStudentProfile failed:", err);
    throw err;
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
    await update(getRef(`students/${id}`), {
      rollNumber,
      name,
      department,
      phone,
      totalFee
    });
  } catch (err) {
    console.error("Firebase updateStudentProfile failed:", err);
    throw err;
  }
};

export const deleteStudentProfile = async (id: string): Promise<void> => {
  try {
    // Delete student
    await remove(getRef(`students/${id}`));

    // Delete student's payments
    const paymentsMap = await getVal("payments");
    if (paymentsMap) {
      const updates: Record<string, null> = {};
      Object.keys(paymentsMap).forEach(key => {
        if (paymentsMap[key].studentId === id) {
          updates[`payments/${key}`] = null;
        }
      });
      if (Object.keys(updates).length > 0) {
        await update(ref(rtdb), updates);
      }
    }
  } catch (err) {
    console.error("Firebase deleteStudentProfile failed:", err);
    throw err;
  }
};

// -------------------------------------------------------------
// PAYMENTS MANAGEMENT
// -------------------------------------------------------------
export const getPaymentsList = async (): Promise<Payment[]> => {
  try {
    const paymentsMap = await getVal("payments");
    return paymentsMap ? Object.values(paymentsMap) : [];
  } catch (err) {
    console.error("Firebase getPaymentsList failed:", err);
    throw err;
  }
};

export const updateInstallmentStatus = async (
  studentId: string,
  installmentNumber: number,
  status: "Payment Done" | "Not Paid"
): Promise<void> => {
  try {
    const payId = `pay_${studentId}_${installmentNumber}`;
    await set(getRef(`payments/${payId}`), {
      id: payId,
      studentId,
      installmentNumber,
      status
    });
  } catch (err) {
    console.error("Firebase updateInstallmentStatus failed:", err);
    throw err;
  }
};

// -------------------------------------------------------------
// EXPENSES MANAGEMENT
// -------------------------------------------------------------
export const getExpensesList = async (): Promise<Expense[]> => {
  try {
    const expensesMap = await getVal("expenses");
    const list: Expense[] = expensesMap ? Object.values(expensesMap) : [];
    // Sort descending by date
    list.sort((a, b) => b.expenseDate.localeCompare(a.expenseDate));
    return list;
  } catch (err) {
    console.error("Firebase getExpensesList failed:", err);
    throw err;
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
    const id = "exp_" + Date.now();
    const newExp: Expense = {
      id,
      title,
      category,
      amount,
      expenseDate,
      billLink
    };
    await set(getRef(`expenses/${id}`), newExp);
    return newExp;
  } catch (err) {
    console.error("Firebase addExpenseItem failed:", err);
    throw err;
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
    const updatedExp: Expense = {
      id,
      title,
      category,
      amount,
      expenseDate,
      billLink
    };
    await set(getRef(`expenses/${id}`), updatedExp);
  } catch (err) {
    console.error("Firebase updateExpenseItem failed:", err);
    throw err;
  }
};

export const deleteExpenseItem = async (id: string): Promise<void> => {
  try {
    await remove(getRef(`expenses/${id}`));
  } catch (err) {
    console.error("Firebase deleteExpenseItem failed:", err);
    throw err;
  }
};

// -------------------------------------------------------------
// ANNOUNCEMENTS MANAGEMENT
// -------------------------------------------------------------
export const getAnnouncementsList = async (): Promise<Announcement[]> => {
  try {
    const announcementsMap = await getVal("announcements");
    const list: Announcement[] = announcementsMap ? Object.values(announcementsMap) : [];
    // Sort descending by createdAt
    list.sort((a, b) => {
      const getSeconds = (field: any): number => {
        if (typeof field === "object" && field !== null && "seconds" in field) {
          return Number(field.seconds);
        }
        if (typeof field === "string") {
          return new Date(field).getTime() / 1000;
        }
        return 0;
      };
      return getSeconds(b.createdAt) - getSeconds(a.createdAt);
    });
    return list;
  } catch (err) {
    console.error("Firebase getAnnouncementsList failed:", err);
    throw err;
  }
};

export const addAnnouncementItem = async (title: string, content: string): Promise<Announcement> => {
  try {
    const id = "ann_" + Date.now();
    const newAnn: Announcement = {
      id,
      title,
      content,
      createdAt: { seconds: Date.now() / 1000 }
    };
    await set(getRef(`announcements/${id}`), newAnn);
    return newAnn;
  } catch (err) {
    console.error("Firebase addAnnouncementItem failed:", err);
    throw err;
  }
};

export const deleteAnnouncementItem = async (id: string): Promise<void> => {
  try {
    await remove(getRef(`announcements/${id}`));
  } catch (err) {
    console.error("Firebase deleteAnnouncementItem failed:", err);
    throw err;
  }
};

// -------------------------------------------------------------
// SETTINGS MANAGEMENT
// -------------------------------------------------------------
export const getSettingsConfig = async (): Promise<IVConfig> => {
  try {
    const settings = await getVal("settings");
    if (settings) {
      return {
        ivDate: settings.ivDate,
        expectedAmount: Number(settings.expectedAmount),
        overrideTotalPaid: settings.overrideTotalPaid != null ? Number(settings.overrideTotalPaid) : null,
        overrideTotalExpenses: settings.overrideTotalExpenses != null ? Number(settings.overrideTotalExpenses) : null,
        overrideNetBalance: settings.overrideNetBalance != null ? Number(settings.overrideNetBalance) : null,
        installment1Amount: settings.installment1Amount != null ? Number(settings.installment1Amount) : 1000,
        installment2Amount: settings.installment2Amount != null ? Number(settings.installment2Amount) : 3000,
        installment3Amount: settings.installment3Amount != null ? Number(settings.installment3Amount) : 3500
      };
    }
    // Fallback settings
    return {
      ivDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
      expectedAmount: 457500,
      overrideTotalPaid: null,
      overrideTotalExpenses: null,
      overrideNetBalance: null,
      installment1Amount: 1000,
      installment2Amount: 3000,
      installment3Amount: 3500
    };
  } catch (err) {
    console.error("Firebase getSettingsConfig failed:", err);
    throw err;
  }
};

export const getSystemTime = async (): Promise<{ iso: string; timestamp: number }> => {
  const now = Date.now();
  return {
    iso: new Date(now).toISOString(),
    timestamp: now
  };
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
    await set(getRef("settings"), {
      ivDate,
      expectedAmount,
      overrideTotalPaid,
      overrideTotalExpenses,
      overrideNetBalance,
      installment1Amount,
      installment2Amount,
      installment3Amount
    });

    const sumInstallments = Number(installment1Amount) + Number(installment2Amount) + Number(installment3Amount);
    const studentsMap = await getVal("students");
    if (studentsMap) {
      const updates: Record<string, any> = {};
      Object.keys(studentsMap).forEach(id => {
        updates[`students/${id}/totalFee`] = sumInstallments;
      });
      if (Object.keys(updates).length > 0) {
        await update(ref(rtdb), updates);
      }
    }
  } catch (err) {
    console.error("Firebase updateSettingsConfig failed:", err);
    throw err;
  }
};

// -------------------------------------------------------------
// ADMIN USER MANAGEMENT
// -------------------------------------------------------------
export const checkAdminExists = async (): Promise<boolean> => {
  try {
    const admins = await getVal("admins");
    return admins && Object.keys(admins).length > 0;
  } catch (err) {
    console.error("Firebase checkAdminExists failed:", err);
    return false;
  }
};

export const registerAdmin = async (username: string, passwordHash: string): Promise<void> => {
  try {
    const key = getNormalizedUsername(username);
    await set(getRef(`admins/${key}`), {
      id: "admin_" + Date.now(),
      username,
      passwordHash,
      role: "admin"
    });
  } catch (err) {
    console.error("Firebase registerAdmin failed:", err);
    throw err;
  }
};

export const getAdminProfile = async (username: string): Promise<any | null> => {
  try {
    const key = getNormalizedUsername(username);
    const admin = await getVal(`admins/${key}`);
    if (admin) {
      return {
        username: admin.username,
        passwordHash: admin.passwordHash,
        role: admin.role
      };
    }
    return null;
  } catch (err) {
    console.error("Firebase getAdminProfile failed:", err);
    return null;
  }
};

export const updateAdminPass = async (username: string, newPasswordHash: string): Promise<void> => {
  try {
    const key = getNormalizedUsername(username);
    await update(getRef(`admins/${key}`), {
      passwordHash: newPasswordHash
    });
  } catch (err) {
    console.error("Firebase updateAdminPass failed:", err);
    throw err;
  }
};

// -------------------------------------------------------------
// RESET DATABASE UTILITY
// -------------------------------------------------------------
export const resetAllDatabaseData = async (): Promise<void> => {
  try {
    // Clear dynamic lists
    await remove(getRef("students"));
    await remove(getRef("payments"));
    await remove(getRef("expenses"));
    await remove(getRef("announcements"));

    // Seed default settings
    await set(getRef("settings"), {
      ivDate: "2026-09-16T09:00:00+05:30",
      expectedAmount: 457500,
      overrideTotalPaid: null,
      overrideTotalExpenses: null,
      overrideNetBalance: null,
      installment1Amount: 1000,
      installment2Amount: 3000,
      installment3Amount: 3500
    });

    // Seed default admins
    const adminsUpdates: Record<string, any> = {};
    DEFAULT_ADMINS.forEach(admin => {
      const key = getNormalizedUsername(admin.username);
      adminsUpdates[`admins/${key}`] = admin;
    });
    await update(ref(rtdb), adminsUpdates);

  } catch (err) {
    console.error("Firebase resetAllDatabaseData failed:", err);
    throw err;
  }
};
