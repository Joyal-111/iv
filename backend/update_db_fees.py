import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "goa_iv.db")

def update_fees():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Update total_fee and pending_amount
    cursor.execute("UPDATE students SET total_fee = 7500.0, pending_amount = 7500.0 - paid_amount")
    conn.commit()
    
    # Print validation count
    cursor.execute("SELECT COUNT(*) FROM students")
    count = cursor.fetchone()[0]
    print(f"Database updated: Set all {count} students total_fee = 7500.0 and updated pending_amount.")
    
    conn.close()

if __name__ == "__main__":
    update_fees()
