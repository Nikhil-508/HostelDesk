import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export interface Room {
  id: string;
  name: string;
  type: 'Dorm' | 'Private';
  totalBeds: number;
  monthlyRent: number;
}

export interface Student {
  id: string;
  name: string;
  phone: string;
  roomId: string;
  bedNumber: string;
  checkInDate: string;
  monthlyRent: number;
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

interface HostelContextValue {
  rooms: Room[];
  students: Student[];
  ledger: LedgerEntry[];
  addStudent: (data: Omit<Student, 'id' | 'checkInDate'>) => void;
  checkoutStudent: (studentId: string) => void;
  recordPayment: (studentId: string, amount: number) => void;
  addRoom: (data: Omit<Room, 'id'>) => void;
  resetDemoData: () => void;
}

const STORAGE_KEY = 'stayledger_hostel_data_v1';

const INITIAL_ROOMS: Room[] = [
  { id: 'r1', name: 'Dorm A - 101', type: 'Dorm', totalBeds: 6, monthlyRent: 250 },
  { id: 'r2', name: 'Dorm B - 102', type: 'Dorm', totalBeds: 8, monthlyRent: 220 },
  { id: 'r3', name: 'Private - 201', type: 'Private', totalBeds: 2, monthlyRent: 450 },
  { id: 'r4', name: 'Dorm C - 202', type: 'Dorm', totalBeds: 6, monthlyRent: 240 },
];

const INITIAL_STUDENTS: Student[] = [
  {
    id: 's1',
    name: 'Aarav Patel',
    phone: '+91 98765 43210',
    roomId: 'r2',
    bedNumber: 'Bed 4',
    checkInDate: '2026-12-01',
    monthlyRent: 220,
    feeStatus: 'Paid',
  },
  {
    id: 's2',
    name: 'Maya Lin',
    phone: '+91 98111 22334',
    roomId: 'r3',
    bedNumber: 'Bed 1',
    checkInDate: '2026-11-15',
    monthlyRent: 450,
    feeStatus: 'Paid',
  },
  {
    id: 's3',
    name: 'Lucas Meyer',
    phone: '+91 97654 11223',
    roomId: 'r1',
    bedNumber: 'Bed 2',
    checkInDate: '2026-11-20',
    monthlyRent: 250,
    feeStatus: 'Pending',
  },
  {
    id: 's4',
    name: 'Sofia Rossi',
    phone: '+91 99887 66554',
    roomId: 'r4',
    bedNumber: 'Bed 1',
    checkInDate: '2026-12-05',
    monthlyRent: 240,
    feeStatus: 'Paid',
  },
];

const INITIAL_LEDGER: LedgerEntry[] = [
  {
    id: 'l1',
    studentName: 'Aarav Patel',
    roomName: 'Dorm B - 102',
    action: 'Check-in',
    amount: 220,
    date: '2026-12-14',
    status: 'Paid',
  },
  {
    id: 'l2',
    studentName: 'Maya Lin',
    roomName: 'Private - 201',
    action: 'Rent Payment',
    amount: 450,
    date: '2026-12-14',
    status: 'Paid',
  },
  {
    id: 'l3',
    studentName: 'Lucas Meyer',
    roomName: 'Dorm A - 101',
    action: 'Rent Payment',
    amount: 250,
    date: '2026-12-13',
    status: 'Pending',
  },
];

const HostelContext = createContext<HostelContextValue | null>(null);

export function HostelProvider({ children }: { children: ReactNode }) {
  const [rooms, setRooms] = useState<Room[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved).rooms ?? INITIAL_ROOMS;
      } catch {
        return INITIAL_ROOMS;
      }
    }
    return INITIAL_ROOMS;
  });

  const [students, setStudents] = useState<Student[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved).students ?? INITIAL_STUDENTS;
      } catch {
        return INITIAL_STUDENTS;
      }
    }
    return INITIAL_STUDENTS;
  });

  const [ledger, setLedger] = useState<LedgerEntry[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved).ledger ?? INITIAL_LEDGER;
      } catch {
        return INITIAL_LEDGER;
      }
    }
    return INITIAL_LEDGER;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ rooms, students, ledger }));
  }, [rooms, students, ledger]);

  const addStudent = (data: Omit<Student, 'id' | 'checkInDate'>) => {
    const today = new Date().toISOString().slice(0, 10);
    const newStudent: Student = {
      ...data,
      id: `s-${Date.now()}`,
      checkInDate: today,
    };
    const roomName = rooms.find((r) => r.id === data.roomId)?.name ?? 'Unknown Room';

    setStudents((prev) => [newStudent, ...prev]);
    setLedger((prev) => [
      {
        id: `l-${Date.now()}`,
        studentName: data.name,
        roomName,
        action: 'Check-in',
        amount: data.monthlyRent,
        date: today,
        status: data.feeStatus,
      },
      ...prev,
    ]);
  };

  const checkoutStudent = (studentId: string) => {
    const student = students.find((s) => s.id === studentId);
    if (!student) return;
    const roomName = rooms.find((r) => r.id === student.roomId)?.name ?? 'Unknown Room';
    const today = new Date().toISOString().slice(0, 10);

    setStudents((prev) => prev.filter((s) => s.id !== studentId));
    setLedger((prev) => [
      {
        id: `l-${Date.now()}`,
        studentName: student.name,
        roomName,
        action: 'Check-out',
        amount: 0,
        date: today,
        status: 'Settled',
      },
      ...prev,
    ]);
  };

  const recordPayment = (studentId: string, amount: number) => {
    const student = students.find((s) => s.id === studentId);
    if (!student) return;
    const roomName = rooms.find((r) => r.id === student.roomId)?.name ?? 'Unknown Room';
    const today = new Date().toISOString().slice(0, 10);

    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, feeStatus: 'Paid' } : s))
    );
    setLedger((prev) => [
      {
        id: `l-${Date.now()}`,
        studentName: student.name,
        roomName,
        action: 'Rent Payment',
        amount,
        date: today,
        status: 'Paid',
      },
      ...prev,
    ]);
  };

  const addRoom = (data: Omit<Room, 'id'>) => {
    setRooms((prev) => [...prev, { ...data, id: `r-${Date.now()}` }]);
  };

  const resetDemoData = () => {
    setRooms(INITIAL_ROOMS);
    setStudents(INITIAL_STUDENTS);
    setLedger(INITIAL_LEDGER);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <HostelContext.Provider
      value={{ rooms, students, ledger, addStudent, checkoutStudent, recordPayment, addRoom, resetDemoData }}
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
