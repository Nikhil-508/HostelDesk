import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { apiRequest } from '../lib/api';

export interface Room {
  id: string;
  name: string;
  floor: string;
  type: 'Dorm' | 'Private';
  totalBeds: number;
  monthlyRent: number;
}

export interface Student {
  id: string;
  name: string;
  phone: string;
  guardianPhone?: string;
  idProof?: string;
  roomId: string;
  bedNumber: string;
  checkInDate: string;
  monthlyRent: number;
  depositAmount?: number;
  feeStatus: 'Paid' | 'Pending';
}

export interface LedgerEntry {
  id: string;
  studentName: string;
  roomName: string;
  action: 'Check-in' | 'Rent Payment' | 'Check-out';
  amount: number;
  date: string;
  status: 'Paid' | 'Pending' | 'Settled';
}

interface ActionResult {
  ok: boolean;
  error?: string;
}

interface HostelContextValue {
  rooms: Room[];
  students: Student[];
  ledger: LedgerEntry[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  addStudent: (
    data: Omit<Student, 'id' | 'checkInDate'>
  ) => Promise<ActionResult>;
  checkoutStudent: (studentId: string) => Promise<ActionResult>;
  recordPayment: (studentId: string, amount: number) => Promise<ActionResult>;
  addRoom: (data: Omit<Room, 'id'>) => Promise<ActionResult>;
  updateRoom: (roomId: string, data: Omit<Room, 'id'>) => Promise<ActionResult>;
  startNewMonth: () => Promise<ActionResult>;
}

const HostelContext = createContext<HostelContextValue | null>(null);

export function HostelProvider({ children }: { children: ReactNode }) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const res = await apiRequest<{
      rooms: Room[];
      students: Student[];
      ledger: LedgerEntry[];
    }>('/api/bootstrap');
    if (res.ok && res.data) {
      setRooms(res.data.rooms);
      setStudents(res.data.students);
      setLedger(res.data.ledger);
      setError(null);
    } else {
      setError(res.error ?? 'Failed to load hostel data.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest<{
      rooms: Room[];
      students: Student[];
      ledger: LedgerEntry[];
    }>('/api/bootstrap').then((res) => {
      if (!active) return;
      if (res.ok && res.data) {
        setRooms(res.data.rooms);
        setStudents(res.data.students);
        setLedger(res.data.ledger);
        setError(null);
      } else {
        setError(res.error ?? 'Failed to load hostel data.');
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const addStudent = async (
    data: Omit<Student, 'id' | 'checkInDate'>
  ): Promise<ActionResult> => {
    const res = await apiRequest<{ student: Student; ledgerEntry: LedgerEntry }>(
      '/api/students',
      {
        method: 'POST',
        body: JSON.stringify(data),
      }
    );
    if (!res.ok || !res.data) {
      return { ok: false, error: res.error ?? 'Could not add student.' };
    }
    const { student, ledgerEntry } = res.data;
    setStudents((prev) => [student, ...prev]);
    setLedger((prev) => [ledgerEntry, ...prev]);
    return { ok: true };
  };

  const checkoutStudent = async (studentId: string): Promise<ActionResult> => {
    const res = await apiRequest<{ studentId: string; ledgerEntry: LedgerEntry }>(
      `/api/students/${encodeURIComponent(studentId)}/checkout`,
      { method: 'POST' }
    );
    if (!res.ok || !res.data) {
      return { ok: false, error: res.error ?? 'Could not check out student.' };
    }
    const { ledgerEntry } = res.data;
    setStudents((prev) => prev.filter((s) => s.id !== studentId));
    setLedger((prev) => [ledgerEntry, ...prev]);
    return { ok: true };
  };

  const recordPayment = async (
    studentId: string,
    amount: number
  ): Promise<ActionResult> => {
    const res = await apiRequest<{ studentId: string; ledgerEntry: LedgerEntry }>(
      `/api/students/${encodeURIComponent(studentId)}/pay`,
      {
        method: 'POST',
        body: JSON.stringify({ amount }),
      }
    );
    if (!res.ok || !res.data) {
      return { ok: false, error: res.error ?? 'Could not record payment.' };
    }
    const { ledgerEntry } = res.data;
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, feeStatus: 'Paid' } : s))
    );
    setLedger((prev) => [ledgerEntry, ...prev]);
    return { ok: true };
  };

  const addRoom = async (data: Omit<Room, 'id'>): Promise<ActionResult> => {
    const res = await apiRequest<{ room: Room }>('/api/rooms', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    if (!res.ok || !res.data) {
      return { ok: false, error: res.error ?? 'Could not add room.' };
    }
    const { room } = res.data;
    setRooms((prev) => [...prev, room]);
    return { ok: true };
  };

  const updateRoom = async (
    roomId: string,
    data: Omit<Room, 'id'>
  ): Promise<ActionResult> => {
    const res = await apiRequest<{ room: Room }>(
      `/api/rooms/${encodeURIComponent(roomId)}`,
      {
        method: 'PUT',
        body: JSON.stringify(data),
      }
    );
    if (!res.ok || !res.data) {
      return { ok: false, error: res.error ?? 'Could not update room.' };
    }
    const { room } = res.data;
    setRooms((prev) => prev.map((r) => (r.id === roomId ? room : r)));
    return { ok: true };
  };

  const startNewMonth = async (): Promise<ActionResult> => {
    const res = await apiRequest('/api/billing/new-month', { method: 'POST' });
    if (!res.ok) {
      return { ok: false, error: res.error ?? 'Could not start new billing month.' };
    }
    setStudents((prev) => prev.map((s) => ({ ...s, feeStatus: 'Pending' })));
    return { ok: true };
  };

  return (
    <HostelContext.Provider
      value={{
        rooms,
        students,
        ledger,
        loading,
        error,
        refresh,
        addStudent,
        checkoutStudent,
        recordPayment,
        addRoom,
        updateRoom,
        startNewMonth,
      }}
    >
      {children}
    </HostelContext.Provider>
  );
}

export function useHostel() {
  const ctx = useContext(HostelContext);
  if (!ctx) throw new Error('useHostel must be used inside HostelProvider');
  return ctx;
}
