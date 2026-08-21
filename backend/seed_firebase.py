import urllib.request
import json
import hashlib

# Hash helper matching TypeScript implementation
def hash_password(password):
    return hashlib.sha256(password.encode('utf-8')).hexdigest()

def get_normalized_username(username):
    return username.strip().lower().replace(' ', '_').replace('?', '_')

# Firebase Database root URL
DB_URL = "https://iv-goa-default-rtdb.asia-southeast1.firebasedatabase.app"

# 1. Default Settings
settings = {
    "ivDate": "2026-09-16T09:00:00+05:30",
    "expectedAmount": 457500.0,
    "overrideTotalPaid": None,
    "overrideTotalExpenses": None,
    "overrideNetBalance": None,
    "installment1Amount": 1000.0,
    "installment2Amount": 3000.0,
    "installment3Amount": 3500.0
}

# 2. Default Admins
admins = {
    get_normalized_username("admin"): {
        "id": "admin_1",
        "username": "admin",
        "passwordHash": hash_password("admin"),
        "role": "admin"
    },
    get_normalized_username("ABIN SAJI"): {
        "id": "admin_2",
        "username": "ABIN SAJI",
        "passwordHash": hash_password("brep_s5_csc"),
        "role": "admin"
    },
    get_normalized_username("JOYAL JESTIN"): {
        "id": "admin_3",
        "username": "JOYAL JESTIN",
        "passwordHash": hash_password("joyal987???"),
        "role": "admin"
    },
    get_normalized_username("LIZ ANN TOAS"): {
        "id": "admin_4",
        "username": "LIZ ANN TOAS",
        "passwordHash": hash_password("brep_s5_csc"),
        "role": "admin"
    }
}

# 3. 61 Students & Default Payments (1st Paid, others Unpaid)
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

students = {}
payments = {}

for idx, name in enumerate(student_names, start=1):
    student_id = f"student_{idx}"
    roll = str(idx)
    phone = f"+91 90000 000{str(idx).zfill(2)}"
    
    students[student_id] = {
        "id": student_id,
        "rollNumber": roll,
        "name": name,
        "department": "Computer Science",
        "phone": phone,
        "totalFee": 7500.0
    }
    
    # 3 installments
    payments[f"pay_{student_id}_1"] = {
        "id": f"pay_{student_id}_1",
        "studentId": student_id,
        "installmentNumber": 1,
        "status": "Payment Done"
    }
    payments[f"pay_{student_id}_2"] = {
        "id": f"pay_{student_id}_2",
        "studentId": student_id,
        "installmentNumber": 2,
        "status": "Not Paid"
    }
    payments[f"pay_{student_id}_3"] = {
        "id": f"pay_{student_id}_3",
        "studentId": student_id,
        "installmentNumber": 3,
        "status": "Not Paid"
    }

# 4. Expenses
expenses = {
    "exp_1": {"id": "exp_1", "title": "IRCTC Train Bookings (Round Trip)", "category": "Train", "amount": 145000.0, "expenseDate": "2026-07-15", "billLink": "https://drive.google.com/file/d/1A2B3C4D5E6F7G8H9I0J/view"},
    "exp_2": {"id": "exp_2", "title": "Hotel Holiday Inn Goa Advance Booking", "category": "Hotel", "amount": 110000.0, "expenseDate": "2026-07-20", "billLink": "https://drive.google.com/file/d/1K2L3M4N5O6P7Q8R9S0T/view"},
    "exp_3": {"id": "exp_3", "title": "Luxury Tourist Bus Rental (Advance)", "category": "Bus", "amount": 45000.0, "expenseDate": "2026-07-22", "billLink": "https://drive.google.com/file/d/1U2V3W4X5Y6Z7A8B9C0D/view"},
    "exp_4": {"id": "exp_4", "title": "Industrial Visit Entry Permits & Coordinator Charges", "category": "Other Expenses", "amount": 15000.0, "expenseDate": "2026-07-25", "billLink": "https://drive.google.com/file/d/1E2F3G4H5I6J7K8L9M0N/view"},
    "exp_5": {"id": "exp_5", "title": "Student Evening Buffet Catering (Day 1)", "category": "Food", "amount": 25000.0, "expenseDate": "2026-07-28", "billLink": "https://drive.google.com/file/d/1Q2R3S4T5U6V7W8X9Y0Z/view"}
}

# 5. Announcements
import time
now = int(time.time())
announcements = {
    "ann_1": {"id": "ann_1", "title": "Train Tickets Booked", "content": "Confirming that round-trip train tickets have been booked for all 61 students. Copy of the group ticket is attached.", "createdAt": {"seconds": now - 86400 * 3}},
    "ann_2": {"id": "ann_2", "title": "Hotel Bookings Confirmed", "content": "We have confirmed rooms at Holiday Inn Goa. Rooms are allocated on a 3-sharing basis.", "createdAt": {"seconds": now - 86400 * 2}},
    "ann_3": {"id": "ann_3", "title": "First Installment Payment Deadline", "content": "Please pay the 1st Installment (₹3,000) by the end of this week to finalize booking manifests.", "createdAt": {"seconds": now - 86400 * 1}}
}

# Perform PUT request to write data
def upload_to_rtdb(node_name, data):
    url = f"{DB_URL}/{node_name}.json"
    print(f"Uploading {node_name} to Firebase...")
    req = urllib.request.Request(
        url,
        data=json.dumps(data).encode('utf-8'),
        headers={'Content-Type': 'application/json'},
        method='PUT'
    )
    with urllib.request.urlopen(req) as response:
        print(f"Status: {response.getcode()}")

try:
    upload_to_rtdb("settings", settings)
    upload_to_rtdb("admins", admins)
    upload_to_rtdb("students", students)
    upload_to_rtdb("payments", payments)
    upload_to_rtdb("expenses", expenses)
    upload_to_rtdb("announcements", announcements)
    print("\nDatabase seeded successfully!")
except Exception as e:
    print("Error seeding database:", e)
