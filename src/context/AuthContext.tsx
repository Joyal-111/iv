"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { hashPassword } from "../utils/hash";
import {
  getStudentsList,
  checkAdminExists,
  registerAdmin,
  getAdminProfile,
  Student
} from "../utils/db";

export type AdminUser = {
  userType: "admin";
  username: string;
  role: string;
};

export type StudentUser = {
  userType: "student";
  rollNumber: string;
  name: string;
  department: string;
  phone: string;
  totalFee: number;
  paidAmount: number;
  pendingAmount: number;
  id: string;
};

export type UserSession = AdminUser | StudentUser | null;

type AuthContextType = {
  user: UserSession;
  loading: boolean;
  loginAsAdmin: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  loginAsStudent: (rollNumber: string, name: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  bootstrapAdmin: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  checkHasAdmins: () => Promise<boolean>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSession>(null);
  const [loading, setLoading] = useState(true);

  // Sync session from localStorage on load
  useEffect(() => {
    const storedUser = localStorage.getItem("goa_finance_session");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        localStorage.removeItem("goa_finance_session");
      }
    } else {
      const explicitLogout = localStorage.getItem("goa_explicit_logout");
      // Pre-log in default student if no explicit logout exists for better initial UX
      if (explicitLogout !== "true") {
        const defaultStudent: StudentUser = {
          userType: "student",
          id: "student_35",
          rollNumber: "35",
          name: "JOYAL JESTIN",
          department: "Computer Science",
          phone: "+91 98765 43210",
          totalFee: 7500,
          paidAmount: 3000,
          pendingAmount: 4500,
        };
        setUser(defaultStudent);
      }
    }
    setLoading(false);
  }, []);

  const saveSession = (session: UserSession) => {
    setUser(session);
    if (session) {
      localStorage.setItem("goa_finance_session", JSON.stringify(session));
      localStorage.removeItem("goa_explicit_logout");
    } else {
      localStorage.removeItem("goa_finance_session");
      localStorage.setItem("goa_explicit_logout", "true");
    }
  };

  const checkHasAdmins = async (): Promise<boolean> => {
    try {
      return await checkAdminExists();
    } catch (e) {
      console.error("Error checking admins:", e);
      return false;
    }
  };

  const bootstrapAdmin = async (username: string, password: string) => {
    try {
      const hasAdmins = await checkAdminExists();
      if (hasAdmins) {
        return { success: false, error: "Administrators already exist. Setup disabled." };
      }

      const hash = hashPassword(password);
      await registerAdmin(username, hash);

      const session: AdminUser = {
        userType: "admin",
        username,
        role: "admin",
      };
      saveSession(session);
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message || "Failed to setup initial admin" };
    }
  };

  const loginAsAdmin = async (username: string, password: string) => {
    try {
      const adminData = await getAdminProfile(username);
      if (!adminData) {
        return { success: false, error: "Invalid username or password" };
      }

      const hash = hashPassword(password);
      if (adminData.passwordHash !== hash) {
        return { success: false, error: "Invalid username or password" };
      }

      const session: AdminUser = {
        userType: "admin",
        username: adminData.username,
        role: adminData.role || "admin",
      };
      saveSession(session);
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message || "Login failed" };
    }
  };

  const loginAsStudent = async (rollNumber: string, name: string) => {
    try {
      const students = await getStudentsList();
      const matched = students.find(
        (s) => s.rollNumber.trim().toLowerCase() === rollNumber.trim().toLowerCase()
      );

      if (!matched) {
        return { success: false, error: "Student roll number not found" };
      }

      if (matched.name.trim().toLowerCase() !== name.trim().toLowerCase()) {
        return { success: false, error: "Name does not match roll number" };
      }

      const session: StudentUser = {
        userType: "student",
        id: matched.id,
        rollNumber: matched.rollNumber,
        name: matched.name,
        department: matched.department,
        phone: matched.phone,
        totalFee: matched.totalFee,
        paidAmount: matched.paidAmount,
        pendingAmount: matched.pendingAmount,
      };
      saveSession(session);
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message || "Login failed" };
    }
  };

  const logout = () => {
    saveSession(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        loginAsAdmin,
        loginAsStudent,
        logout,
        bootstrapAdmin,
        checkHasAdmins,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
