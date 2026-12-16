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

interface RecordPaymentDialogProps {
  open: boolean;
  onClose: () => void;
}

export function RecordPaymentDialog({ open, onClose }: RecordPaymentDialogProps) {
  const { students, recordPayment } = useHostel();
  const [studentId, setStudentId] = useState('');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedStudent = students.find((s) => s.id === studentId) ?? students[0];
  const displayAmount = amount || (selectedStudent ? String(selectedStudent.monthlyRent) : '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setError('');
    setSubmitting(true);

    const res = await recordPayment(
      selectedStudent.id,
      Number(displayAmount) || selectedStudent.monthlyRent
    );
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? 'Could not save payment.');
      return;
    }
    setAmount('');
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit}>
        <DialogTitle>Record Rent Payment</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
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
              value={displayAmount}
              onChange={(e) => setAmount(e.target.value)}
              required
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={!selectedStudent || submitting}
          >
            {submitting ? 'Saving...' : 'Save Payment'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
