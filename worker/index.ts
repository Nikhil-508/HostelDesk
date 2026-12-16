import {
  hashPassword,
  randomHex,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from './crypto';
import type { Env, SessionPayload, UserRole } from './types';

const COOKIE_NAME = 'stayledger_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface UserRow {
  id: string;
  hostel_id: string;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  hostel_name: string;
}

interface RoomRow {
  id: string;
  hostel_id: string;
  name: string;
  floor: string;
  type: 'Dorm' | 'Private';
  total_beds: number;
  monthly_rent: number;
}

interface StudentRow {
  id: string;
  hostel_id: string;
  name: string;
  phone: string;
  guardian_phone: string;
  id_proof: string;
  room_id: string;
  bed_number: string;
  check_in_date: string;
  monthly_rent: number;
  deposit_amount: number;
  fee_status: 'Paid' | 'Pending';
}

interface LedgerRow {
  id: string;
  hostel_id: string;
  student_name: string;
  room_name: string;
  action: 'Check-in' | 'Rent Payment' | 'Check-out';
  amount: number;
  date: string;
  status: 'Paid' | 'Pending' | 'Settled';
  created_at: string;
}

function todayIST(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

function json(data: unknown, status = 200, headers?: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers,
    },
  });
}

function parseCookies(header: string | null): Record<string, string> {
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    result[key] = decodeURIComponent(val);
  }
  return result;
}

function makeSessionCookie(token: string, isHttps: boolean, maxAgeSeconds = 2592000): string {
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

async function getSessionSecret(env: Env): Promise<string> {
  if (env.AUTH_SECRET && env.AUTH_SECRET.length >= 16) {
    return env.AUTH_SECRET;
  }
  const existing = await env.DB.prepare(
    `SELECT value FROM app_config WHERE key = 'session_secret'`
  ).first<{ value: string }>();
  if (existing?.value) return existing.value;

  const generated = randomHex(32);
  await env.DB.prepare(
    `INSERT OR IGNORE INTO app_config (key, value) VALUES ('session_secret', ?)`
  )
    .bind(generated)
    .run();

  const saved = await env.DB.prepare(
    `SELECT value FROM app_config WHERE key = 'session_secret'`
  ).first<{ value: string }>();
  return saved?.value ?? generated;
}

async function ensureDemoSeeded(env: Env): Promise<void> {
  const seeded = await env.DB.prepare(
    `SELECT value FROM app_config WHERE key = 'demo_seeded'`
  ).first<{ value: string }>();
  if (seeded?.value === '1') return;

  const countRow = await env.DB.prepare(`SELECT COUNT(*) as cnt FROM users`).first<{ cnt: number }>();
  if ((countRow?.cnt ?? 0) > 0) {
    await env.DB.prepare(
      `INSERT OR REPLACE INTO app_config (key, value) VALUES ('demo_seeded', '1')`
    ).run();
    return;
  }

  const demoPasswordHash = await hashPassword('password123');
  const nowIso = new Date().toISOString();
  const hostelId = 'h-demo';

  await env.DB.batch([
    env.DB.prepare(
      `INSERT OR IGNORE INTO users (id, hostel_id, name, email, password_hash, role, hostel_name, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      'u-owner',
      hostelId,
      'Hostel Owner',
      'owner@stayledger.com',
      demoPasswordHash,
      'Owner',
      'StayLedger Residency',
      nowIso
    ),
    env.DB.prepare(
      `INSERT OR IGNORE INTO users (id, hostel_id, name, email, password_hash, role, hostel_name, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      'u-warden',
      hostelId,
      'Chief Warden',
      'warden@stayledger.com',
      demoPasswordHash,
      'Warden',
      'StayLedger Residency',
      nowIso
    ),
    env.DB.prepare(
      `INSERT OR IGNORE INTO rooms (id, hostel_id, name, floor, type, total_beds, monthly_rent)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind('r1', hostelId, '6 Sharing Dorm (Lower Bed)', '1st Floor', 'Dorm', 6, 4500),
    env.DB.prepare(
      `INSERT OR IGNORE INTO rooms (id, hostel_id, name, floor, type, total_beds, monthly_rent)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind('r2', hostelId, '6 Sharing Dorm (Upper Bed)', '1st Floor', 'Dorm', 6, 4200),
    env.DB.prepare(
      `INSERT OR IGNORE INTO rooms (id, hostel_id, name, floor, type, total_beds, monthly_rent)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind('r3', hostelId, '4 Sharing Single Bed', '2nd Floor', 'Dorm', 4, 6500),
    env.DB.prepare(
      `INSERT OR IGNORE INTO rooms (id, hostel_id, name, floor, type, total_beds, monthly_rent)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind('r4', hostelId, 'Single Room', '3rd Floor', 'Private', 1, 9000),
    env.DB.prepare(
      `INSERT OR IGNORE INTO students (id, hostel_id, name, phone, guardian_phone, id_proof, room_id, bed_number, check_in_date, monthly_rent, deposit_amount, fee_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind('s1', hostelId, 'Arjun Nair', '+91 98765 43210', '', '', 'r1', 'Lower Bed 1', todayIST(), 4500, 5000, 'Paid'),
    env.DB.prepare(
      `INSERT OR IGNORE INTO students (id, hostel_id, name, phone, guardian_phone, id_proof, room_id, bed_number, check_in_date, monthly_rent, deposit_amount, fee_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind('s2', hostelId, 'Meera Menon', '+91 98111 22334', '', '', 'r4', 'Bed 1', todayIST(), 9000, 10000, 'Paid'),
    env.DB.prepare(
      `INSERT OR IGNORE INTO students (id, hostel_id, name, phone, guardian_phone, id_proof, room_id, bed_number, check_in_date, monthly_rent, deposit_amount, fee_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind('s3', hostelId, 'Rahul Krishnan', '+91 97654 11223', '', '', 'r3', 'Bed 2', todayIST(), 6500, 5000, 'Pending'),
    env.DB.prepare(
      `INSERT OR IGNORE INTO ledger (id, hostel_id, student_name, room_name, action, amount, date, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind('l1', hostelId, 'Arjun Nair', '6 Sharing Dorm (Lower Bed)', 'Check-in', 4500, todayIST(), 'Paid', nowIso),
    env.DB.prepare(
      `INSERT OR IGNORE INTO ledger (id, hostel_id, student_name, room_name, action, amount, date, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind('l2', hostelId, 'Meera Menon', 'Single Room', 'Rent Payment', 9000, todayIST(), 'Paid', nowIso),
    env.DB.prepare(
      `INSERT OR IGNORE INTO ledger (id, hostel_id, student_name, room_name, action, amount, date, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind('l3', hostelId, 'Rahul Krishnan', '4 Sharing Single Bed', 'Check-in', 6500, todayIST(), 'Pending', nowIso),
    env.DB.prepare(
      `INSERT OR REPLACE INTO app_config (key, value) VALUES ('demo_seeded', '1')`
    ),
  ]);
}

function toSafeUser(row: UserRow) {
  return {
    id: row.id,
    hostelId: row.hostel_id,
    name: row.name,
    email: row.email,
    role: row.role,
    hostelName: row.hostel_name,
  };
}

function mapRoom(row: RoomRow) {
  return {
    id: row.id,
    name: row.name,
    floor: row.floor,
    type: row.type,
    totalBeds: row.total_beds,
    monthlyRent: row.monthly_rent,
  };
}

function mapStudent(row: StudentRow) {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    guardianPhone: row.guardian_phone || undefined,
    idProof: row.id_proof || undefined,
    roomId: row.room_id,
    bedNumber: row.bed_number,
    checkInDate: row.check_in_date,
    monthlyRent: row.monthly_rent,
    depositAmount: row.deposit_amount || undefined,
    feeStatus: row.fee_status,
  };
}

function mapLedger(row: LedgerRow, includeAmount: boolean) {
  return {
    id: row.id,
    studentName: row.student_name,
    roomName: row.room_name,
    action: row.action,
    amount: includeAmount ? row.amount : 0,
    date: row.date,
    status: row.status,
  };
}

async function getAuthenticatedUser(request: Request, env: Env): Promise<UserRow | null> {
  const cookies = parseCookies(request.headers.get('Cookie'));
  const token = cookies[COOKIE_NAME];
  if (!token) return null;

  const secret = await getSessionSecret(env);
  const payload = await verifySessionToken(token, secret);
  if (!payload) return null;

  const user = await env.DB.prepare(
    `SELECT id, hostel_id, name, email, password_hash, role, hostel_name FROM users WHERE id = ?`
  )
    .bind(payload.userId)
    .first<UserRow>();
  return user ?? null;
}

async function readJsonBody<T>(request: Request): Promise<T | null> {
  try {
    return (await request.json()) as T;
  } catch {
    return null;
  }
}

function csvEscape(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function handleApi(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();
  const isHttps = url.protocol === 'https:';

  if (path === '/api/health' && method === 'GET') {
    return json({ ok: true, date: todayIST() });
  }

  // Auth routes
  if (path === '/api/auth/me' && method === 'GET') {
    await ensureDemoSeeded(env);
    const user = await getAuthenticatedUser(request, env);
    return json({ user: user ? toSafeUser(user) : null });
  }

  if (path === '/api/auth/login' && method === 'POST') {
    await ensureDemoSeeded(env);
    const body = await readJsonBody<{ email?: string; password?: string }>(request);
    const email = body?.email?.trim().toLowerCase() ?? '';
    const password = body?.password ?? '';
    if (!email || !password) {
      return json({ error: 'Email and password are required.' }, 400);
    }

    const user = await env.DB.prepare(
      `SELECT id, hostel_id, name, email, password_hash, role, hostel_name FROM users WHERE email = ?`
    )
      .bind(email)
      .first<UserRow>();

    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return json({ error: 'Invalid email or password.' }, 401);
    }

    const secret = await getSessionSecret(env);
    const payload: SessionPayload = {
      userId: user.id,
      hostelId: user.hostel_id,
      role: user.role,
      exp: Date.now() + SESSION_TTL_MS,
    };
    const token = await signSessionToken(payload, secret);

    return json(
      { user: toSafeUser(user) },
      200,
      { 'Set-Cookie': makeSessionCookie(token, isHttps) }
    );
  }

  if (path === '/api/auth/register' && method === 'POST') {
    await ensureDemoSeeded(env);
    const body = await readJsonBody<{
      name?: string;
      email?: string;
      password?: string;
      hostelName?: string;
    }>(request);

    const name = body?.name?.trim() ?? '';
    const email = body?.email?.trim().toLowerCase() ?? '';
    const password = body?.password ?? '';
    const hostelName = body?.hostelName?.trim() || 'My Hostel';

    if (!name || !email || password.length < 6) {
      return json({ error: 'Name, valid email, and password (6+ chars) are required.' }, 400);
    }

    const existing = await env.DB.prepare(`SELECT id FROM users WHERE email = ?`)
      .bind(email)
      .first<{ id: string }>();
    if (existing) {
      return json({ error: 'An account with this email already exists.' }, 409);
    }

    const userId = `u-${crypto.randomUUID().slice(0, 12)}`;
    const hostelId = `h-${crypto.randomUUID().slice(0, 12)}`;
    const passwordHash = await hashPassword(password);
    const nowIso = new Date().toISOString();

    await env.DB.prepare(
      `INSERT INTO users (id, hostel_id, name, email, password_hash, role, hostel_name, created_at)
       VALUES (?, ?, ?, ?, ?, 'Owner', ?, ?)`
    )
      .bind(userId, hostelId, name, email, passwordHash, hostelName, nowIso)
      .run();

    const secret = await getSessionSecret(env);
    const token = await signSessionToken(
      { userId, hostelId, role: 'Owner', exp: Date.now() + SESSION_TTL_MS },
      secret
    );

    return json(
      {
        user: {
          id: userId,
          hostelId,
          name,
          email,
          role: 'Owner' as UserRole,
          hostelName,
        },
      },
      201,
      { 'Set-Cookie': makeSessionCookie(token, isHttps) }
    );
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    return json(
      { ok: true },
      200,
      { 'Set-Cookie': makeSessionCookie('', isHttps, 0) }
    );
  }

  // All routes below require authentication
  const user = await getAuthenticatedUser(request, env);
  if (!user) {
    return json({ error: 'Authentication required.' }, 401);
  }

  const isOwner = user.role === 'Owner';

  if (path === '/api/auth/change-password' && method === 'POST') {
    const body = await readJsonBody<{ currentPassword?: string; newPassword?: string }>(request);
    const currentPassword = body?.currentPassword ?? '';
    const newPassword = body?.newPassword ?? '';
    if (!currentPassword || newPassword.length < 6) {
      return json({ error: 'Current password and new password (6+ chars) are required.' }, 400);
    }
    if (!(await verifyPassword(currentPassword, user.password_hash))) {
      return json({ error: 'Current password is incorrect.' }, 400);
    }
    const newHash = await hashPassword(newPassword);
    await env.DB.prepare(`UPDATE users SET password_hash = ? WHERE id = ?`)
      .bind(newHash, user.id)
      .run();
    return json({ ok: true });
  }

  if (path === '/api/bootstrap' && method === 'GET') {
    const [roomsRes, studentsRes, ledgerRes] = await Promise.all([
      env.DB.prepare(
        `SELECT id, hostel_id, name, floor, type, total_beds, monthly_rent
         FROM rooms WHERE hostel_id = ? ORDER BY floor ASC, name ASC`
      )
        .bind(user.hostel_id)
        .all<RoomRow>(),
      env.DB.prepare(
        `SELECT id, hostel_id, name, phone, guardian_phone, id_proof, room_id, bed_number, check_in_date, monthly_rent, deposit_amount, fee_status
         FROM students WHERE hostel_id = ? ORDER BY check_in_date DESC, rowid DESC`
      )
        .bind(user.hostel_id)
        .all<StudentRow>(),
      env.DB.prepare(
        `SELECT id, hostel_id, student_name, room_name, action, amount, date, status, created_at
         FROM ledger WHERE hostel_id = ? ORDER BY date DESC, created_at DESC LIMIT 500`
      )
        .bind(user.hostel_id)
        .all<LedgerRow>(),
    ]);

    return json({
      rooms: roomsRes.results.map(mapRoom),
      students: studentsRes.results.map(mapStudent),
      ledger: ledgerRes.results.map((r) => mapLedger(r, isOwner)),
    });
  }

  // Rooms
  if (path === '/api/rooms' && method === 'POST') {
    const body = await readJsonBody<{
      name?: string;
      floor?: string;
      type?: 'Dorm' | 'Private';
      totalBeds?: number;
      monthlyRent?: number;
    }>(request);

    const name = body?.name?.trim() ?? '';
    const floor = body?.floor?.trim() || '1st Floor';
    const type = body?.type === 'Private' ? 'Private' : 'Dorm';
    const totalBeds = Math.max(1, Math.round(Number(body?.totalBeds) || 1));
    const monthlyRent = Math.max(1, Math.round(Number(body?.monthlyRent) || 900));

    if (!name) return json({ error: 'Room name is required.' }, 400);

    const id = `r-${crypto.randomUUID().slice(0, 10)}`;
    await env.DB.prepare(
      `INSERT INTO rooms (id, hostel_id, name, floor, type, total_beds, monthly_rent)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(id, user.hostel_id, name, floor, type, totalBeds, monthlyRent)
      .run();

    return json({ room: { id, name, floor, type, totalBeds, monthlyRent } }, 201);
  }

  if (path.startsWith('/api/rooms/') && method === 'PUT') {
    const roomId = path.slice('/api/rooms/'.length);
    const body = await readJsonBody<{
      name?: string;
      floor?: string;
      type?: 'Dorm' | 'Private';
      totalBeds?: number;
      monthlyRent?: number;
    }>(request);

    const name = body?.name?.trim() ?? '';
    const floor = body?.floor?.trim() || '1st Floor';
    const type = body?.type === 'Private' ? 'Private' : 'Dorm';
    const totalBeds = Math.max(1, Math.round(Number(body?.totalBeds) || 1));
    const monthlyRent = Math.max(1, Math.round(Number(body?.monthlyRent) || 900));

    if (!roomId || !name) return json({ error: 'Invalid room payload.' }, 400);

    await env.DB.prepare(
      `UPDATE rooms SET name = ?, floor = ?, type = ?, total_beds = ?, monthly_rent = ?
       WHERE id = ? AND hostel_id = ?`
    )
      .bind(name, floor, type, totalBeds, monthlyRent, roomId, user.hostel_id)
      .run();

    return json({ room: { id: roomId, name, floor, type, totalBeds, monthlyRent } });
  }

  // Students
  if (path === '/api/students' && method === 'POST') {
    const body = await readJsonBody<{
      name?: string;
      phone?: string;
      guardianPhone?: string;
      idProof?: string;
      roomId?: string;
      bedNumber?: string;
      monthlyRent?: number;
      depositAmount?: number;
      feeStatus?: 'Paid' | 'Pending';
    }>(request);

    const name = body?.name?.trim() ?? '';
    const phone = body?.phone?.trim() || 'N/A';
    const guardianPhone = body?.guardianPhone?.trim() ?? '';
    const idProof = body?.idProof?.trim() ?? '';
    const roomId = body?.roomId?.trim() ?? '';
    const bedNumber = body?.bedNumber?.trim() || 'Bed 1';
    const feeStatus = body?.feeStatus === 'Pending' ? 'Pending' : 'Paid';
    const depositAmount = Math.max(0, Math.round(Number(body?.depositAmount) || 0));

    if (!name || !roomId) {
      return json({ error: 'Student name and room are required.' }, 400);
    }

    const room = await env.DB.prepare(
      `SELECT id, name, monthly_rent, total_beds FROM rooms WHERE id = ? AND hostel_id = ?`
    )
      .bind(roomId, user.hostel_id)
      .first<{ id: string; name: string; monthly_rent: number; total_beds: number }>();
    if (!room) {
      return json({ error: 'Room not found.' }, 404);
    }

    const occupiedRow = await env.DB.prepare(
      `SELECT COUNT(*) as cnt FROM students WHERE room_id = ? AND hostel_id = ?`
    )
      .bind(roomId, user.hostel_id)
      .first<{ cnt: number }>();
    if ((occupiedRow?.cnt ?? 0) >= room.total_beds) {
      return json({ error: `${room.name} is already full.` }, 400);
    }

    const monthlyRent = Math.max(1, Math.round(Number(body?.monthlyRent) || room.monthly_rent));
    const studentId = `s-${crypto.randomUUID().slice(0, 10)}`;
    const ledgerId = `l-${crypto.randomUUID().slice(0, 10)}`;
    const today = todayIST();
    const nowIso = new Date().toISOString();

    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO students (id, hostel_id, name, phone, guardian_phone, id_proof, room_id, bed_number, check_in_date, monthly_rent, deposit_amount, fee_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(
        studentId,
        user.hostel_id,
        name,
        phone,
        guardianPhone,
        idProof,
        roomId,
        bedNumber,
        today,
        monthlyRent,
        depositAmount,
        feeStatus
      ),
      env.DB.prepare(
        `INSERT INTO ledger (id, hostel_id, student_name, room_name, action, amount, date, status, created_at)
         VALUES (?, ?, ?, ?, 'Check-in', ?, ?, ?, ?)`
      ).bind(ledgerId, user.hostel_id, name, room.name, monthlyRent, today, feeStatus, nowIso),
    ]);

    return json(
      {
        student: {
          id: studentId,
          name,
          phone,
          guardianPhone: guardianPhone || undefined,
          idProof: idProof || undefined,
          roomId,
          bedNumber,
          checkInDate: today,
          monthlyRent,
          depositAmount: depositAmount || undefined,
          feeStatus,
        },
        ledgerEntry: {
          id: ledgerId,
          studentName: name,
          roomName: room.name,
          action: 'Check-in',
          amount: isOwner ? monthlyRent : 0,
          date: today,
          status: feeStatus,
        },
      },
      201
    );
  }

  if (path.startsWith('/api/students/') && path.endsWith('/pay') && method === 'POST') {
    const studentId = path.slice('/api/students/'.length, -'/pay'.length);
    const body = await readJsonBody<{ amount?: number }>(request);

    const student = await env.DB.prepare(
      `SELECT id, name, room_id, monthly_rent FROM students WHERE id = ? AND hostel_id = ?`
    )
      .bind(studentId, user.hostel_id)
      .first<{ id: string; name: string; room_id: string; monthly_rent: number }>();

    if (!student) return json({ error: 'Student not found.' }, 404);

    const room = await env.DB.prepare(`SELECT name FROM rooms WHERE id = ? AND hostel_id = ?`)
      .bind(student.room_id, user.hostel_id)
      .first<{ name: string }>();

    const amount = Math.max(1, Math.round(Number(body?.amount) || student.monthly_rent));
    const ledgerId = `l-${crypto.randomUUID().slice(0, 10)}`;
    const today = todayIST();
    const nowIso = new Date().toISOString();
    const roomName = room?.name ?? 'Unknown Room';

    await env.DB.batch([
      env.DB.prepare(`UPDATE students SET fee_status = 'Paid' WHERE id = ? AND hostel_id = ?`).bind(
        studentId,
        user.hostel_id
      ),
      env.DB.prepare(
        `INSERT INTO ledger (id, hostel_id, student_name, room_name, action, amount, date, status, created_at)
         VALUES (?, ?, ?, ?, 'Rent Payment', ?, ?, 'Paid', ?)`
      ).bind(ledgerId, user.hostel_id, student.name, roomName, amount, today, nowIso),
    ]);

    return json({
      studentId,
      ledgerEntry: {
        id: ledgerId,
        studentName: student.name,
        roomName,
        action: 'Rent Payment',
        amount: isOwner ? amount : 0,
        date: today,
        status: 'Paid',
      },
    });
  }

  if (path.startsWith('/api/students/') && path.endsWith('/checkout') && method === 'POST') {
    const studentId = path.slice('/api/students/'.length, -'/checkout'.length);

    const student = await env.DB.prepare(
      `SELECT id, name, room_id FROM students WHERE id = ? AND hostel_id = ?`
    )
      .bind(studentId, user.hostel_id)
      .first<{ id: string; name: string; room_id: string }>();

    if (!student) return json({ error: 'Student not found.' }, 404);

    const room = await env.DB.prepare(`SELECT name FROM rooms WHERE id = ? AND hostel_id = ?`)
      .bind(student.room_id, user.hostel_id)
      .first<{ name: string }>();

    const ledgerId = `l-${crypto.randomUUID().slice(0, 10)}`;
    const today = todayIST();
    const nowIso = new Date().toISOString();
    const roomName = room?.name ?? 'Unknown Room';

    await env.DB.batch([
      env.DB.prepare(`DELETE FROM students WHERE id = ? AND hostel_id = ?`).bind(
        studentId,
        user.hostel_id
      ),
      env.DB.prepare(
        `INSERT INTO ledger (id, hostel_id, student_name, room_name, action, amount, date, status, created_at)
         VALUES (?, ?, ?, ?, 'Check-out', 0, ?, 'Settled', ?)`
      ).bind(ledgerId, user.hostel_id, student.name, roomName, today, nowIso),
    ]);

    return json({
      studentId,
      ledgerEntry: {
        id: ledgerId,
        studentName: student.name,
        roomName,
        action: 'Check-out',
        amount: 0,
        date: today,
        status: 'Settled',
      },
    });
  }

  // Owner-only endpoints
  if (path === '/api/billing/new-month' && method === 'POST') {
    if (!isOwner) return json({ error: 'Only Hostel Owner can start a new billing month.' }, 403);
    await env.DB.prepare(`UPDATE students SET fee_status = 'Pending' WHERE hostel_id = ?`)
      .bind(user.hostel_id)
      .run();
    return json({ ok: true });
  }

  if (path === '/api/staff' && method === 'GET') {
    if (!isOwner) return json({ error: 'Owner access required.' }, 403);
    const staffRes = await env.DB.prepare(
      `SELECT id, hostel_id, name, email, role, hostel_name FROM users WHERE hostel_id = ? ORDER BY role ASC, created_at ASC`
    )
      .bind(user.hostel_id)
      .all<Omit<UserRow, 'password_hash'>>();
    return json({
      staff: staffRes.results.map((u) => ({
        id: u.id,
        hostelId: u.hostel_id,
        name: u.name,
        email: u.email,
        role: u.role,
        hostelName: u.hostel_name,
      })),
    });
  }

  if (path === '/api/staff' && method === 'POST') {
    if (!isOwner) return json({ error: 'Owner access required.' }, 403);
    const body = await readJsonBody<{ name?: string; email?: string; password?: string }>(request);
    const name = body?.name?.trim() ?? '';
    const email = body?.email?.trim().toLowerCase() ?? '';
    const password = body?.password ?? '';

    if (!name || !email || password.length < 6) {
      return json({ error: 'Name, email, and password (6+ chars) are required.' }, 400);
    }

    const existing = await env.DB.prepare(`SELECT id FROM users WHERE email = ?`)
      .bind(email)
      .first<{ id: string }>();
    if (existing) {
      return json({ error: 'An account with this email already exists.' }, 409);
    }

    const staffId = `u-${crypto.randomUUID().slice(0, 12)}`;
    const passwordHash = await hashPassword(password);
    await env.DB.prepare(
      `INSERT INTO users (id, hostel_id, name, email, password_hash, role, hostel_name, created_at)
       VALUES (?, ?, ?, ?, ?, 'Warden', ?, ?)`
    )
      .bind(staffId, user.hostel_id, name, email, passwordHash, user.hostel_name, new Date().toISOString())
      .run();

    return json(
      {
        member: {
          id: staffId,
          hostelId: user.hostel_id,
          name,
          email,
          role: 'Warden' as UserRole,
          hostelName: user.hostel_name,
        },
      },
      201
    );
  }

  if (path.startsWith('/api/staff/') && method === 'DELETE') {
    if (!isOwner) return json({ error: 'Owner access required.' }, 403);
    const targetId = path.slice('/api/staff/'.length);
    if (!targetId || targetId === user.id) {
      return json({ error: 'Cannot remove your own owner account.' }, 400);
    }
    await env.DB.prepare(
      `DELETE FROM users WHERE id = ? AND hostel_id = ? AND role = 'Warden'`
    )
      .bind(targetId, user.hostel_id)
      .run();
    return json({ ok: true });
  }

  if (path === '/api/export' && method === 'GET') {
    if (!isOwner) return json({ error: 'Owner access required.' }, 403);
    const [roomsRes, studentsRes, ledgerRes] = await Promise.all([
      env.DB.prepare(`SELECT id, name FROM rooms WHERE hostel_id = ?`)
        .bind(user.hostel_id)
        .all<{ id: string; name: string }>(),
      env.DB.prepare(
        `SELECT name, phone, guardian_phone, id_proof, room_id, bed_number, check_in_date, monthly_rent, deposit_amount, fee_status
         FROM students WHERE hostel_id = ? ORDER BY name ASC`
      )
        .bind(user.hostel_id)
        .all<StudentRow>(),
      env.DB.prepare(
        `SELECT date, student_name, room_name, action, amount, status
         FROM ledger WHERE hostel_id = ? ORDER BY date DESC, created_at DESC`
      )
        .bind(user.hostel_id)
        .all<LedgerRow>(),
    ]);

    const roomMap = new Map(roomsRes.results.map((r) => [r.id, r.name]));
    const lines: string[] = [
      'ACTIVE STUDENTS',
      'Name,Phone,Guardian Phone,ID Proof,Room,Bed,Check-in Date,Monthly Rent,Deposit,Fee Status',
      ...studentsRes.results.map((s) =>
        [
          csvEscape(s.name),
          csvEscape(s.phone),
          csvEscape(s.guardian_phone),
          csvEscape(s.id_proof),
          csvEscape(roomMap.get(s.room_id) ?? ''),
          csvEscape(s.bed_number),
          csvEscape(s.check_in_date),
          csvEscape(s.monthly_rent),
          csvEscape(s.deposit_amount),
          csvEscape(s.fee_status),
        ].join(',')
      ),
      '',
      'PAYMENT & ACTIVITY LEDGER',
      'Date,Student,Room,Action,Amount,Status',
      ...ledgerRes.results.map((l) =>
        [
          csvEscape(l.date),
          csvEscape(l.student_name),
          csvEscape(l.room_name),
          csvEscape(l.action),
          csvEscape(l.amount),
          csvEscape(l.status),
        ].join(',')
      ),
    ];

    const filename = `hosteldesk-backup-${todayIST()}.csv`;
    return new Response(lines.join('\r\n'), {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  }

  return json({ error: 'API route not found.' }, 404);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApi(request, env);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Internal server error.';
        return json({ error: message }, 500);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
