import sqlite3
import os
import uuid
from typing import List, Dict, Any, Optional

DB_PATH = os.path.join(os.path.dirname(__file__), "goa_iv.db")

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    # 1. Students Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS students (
        id TEXT PRIMARY KEY,
        roll_number TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        department TEXT DEFAULT 'Computer Science',
        phone TEXT DEFAULT '',
        total_fee REAL DEFAULT 7500.0,
        paid_amount REAL DEFAULT 0.0,
        pending_amount REAL DEFAULT 7500.0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    # 2. Payments Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL,
        installment_number INTEGER NOT NULL CHECK (installment_number IN (1, 2, 3)),
        status TEXT NOT NULL DEFAULT 'Not Paid' CHECK (status IN ('Payment Done', 'Not Paid')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE (student_id, installment_number),
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
    )
    """)

    # 3. Expenses Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS expenses (
        id TEXT PRIMARY KEY,
        expense_name TEXT NOT NULL,
        category TEXT NOT NULL,
        amount REAL NOT NULL,
        date TEXT NOT NULL,
        google_drive_bill_link TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    # 4. Announcements Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS announcements (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        date TEXT DEFAULT CURRENT_TIMESTAMP
    )
    """)

    # 5. Settings Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS settings (
        id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
        iv_date TEXT NOT NULL,
        expected_amount REAL DEFAULT 457500.0,
        override_total_paid REAL DEFAULT NULL,
        override_total_expenses REAL DEFAULT NULL,
        override_net_balance REAL DEFAULT NULL,
        installment_1_amount REAL DEFAULT 1000.0,
        installment_2_amount REAL DEFAULT 3000.0,
        installment_3_amount REAL DEFAULT 3500.0,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    # Try adding new override columns to settings table if they don't exist yet
    try:
        cursor.execute("ALTER TABLE settings ADD COLUMN override_total_paid REAL DEFAULT NULL")
    except Exception:
        pass
    try:
        cursor.execute("ALTER TABLE settings ADD COLUMN override_total_expenses REAL DEFAULT NULL")
    except Exception:
        pass
    try:
        cursor.execute("ALTER TABLE settings ADD COLUMN override_net_balance REAL DEFAULT NULL")
    except Exception:
        pass
    try:
        cursor.execute("ALTER TABLE settings ADD COLUMN installment_1_amount REAL DEFAULT 1000.0")
    except Exception:
        pass
    try:
        cursor.execute("ALTER TABLE settings ADD COLUMN installment_2_amount REAL DEFAULT 3000.0")
    except Exception:
        pass
    try:
        cursor.execute("ALTER TABLE settings ADD COLUMN installment_3_amount REAL DEFAULT 3500.0")
    except Exception:
        pass

    # 6. Admins Table
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS admins (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT DEFAULT 'admin',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
    """)

    # Insert default settings if missing
    cursor.execute("SELECT COUNT(*) FROM settings WHERE id = 1")
    if cursor.fetchone()[0] == 0:
        # 180 days offset from now
        default_iv_date = "2026-09-16T09:00:00+05:30"
        cursor.execute(
            "INSERT INTO settings (id, iv_date, expected_amount, override_total_paid, override_total_expenses, override_net_balance, installment_1_amount, installment_2_amount, installment_3_amount) VALUES (1, ?, ?, NULL, NULL, NULL, 1000.0, 3000.0, 3500.0)",
            (default_iv_date, 457500.0)
        )

    # Insert default admins if missing
    cursor.execute("SELECT COUNT(*) FROM admins")
    if cursor.fetchone()[0] == 0:
        default_admins = [
            ("admin_1", "admin", "8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918", "admin"),
            ("admin_2", "ABIN SAJI", "664b388bde9feb2335c7fbf3186422def4805ae82ff9030bfe8b9ac819bbd406", "admin"),
            ("admin_3", "JOYAL JESTIN", "21e8fbe2cf01ec393e59542cef6bbd5cb317c91ed61b3c4aedcc041b4a5b95ae", "admin"),
            ("admin_4", "LIZ ANN TOAS", "664b388bde9feb2335c7fbf3186422def4805ae82ff9030bfe8b9ac819bbd406", "admin")
        ]
        for admin in default_admins:
            cursor.execute(
                "INSERT INTO admins (id, username, password_hash, role) VALUES (?, ?, ?, ?)",
                admin
            )

    conn.commit()
    conn.close()

# Database seed function (clears database and seeds it with default data)
def seed_db():
    conn = get_db_connection()
    cursor = conn.cursor()

    # Clear existing records
    cursor.execute("DELETE FROM payments")
    cursor.execute("DELETE FROM students")
    cursor.execute("DELETE FROM expenses")
    cursor.execute("DELETE FROM announcements")
    cursor.execute("DELETE FROM settings")
    cursor.execute("DELETE FROM admins")

    # Re-insert default settings
    default_iv_date = "2026-09-16T09:00:00+05:30"
    cursor.execute(
        "INSERT INTO settings (id, iv_date, expected_amount, override_total_paid, override_total_expenses, override_net_balance, installment_1_amount, installment_2_amount, installment_3_amount) VALUES (1, ?, ?, NULL, NULL, NULL, 1000.0, 3000.0, 3500.0)",
        (default_iv_date, 457500.0)
    )

    # Seed default admins
    default_admins = [
        ("admin_1", "admin", "8c6976e5b5410415bde908bd4dee15dfb167a9c873fc4bb8a81f6f2ab448a918", "admin"),
        ("admin_2", "ABIN SAJI", "664b388bde9feb2335c7fbf3186422def4805ae82ff9030bfe8b9ac819bbd406", "admin"),
        ("admin_3", "JOYAL JESTIN", "21e8fbe2cf01ec393e59542cef6bbd5cb317c91ed61b3c4aedcc041b4a5b95ae", "admin"),
        ("admin_4", "LIZ ANN TOAS", "664b388bde9feb2335c7fbf3186422def4805ae82ff9030bfe8b9ac819bbd406", "admin")
    ]
    for admin in default_admins:
        cursor.execute(
            "INSERT INTO admins (id, username, password_hash, role) VALUES (?, ?, ?, ?)",
            admin
        )

    # Seed students (61 students)
    student_names = [
        "AAMIR AZEEZ", "ABHIRAMI P BIJU", "ABHISHEK T K", "ABIN SAJI", "ADITHYANATH P V",
        "AKSHAYA DILEEP", "ALAN SAJEEV", "ALEN JOSE MATHEW", "ALEX WILSON", "ALI IHSAN RIYAS",
        "AMITHA SANTHOSH", "ANNA AJAY", "ANUSHA K B", "APPU VIJAYAN", "ARCHANA ANILKUMAR",
        "ARUNIMA ANIL", "ASWATHY RAJAN", "ASWIN S", "C K MUHAMMED SINAN", "DIVYA P SAJI",
        "EDWIN PIOUSON", "EDWIN THOMAS", "ELWIN THADATHIL", "FARHAN KABEER", "FAZIN RAHMAN N",
        "GEO JOMI", "GEORGE TOM", "GODWIN ROY", "HANNA MARIAM JOY", "HEGAL MARGRET",
        "HIMA K", "ISHIN ISAAC", "JERIN JOICE", "JESWIN GIGO", "JOYAL JESTIN",
        "KEERTHANA SANTHOSH", "KEVIN THOMSON", "KRISHNANAND MANOJ", "KRISHNA PRIYA K S", "KURIAS BIJU",
        "LIS MARIA BENOY", "LIYA SHIBU", "LIZ ANN TOAS", "MARTIN THOMAS MANAYANI", "MIKHA MARTIN",
        "MILAN LALU", "MILSA MARIA HANCIL", "MUHAMMED ARSHAD K H", "MUHAMMED SALEEM SHEEFER", "NANDANA BIJU",
        "NEERAJA SUNIL", "PAUL BABU", "SANDRA TREESA MANOJ", "SARATH V SASI", "SILNA NASSAR",
        "SREEKUTTY AJISH", "TOJ T JOJO", "T S SREERAG", "UJJWAL JOJY", "VARGHESE BIJU KATTARUKUDY",
        "VIVEK RAJEEV"
    ]

    for idx, name in enumerate(student_names, start=1):
        s_id = f"student_{idx}"
        roll = str(idx)
        phone = f"+91 90000 000{str(idx).zfill(2)}"
        
        # User requested: All students paid 1000 1st payment, total fee 7500
        pay1 = "Payment Done"
        pay2 = "Not Paid"
        pay3 = "Not Paid"
        
        paid = 1000.0
        
        cursor.execute(
            "INSERT INTO students (id, roll_number, name, department, phone, total_fee, paid_amount, pending_amount) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (s_id, roll, name, "Computer Science", phone, 7500.0, float(paid), float(7500.0 - paid))
        )
        
        # Add payments
        cursor.execute(
            "INSERT INTO payments (id, student_id, installment_number, status) VALUES (?, ?, ?, ?)",
            (f"pay_{roll}_1", s_id, 1, pay1)
        )
        cursor.execute(
            "INSERT INTO payments (id, student_id, installment_number, status) VALUES (?, ?, ?, ?)",
            (f"pay_{roll}_2", s_id, 2, pay2)
        )
        cursor.execute(
            "INSERT INTO payments (id, student_id, installment_number, status) VALUES (?, ?, ?, ?)",
            (f"pay_{roll}_3", s_id, 3, pay3)
        )

    # Seed expenses
    expenses = [
        ("exp_1", "IRCTC Train Bookings (Round Trip)", "Train", 145000.0, "2026-07-15", "https://drive.google.com/file/d/1A2B3C4D5E6F7G8H9I0J/view"),
        ("exp_2", "Hotel Holiday Inn Goa Advance Booking", "Hotel", 110000.0, "2026-07-20", "https://drive.google.com/file/d/1K2L3M4N5O6P7Q8R9S0T/view"),
        ("exp_3", "Luxury Tourist Bus Rental (Advance)", "Bus", 45000.0, "2026-07-22", "https://drive.google.com/file/d/1U2V3W4X5Y6Z7A8B9C0D/view"),
        ("exp_4", "Industrial Visit Entry Permits & Coordinator Charges", "Other Expenses", 15000.0, "2026-07-25", "https://drive.google.com/file/d/1E2F3G4H5I6J7K8L9M0N/view"),
        ("exp_5", "Student Evening Buffet Catering (Day 1)", "Food", 25000.0, "2026-07-28", "https://drive.google.com/file/d/1Q2R3S4T5U6V7W8X9Y0Z/view")
    ]
    for exp in expenses:
        cursor.execute(
            "INSERT INTO expenses (id, expense_name, category, amount, date, google_drive_bill_link) VALUES (?, ?, ?, ?, ?, ?)",
            exp
        )

    # Seed announcements
    announcements = [
        ("ann_1", "Train Tickets Booked", "Confirming that round-trip train tickets have been booked for all 61 students. Copy of the group ticket is attached.", "2026-07-30T10:00:00Z"),
        ("ann_2", "Hotel Bookings Confirmed", "We have confirmed rooms at Holiday Inn Goa. Rooms are allocated on a 3-sharing basis.", "2026-07-31T12:00:00Z"),
        ("ann_3", "First Installment Payment Deadline", "Please pay the 1st Installment (₹3,000) by the end of this week to finalize booking manifests.", "2026-08-01T15:00:00Z")
    ]
    for ann in announcements:
        cursor.execute(
            "INSERT INTO announcements (id, title, description, date) VALUES (?, ?, ?, ?)",
            ann
        )

    conn.commit()
    conn.close()

# Recalculates student's paid and pending amounts dynamically based on their payments
def recalculate_student_fees(conn, student_id: str):
    cursor = conn.cursor()
    
    # Retrieve installment amounts from settings
    cursor.execute("SELECT installment_1_amount, installment_2_amount, installment_3_amount FROM settings WHERE id = 1")
    settings_row = cursor.fetchone()
    inst1 = settings_row["installment_1_amount"] if settings_row else 1000.0
    inst2 = settings_row["installment_2_amount"] if settings_row else 3000.0
    inst3 = settings_row["installment_3_amount"] if settings_row else 3500.0

    cursor.execute("SELECT installment_number, status FROM payments WHERE student_id = ?", (student_id,))
    rows = cursor.fetchall()
    
    paid_amount = 0.0
    for row in rows:
        if row["status"] == "Payment Done":
            inst = row["installment_number"]
            if inst == 1:
                paid_amount += inst1
            elif inst == 2:
                paid_amount += inst2
            elif inst == 3:
                paid_amount += inst3
                
    # Retrieve student total_fee
    cursor.execute("SELECT total_fee FROM students WHERE id = ?", (student_id,))
    student_row = cursor.fetchone()
    total_fee = student_row["total_fee"] if student_row else 7500.0
    pending_amount = total_fee - paid_amount
    
    cursor.execute(
        "UPDATE students SET paid_amount = ?, pending_amount = ? WHERE id = ?",
        (paid_amount, pending_amount, student_id)
    )
