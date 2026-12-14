import { useState } from 'react';
import {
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
  const [roomId, setRoomId] = useState(rooms[0]?.id ?? '');
  const [bedNumber, setBedNumber] = useState('Bed 1');
  const [feeStatus, setFeeStatus] = useState<'Paid' | 'Pending'>('Paid');

  const selectedRoom = rooms.find((r) => r.id === roomId) ?? rooms[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !selectedRoom) return;
    addStudent({
      name: name.trim(),
      phone: phone.trim() || 'N/A',
      roomId: selectedRoom.id,
      bedNumber: bedNumber.trim() || 'Bed 1',
      monthlyRent: selectedRoom.monthlyRent,
      feeStatus,
    });
    setName('');
    setPhone('');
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
              select
              label="Assign Room"
              value={selectedRoom?.id ?? ''}
              onChange={(e) => setRoomId(e.target.value)}
              fullWidth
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
            <TextField
              label="Bed Number"
              value={bedNumber}
              onChange={(e) => setBedNumber(e.target.value)}
              fullWidth
            />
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
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained">
            Add Student
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
