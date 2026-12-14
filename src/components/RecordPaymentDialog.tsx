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

interface RecordPaymentDialogProps {
  open: boolean;
  onClose: () => void;
}

export function RecordPaymentDialog({ open, onClose }: RecordPaymentDialogProps) {
  const { students, recordPayment } = useHostel();
  const [studentId, setStudentId] = useState(students[0]?.id ?? '');
  const [amount, setAmount] = useState('250');

  const selectedStudent = students.find((s) => s.id === studentId) ?? students[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    recordPayment(selectedStudent.id, Number(amount) || selectedStudent.monthlyRent);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit}>
        <DialogTitle>Record Rent Payment</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              select
              label="Select Student"
              value={selectedStudent?.id ?? ''}
              onChange={(e) => {
                setStudentId(e.target.value);
                const found = students.find((s) => s.id === e.target.value);
                if (found) setAmount(String(found.monthlyRent));
              }}
              fullWidth
            >
              {students.map((s) => (
                <MenuItem key={s.id} value={s.id}>
                  {s.name} ({s.feeStatus})
                </MenuItem>
              ))}
            </TextField>
            <TextField
              label="Amount (₹)"
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={!selectedStudent}>
            Save Payment
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
