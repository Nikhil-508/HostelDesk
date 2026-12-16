-- StayLedger / HostelDesk D1 SQLite Schema

CREATE TABLE IF NOT EXISTS app_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  hostel_id TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('Owner', 'Warden')),
  hostel_name TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_users_hostel_id ON users(hostel_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,
  hostel_id TEXT NOT NULL,
  name TEXT NOT NULL,
  floor TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('Dorm', 'Private')),
  total_beds INTEGER NOT NULL,
  monthly_rent INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rooms_hostel_id ON rooms(hostel_id);

CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  hostel_id TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  guardian_phone TEXT NOT NULL DEFAULT '',
  id_proof TEXT NOT NULL DEFAULT '',
  room_id TEXT NOT NULL,
  bed_number TEXT NOT NULL,
  check_in_date TEXT NOT NULL,
  monthly_rent INTEGER NOT NULL,
  deposit_amount INTEGER NOT NULL DEFAULT 0,
  fee_status TEXT NOT NULL CHECK (fee_status IN ('Paid', 'Pending'))
);

CREATE INDEX IF NOT EXISTS idx_students_hostel_id ON students(hostel_id);
CREATE INDEX IF NOT EXISTS idx_students_room_id ON students(room_id);

CREATE TABLE IF NOT EXISTS ledger (
  id TEXT PRIMARY KEY,
  hostel_id TEXT NOT NULL,
  student_name TEXT NOT NULL,
  room_name TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('Check-in', 'Rent Payment', 'Check-out')),
  amount INTEGER NOT NULL,
  date TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('Paid', 'Pending', 'Settled')),
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ledger_hostel_date ON ledger(hostel_id, date DESC, created_at DESC);
