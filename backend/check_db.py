import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "goa_iv.db")

def check():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("SELECT roll_number, name, total_fee, paid_amount, pending_amount FROM students LIMIT 5")
    rows = cursor.fetchall()
    for r in rows:
        print(f"Roll: {r[0]}, Name: {r[1]}, Total Fee: {r[2]}, Paid: {r[3]}, Pending: {r[4]}")
    conn.close()

if __name__ == "__main__":
    check()
