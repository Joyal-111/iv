-- Goa IV Finance Management Portal PostgreSQL Schema
-- Run this in your Supabase SQL Editor to set up the required tables.

-- Drop existing tables if they exist
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS students CASCADE;
DROP TABLE IF EXISTS expenses CASCADE;
DROP TABLE IF EXISTS announcements CASCADE;
DROP TABLE IF EXISTS settings CASCADE;
DROP TABLE IF EXISTS admins CASCADE;

-- 1. Students Table
CREATE TABLE students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    roll_number VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    department VARCHAR(100) DEFAULT 'Computer Science',
    phone VARCHAR(50) DEFAULT '',
    total_fee NUMERIC DEFAULT 10000,
    paid_amount NUMERIC DEFAULT 0,
    pending_amount NUMERIC DEFAULT 10000,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 2. Payments Table (Installments tracking)
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID REFERENCES students(id) ON DELETE CASCADE,
    installment_number INT NOT NULL CHECK (installment_number IN (1, 2, 3)),
    status VARCHAR(50) NOT NULL DEFAULT 'Not Paid' CHECK (status IN ('Payment Done', 'Not Paid')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    UNIQUE (student_id, installment_number)
);

-- 3. Expenses Table
CREATE TABLE expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    expense_name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL,
    amount NUMERIC NOT NULL,
    date DATE NOT NULL,
    google_drive_bill_link TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 4. Announcements Table
CREATE TABLE announcements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    date TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 5. Settings Table (Single Row configuration)
CREATE TABLE settings (
    id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    iv_date TIMESTAMP WITH TIME ZONE DEFAULT (now() + interval '180 days'),
    expected_amount NUMERIC DEFAULT 400000,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Initialize settings with a default row
INSERT INTO settings (id, iv_date, expected_amount)
VALUES (1, '2026-10-15 09:00:00+00', 400000)
ON CONFLICT (id) DO NOTHING;

-- 6. Admins Table (For custom username login fallback)
CREATE TABLE admins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'admin',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Enable Row Level Security (RLS) or add default policies if required.
ALTER TABLE students ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE admins ENABLE ROW LEVEL SECURITY;

-- Create Policies for public read
CREATE POLICY "Allow public read access to students" ON students FOR SELECT USING (true);
CREATE POLICY "Allow public read access to payments" ON payments FOR SELECT USING (true);
CREATE POLICY "Allow public read access to expenses" ON expenses FOR SELECT USING (true);
CREATE POLICY "Allow public read access to announcements" ON announcements FOR SELECT USING (true);
CREATE POLICY "Allow public read access to settings" ON settings FOR SELECT USING (true);

-- Create Policies for full admin access (can be refined based on Supabase Auth roles)
CREATE POLICY "Allow all actions for authenticated users on students" ON students FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions for authenticated users on payments" ON payments FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions for authenticated users on expenses" ON expenses FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions for authenticated users on announcements" ON announcements FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions for authenticated users on settings" ON settings FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions for authenticated users on admins" ON admins FOR ALL USING (true) WITH CHECK (true);
