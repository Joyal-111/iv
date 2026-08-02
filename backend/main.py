from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import uuid
import datetime
from typing import List, Optional
from database import (
    init_db,
    seed_db,
    get_db_connection,
    recalculate_student_fees
)

app = FastAPI(title="Goa IV Finance API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Startup database initialization
@app.on_event("startup")
def startup_event():
    init_db()

# Pydantic Schemas
class StudentCreate(BaseModel):
    rollNumber: str = Field(..., alias="rollNumber")
    name: str
    department: str = "Computer Science"
    phone: str = ""
    totalFee: float = Field(10000.0, alias="totalFee")

    class Config:
        populate_by_name = True

class StudentUpdate(BaseModel):
    rollNumber: str = Field(..., alias="rollNumber")
    name: str
    department: str
    phone: str
    totalFee: float = Field(..., alias="totalFee")
    paidAmount: float = Field(..., alias="paidAmount")
    pendingAmount: float = Field(..., alias="pendingAmount")

    class Config:
        populate_by_name = True

class PaymentUpdate(BaseModel):
    studentId: str = Field(..., alias="studentId")
    installmentNumber: int = Field(..., alias="installmentNumber")
    status: str

    class Config:
        populate_by_name = True

class ExpenseCreate(BaseModel):
    title: str
    category: str
    amount: float
    expenseDate: str = Field(..., alias="expenseDate")
    billLink: str = Field("", alias="billLink")

    class Config:
        populate_by_name = True

class AnnouncementCreate(BaseModel):
    title: str
    content: str

class SettingsUpdate(BaseModel):
    ivDate: str = Field(..., alias="ivDate")
    expectedAmount: float = Field(..., alias="expectedAmount")
    overrideTotalPaid: Optional[float] = Field(None, alias="overrideTotalPaid")
    overrideTotalExpenses: Optional[float] = Field(None, alias="overrideTotalExpenses")
    overrideNetBalance: Optional[float] = Field(None, alias="overrideNetBalance")
    installment1Amount: Optional[float] = Field(1000.0, alias="installment1Amount")
    installment2Amount: Optional[float] = Field(3000.0, alias="installment2Amount")
    installment3Amount: Optional[float] = Field(3500.0, alias="installment3Amount")

    class Config:
        populate_by_name = True

class AdminRegister(BaseModel):
    username: str
    passwordHash: str = Field(..., alias="passwordHash")

    class Config:
        populate_by_name = True

class AdminPasswordUpdate(BaseModel):
    passwordHash: str = Field(..., alias="passwordHash")

    class Config:
        populate_by_name = True


# --- API Routes ---

@app.get("/api/seed")
def trigger_seed():
    try:
        seed_db()
        return {"success": True, "message": "Database seeded successfully."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/fix")
def trigger_fix():
    try:
        import os
        from database import DB_PATH
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # 1. Update total_fee and pending_amount
        cursor.execute("UPDATE students SET total_fee = 7500.0, pending_amount = 7500.0 - paid_amount")
        conn.commit()
        
        # 2. Get verification count
        cursor.execute("SELECT COUNT(*) FROM students")
        count = cursor.fetchone()[0]
        
        # 3. Check what database file we are using
        db_real_path = os.path.abspath(DB_PATH)
        
        conn.close()
        return {
            "success": True, 
            "message": f"Database successfully updated. Set total_fee = 7500.0 for all {count} students.",
            "db_path": db_real_path
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/reset")
def trigger_reset():
    try:
        seed_db()
        return {"success": True, "message": "Database reset completed."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# --- Students ---

@app.get("/api/students")
def get_students():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, roll_number, name, department, phone, total_fee, paid_amount, pending_amount FROM students ORDER BY roll_number * 1 ASC, roll_number ASC")
    rows = cursor.fetchall()
    conn.close()
    
    students = []
    for r in rows:
        students.append({
            "id": r["id"],
            "rollNumber": r["roll_number"],
            "name": r["name"],
            "department": r["department"],
            "phone": r["phone"],
            "totalFee": r["total_fee"],
            "paidAmount": r["paid_amount"],
            "pendingAmount": r["pending_amount"]
        })
    return students

@app.post("/api/students", status_code=201)
def add_student(student: StudentCreate):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Check duplicate roll number
    cursor.execute("SELECT id FROM students WHERE roll_number = ?", (student.rollNumber,))
    if cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=400, detail=f"Roll Number {student.rollNumber} already exists.")
    
    student_id = f"student_{int(datetime.datetime.now().timestamp() * 1000)}"
    cursor.execute(
        "INSERT INTO students (id, roll_number, name, department, phone, total_fee, paid_amount, pending_amount) VALUES (?, ?, ?, ?, ?, ?, 0.0, ?)",
        (student_id, student.rollNumber, student.name, student.department, student.phone, student.totalFee, student.totalFee)
    )
    
    # Insert 3 default payment installments
    for i in range(1, 4):
        pay_id = f"pay_{student_id}_{i}_{uuid.uuid4().hex[:6]}"
        cursor.execute(
            "INSERT INTO payments (id, student_id, installment_number, status) VALUES (?, ?, ?, 'Not Paid')",
            (pay_id, student_id, i)
        )
        
    conn.commit()
    conn.close()
    
    return {
        "id": student_id,
        "rollNumber": student.rollNumber,
        "name": student.name,
        "department": student.department,
        "phone": student.phone,
        "totalFee": student.totalFee,
        "paidAmount": 0.0,
        "pendingAmount": student.totalFee
    }

@app.put("/api/students/{id}")
def update_student(id: str, student: StudentUpdate):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Check if student exists
    cursor.execute("SELECT id FROM students WHERE id = ?", (id,))
    if not cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Student profile not found.")
        
    cursor.execute(
        "UPDATE students SET roll_number = ?, name = ?, department = ?, phone = ?, total_fee = ?, paid_amount = ?, pending_amount = ? WHERE id = ?",
        (student.rollNumber, student.name, student.department, student.phone, student.totalFee, student.paidAmount, student.pendingAmount, id)
    )
    conn.commit()
    conn.close()
    return {"success": True}

@app.delete("/api/students/{id}")
def delete_student(id: str):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM payments WHERE student_id = ?", (id,))
    cursor.execute("DELETE FROM students WHERE id = ?", (id,))
    conn.commit()
    conn.close()
    return {"success": True}


# --- Payments ---

@app.get("/api/payments")
def get_payments():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, student_id, installment_number, status FROM payments")
    rows = cursor.fetchall()
    conn.close()
    
    payments = []
    for r in rows:
        payments.append({
            "id": r["id"],
            "studentId": r["student_id"],
            "installmentNumber": r["installment_number"],
            "status": r["status"]
        })
    return payments

@app.post("/api/payments")
def update_payment(payment: PaymentUpdate):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Check if student exists
    cursor.execute("SELECT id FROM students WHERE id = ?", (payment.studentId,))
    if not cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Student not found.")
        
    # Check if installment exists
    cursor.execute(
        "SELECT id FROM payments WHERE student_id = ? AND installment_number = ?", 
        (payment.studentId, payment.installmentNumber)
    )
    row = cursor.fetchone()
    if row:
        cursor.execute(
            "UPDATE payments SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE student_id = ? AND installment_number = ?",
            (payment.status, payment.studentId, payment.installmentNumber)
        )
    else:
        pay_id = f"pay_{payment.studentId}_{payment.installmentNumber}_{uuid.uuid4().hex[:6]}"
        cursor.execute(
            "INSERT INTO payments (id, student_id, installment_number, status) VALUES (?, ?, ?, ?)",
            (pay_id, payment.studentId, payment.installmentNumber, payment.status)
        )
        
    # Recalculate student paid and pending fee amounts
    recalculate_student_fees(conn, payment.studentId)
    
    conn.commit()
    conn.close()
    return {"success": True}


# --- Expenses ---

@app.get("/api/expenses")
def get_expenses():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, expense_name, category, amount, date, google_drive_bill_link FROM expenses ORDER BY date DESC")
    rows = cursor.fetchall()
    conn.close()
    
    expenses = []
    for r in rows:
        expenses.append({
            "id": r["id"],
            "title": r["expense_name"],
            "category": r["category"],
            "amount": r["amount"],
            "expenseDate": r["date"],
            "billLink": r["google_drive_bill_link"] or ""
        })
    return expenses

@app.post("/api/expenses", status_code=201)
def add_expense(expense: ExpenseCreate):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    exp_id = f"exp_{int(datetime.datetime.now().timestamp() * 1000)}"
    cursor.execute(
        "INSERT INTO expenses (id, expense_name, category, amount, date, google_drive_bill_link) VALUES (?, ?, ?, ?, ?, ?)",
        (exp_id, expense.title, expense.category, expense.amount, expense.expenseDate, expense.billLink)
    )
    conn.commit()
    conn.close()
    
    return {
        "id": exp_id,
        "title": expense.title,
        "category": expense.category,
        "amount": expense.amount,
        "expenseDate": expense.expenseDate,
        "billLink": expense.billLink
    }

@app.put("/api/expenses/{id}")
def update_expense(id: str, expense: ExpenseCreate):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT id FROM expenses WHERE id = ?", (id,))
    if not cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Expense not found.")
        
    cursor.execute(
        "UPDATE expenses SET expense_name = ?, category = ?, amount = ?, date = ?, google_drive_bill_link = ? WHERE id = ?",
        (expense.title, expense.category, expense.amount, expense.expenseDate, expense.billLink, id)
    )
    conn.commit()
    conn.close()
    return {"success": True}

@app.delete("/api/expenses/{id}")
def delete_expense(id: str):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM expenses WHERE id = ?", (id,))
    conn.commit()
    conn.close()
    return {"success": True}


# --- Announcements ---

@app.get("/api/announcements")
def get_announcements():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT id, title, description, date FROM announcements ORDER BY date DESC")
    rows = cursor.fetchall()
    conn.close()
    
    announcements = []
    for r in rows:
        announcements.append({
            "id": r["id"],
            "title": r["title"],
            "content": r["description"],
            "createdAt": r["date"]
        })
    return announcements

@app.post("/api/announcements", status_code=201)
def add_announcement(ann: AnnouncementCreate):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    ann_id = f"ann_{int(datetime.datetime.now().timestamp() * 1000)}"
    # Date stored as ISO 8601 string
    created_at = datetime.datetime.now().isoformat()
    cursor.execute(
        "INSERT INTO announcements (id, title, description, date) VALUES (?, ?, ?, ?)",
        (ann_id, ann.title, ann.content, created_at)
    )
    conn.commit()
    conn.close()
    
    return {
        "id": ann_id,
        "title": ann.title,
        "content": ann.content,
        "createdAt": created_at
    }

@app.delete("/api/announcements/{id}")
def delete_announcement(id: str):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM announcements WHERE id = ?", (id,))
    conn.commit()
    conn.close()
    return {"success": True}


# --- Settings ---

@app.get("/api/settings")
def get_settings():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT iv_date, expected_amount, override_total_paid, override_total_expenses, override_net_balance, "
                   "installment_1_amount, installment_2_amount, installment_3_amount FROM settings WHERE id = 1")
    row = cursor.fetchone()
    conn.close()
    
    if not row:
        return {
            "ivDate": "2026-09-16T09:00:00+05:30", 
            "expectedAmount": 400000.0,
            "overrideTotalPaid": None,
            "overrideTotalExpenses": None,
            "overrideNetBalance": None,
            "installment1Amount": 3000.0,
            "installment2Amount": 3000.0,
            "installment3Amount": 4000.0
        }
    return {
        "ivDate": row["iv_date"],
        "expectedAmount": row["expected_amount"],
        "overrideTotalPaid": row["override_total_paid"],
        "overrideTotalExpenses": row["override_total_expenses"],
        "overrideNetBalance": row["override_net_balance"],
        "installment1Amount": row["installment_1_amount"],
        "installment2Amount": row["installment_2_amount"],
        "installment3Amount": row["installment_3_amount"]
    }

@app.put("/api/settings")
def update_settings(settings: SettingsUpdate):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "INSERT INTO settings (id, iv_date, expected_amount, override_total_paid, override_total_expenses, override_net_balance, "
        "installment_1_amount, installment_2_amount, installment_3_amount, updated_at) "
        "VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP) "
        "ON CONFLICT(id) DO UPDATE SET iv_date = excluded.iv_date, expected_amount = excluded.expected_amount, "
        "override_total_paid = excluded.override_total_paid, override_total_expenses = excluded.override_total_expenses, "
        "override_net_balance = excluded.override_net_balance, "
        "installment_1_amount = excluded.installment_1_amount, installment_2_amount = excluded.installment_2_amount, "
        "installment_3_amount = excluded.installment_3_amount, updated_at = CURRENT_TIMESTAMP",
        (settings.ivDate, settings.expectedAmount, settings.overrideTotalPaid, settings.overrideTotalExpenses, settings.overrideNetBalance,
         settings.installment1Amount, settings.installment2Amount, settings.installment3Amount)
    )
    
    # Recalculate fees for all students in the database since installment amounts might have changed
    cursor.execute("SELECT id FROM students")
    rows = cursor.fetchall()
    student_ids = [r["id"] for r in rows]
    for s_id in student_ids:
        recalculate_student_fees(conn, s_id)
        
    conn.commit()
    conn.close()
    return {"success": True}

@app.get("/api/systime")
def get_systime():
    # Return server system time in ISO format and timestamp in ms
    now = datetime.datetime.now(datetime.timezone.utc)
    return {
        "iso": now.isoformat(),
        "timestamp": now.timestamp() * 1000 # in milliseconds
    }


# --- Admins ---

@app.get("/api/admins/exists")
def check_admins_exist():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM admins")
    count = cursor.fetchone()[0]
    conn.close()
    return count > 0

@app.post("/api/admins", status_code=201)
def register_admin(admin: AdminRegister):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Check if username exists
    cursor.execute("SELECT id FROM admins WHERE LOWER(username) = LOWER(?)", (admin.username,))
    if cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=400, detail="Username already exists.")
        
    admin_id = f"admin_{int(datetime.datetime.now().timestamp() * 1000)}"
    cursor.execute(
        "INSERT INTO admins (id, username, password_hash, role) VALUES (?, ?, ?, 'admin')",
        (admin_id, admin.username, admin.passwordHash)
    )
    conn.commit()
    conn.close()
    return {"success": True}

@app.get("/api/admins/{username}")
def get_admin_profile(username: str):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT username, password_hash, role FROM admins WHERE LOWER(username) = LOWER(?)", (username,))
    row = cursor.fetchone()
    conn.close()
    
    if not row:
        return None
    return {
        "username": row["username"],
        "passwordHash": row["password_hash"],
        "role": row["role"]
    }

@app.put("/api/admins/{username}/password")
def update_admin_password(username: str, data: AdminPasswordUpdate):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT id FROM admins WHERE LOWER(username) = LOWER(?)", (username,))
    if not cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Admin user not found.")
        
    cursor.execute(
        "UPDATE admins SET password_hash = ? WHERE LOWER(username) = LOWER(?)",
        (data.passwordHash, username)
    )
    conn.commit()
    conn.close()
    return {"success": True}
