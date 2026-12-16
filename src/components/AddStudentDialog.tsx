import { useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Stack,
  TextField,
} from '@mui/material';
import { useHostel } from '../context/HostelContext';

interface AddStudentDialogProps {
  open: boolean;
  onClose: () => void;
}

export function AddStudentDialog({ open, onClose }: AddStudentDialogProps) {
  const { rooms, students, addStudent } = useHostel();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [idProof, setIdProof] = useState('');
  const [roomId, setRoomId] = useState('');
  const [bedNumber, setBedNumber] = useState('Bed 1');
  const [depositAmount, setDepositAmount] = useState('');
  const [feeStatus, setFeeStatus] = useState<'Paid' | 'Pending'>('Paid');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedRoom =
    rooms.find((r) => r.id === roomId) ??
    rooms.find((r) => students.filter((s) => s.roomId === r.id).length < r.totalBeds) ??
    rooms[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !selectedRoom) return;
    setError('');
    setSubmitting(true);

    const res = await addStudent({
      name: name.trim(),
      phone: phone.trim() || 'N/A',
      guardianPhone: guardianPhone.trim() || undefined,
      idProof: idProof.trim() || undefined,
      roomId: selectedRoom.id,
      bedNumber: bedNumber.trim() || 'Bed 1',
      monthlyRent: selectedRoom.monthlyRent,
      depositAmount: depositAmount ? Math.max(0, Number(depositAmount) || 0) : undefined,
      feeStatus,
    });

    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? 'Failed to add student.');
      return;
    }

    setName('');
    setPhone('');
    setGuardianPhone('');
    setIdProof('');
    setDepositAmount('');
    setBedNumber('Bed 1');
    setFeeStatus('Paid');
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit}>
        <DialogTitle>Add Student / Check-in</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            {rooms.length === 0 && (
              <Alert severity="info">
                Please add at least one room in the Rooms tab before checking in a student.
              </Alert>
            )}
            <TextField
              label="Student Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              fullWidth
              autoFocus
            />
            <TextField
              label="Phone Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              fullWidth
            />
            <TextField
              label="Guardian / Parent Phone (Optional)"
              value={guardianPhone}
              onChange={(e) => setGuardianPhone(e.target.value)}
              placeholder="+91 98765 00000"
              fullWidth
            />
            <TextField
              label="ID Proof / Aadhaar Last 4 (Optional)"
              value={idProof}
              onChange={(e) => setIdProof(e.target.value)}
              placeholder="e.g. Aadhaar XXXX-1234"
              fullWidth
            />
            <TextField
              select
              label="Assign Room"
              value={selectedRoom?.id ?? ''}
              onChange={(e) => setRoomId(e.target.value)}
              fullWidth
              disabled={rooms.length === 0}
            >
              {rooms.map((room) => {
                const occupied = students.filter((s) => s.roomId === room.id).length;
                const full = occupied >= room.totalBeds;
                return (
                  <MenuItem key={room.id} value={room.id} disabled={full}>
                    {room.name} ({occupied}/{room.totalBeds} beds) — ₹{room.monthlyRent}/mo
                  </MenuItem>
                );
              })}
            </TextField>
            <Stack direction="row" spacing={1.5}>
              <TextField
                label="Bed Number"
                value={bedNumber}
                onChange={(e) => setBedNumber(e.target.value)}
                fullWidth
              />
              <TextField
                label="Deposit (₹)"
                type="number"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                placeholder="0"
                fullWidth
              />
            </Stack>
            <TextField
              select
              label="Initial Fee Status"
              value={feeStatus}
              onChange={(e) => setFeeStatus(e.target.value as 'Paid' | 'Pending')}
              fullWidth
            >
              <MenuItem value="Paid">Paid</MenuItem>
              <MenuItem value="Pending">Pending</MenuItem>
            </TextField>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting || !selectedRoom}
          >
            {submitting ? 'Saving...' : 'Add Student'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
