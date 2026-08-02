import { NextResponse } from "next/server";
import {
  resetAllDatabaseData,
  addStudentProfile,
  addExpenseItem,
  addAnnouncementItem
} from "../../../utils/db";

const adminsList = [
  { username: "admin", password: "admin" },
  { username: "ABIN SAJI", password: "brep_s5_csc" },
  { username: "JOYAL JESTIN", password: "joyal987???" },
];

const studentsList = [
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
    title: "IRCTC Train Bookings (Round Trip)",
    category: "Train",
    amount: 145000,
    expenseDate: "2026-07-15",
    billLink: "https://drive.google.com/file/d/1A2B3C4D5E6F7G8H9I0J/view",
  },
  {
    title: "Hotel Holiday Inn Goa Advance Booking",
    category: "Hotel",
    amount: 110000,
    expenseDate: "2026-07-20",
    billLink: "https://drive.google.com/file/d/1K2L3M4N5O6P7Q8R9S0T/view",
  },
  {
    title: "Luxury Tourist Bus Rental (Advance)",
    category: "Bus",
    amount: 45000,
    expenseDate: "2026-07-22",
    billLink: "https://drive.google.com/file/d/1U2V3W4X5Y6Z7A8B9C0D/view",
  },
  {
    title: "Industrial Visit Entry Permits & Coordinator Charges",
    category: "Other",
    amount: 15000,
    expenseDate: "2026-07-25",
    billLink: "https://drive.google.com/file/d/1E2F3G4H5I6J7K8L9M0N/view",
  },
  {
    title: "Student Evening Buffet Catering (Day 1)",
    category: "Food",
    amount: 25000,
    expenseDate: "2026-07-28",
    billLink: "https://drive.google.com/file/d/1Q2R3S4T5U6V7W8X9Y0Z/view",
  }
];

const DEFAULT_ANNOUNCEMENTS = [
  {
    title: "Train Tickets Booked",
    content: "Confirming that round-trip train tickets have been booked for all 61 students. Copy of the group ticket is attached.",
  },
  {
    title: "Hotel Bookings Confirmed",
    content: "We have confirmed rooms at Holiday Inn Goa. Rooms are allocated on a 3-sharing basis.",
  },
  {
    title: "First Installment Payment Deadline",
    content: "Please pay the 1st Installment (₹3,000) by the end of this week to finalize booking manifests.",
  }
];

export async function GET() {
  try {
    // 1. Wipe everything
    await resetAllDatabaseData();

    // 2. Insert students (automatically seeds 3 default installments)
    for (const student of studentsList) {
      await addStudentProfile(
        student.rollNumber,
        student.name,
        "Computer Science",
        "",
        7500
      );
    }

    // 3. Insert expenses
    for (const exp of DEFAULT_EXPENSES) {
      await addExpenseItem(
        exp.title,
        exp.category,
        exp.amount,
        exp.expenseDate,
        exp.billLink
      );
    }

    // 4. Insert announcements
    for (const ann of DEFAULT_ANNOUNCEMENTS) {
      await addAnnouncementItem(ann.title, ann.content);
    }

    return NextResponse.json({
      success: true,
      message: `Successfully seeded ${studentsList.length} students, default installments, ${DEFAULT_EXPENSES.length} expenses, and ${DEFAULT_ANNOUNCEMENTS.length} announcements.`,
    });
  } catch (error: any) {
    console.error("Seeding API error:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Failed to seed database",
    }, { status: 500 });
  }
}
