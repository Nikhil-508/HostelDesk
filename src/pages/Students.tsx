import { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  IconButton,
  InputAdornment,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import { useAuth } from '../context/AuthContext';
import { useHostel, type Student } from '../context/HostelContext';
import { AddStudentDialog } from '../components/AddStudentDialog';
import { ConfirmDialog } from '../components/ConfirmDialog';

function buildWhatsAppUrl(student: Student, hostelName: string): string | null {
  const digits = student.phone.replace(/\D/g, '');
  if (digits.length < 10) return null;
  const fullNumber = digits.length === 10 ? `91${digits}` : digits;
  const message =
    student.feeStatus === 'Pending'
      ? `Hi ${student.name}, friendly reminder from ${hostelName}: your monthly hostel rent of ₹${student.monthlyRent} is due. Please pay at your earliest convenience. Thank you!`
      : `Hi ${student.name}, thank you for paying ₹${student.monthlyRent} hostel rent at ${hostelName}. Your fee status is marked Paid.`;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}

export function Students() {
  const { user } = useAuth();
  const { students, rooms, recordPayment, checkoutStudent } = useHostel();
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'checkout' | 'pay';
    student: Student;
  } | null>(null);

  const filtered = students.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.phone.toLowerCase().includes(search.toLowerCase())
  );

  const hostelName = user?.hostelName ?? 'Hostel';

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' } }}
      >
        <Box>
          <Typography variant="h5">Students</Typography>
          <Typography variant="body2" color="text.secondary">
            Manage hostel residents, bed assignments, and monthly fee status
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setAddOpen(true)}>
          Add Student
        </Button>
      </Stack>

      <TextField
        placeholder="Search students by name or phone..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        size="small"
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          },
        }}
        sx={{ maxWidth: 360, bgcolor: 'background.paper' }}
      />

      <Card>
        <CardContent sx={{ p: { xs: 1, sm: 2 } }}>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Student</TableCell>
                  <TableCell>Room & Bed</TableCell>
                  <TableCell>Rent</TableCell>
                  <TableCell>Fee Status</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((student) => {
                  const roomName = rooms.find((r) => r.id === student.roomId)?.name ?? '—';
                  const waUrl = buildWhatsAppUrl(student, hostelName);
                  return (
                    <TableRow key={student.id} hover>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {student.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                          {student.phone}
                          {student.idProof ? ` • ${student.idProof}` : ''}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {roomName} • {student.bedNumber}
                      </TableCell>
                      <TableCell>₹{student.monthlyRent}/mo</TableCell>
                      <TableCell>
                        <Chip
                          label={student.feeStatus}
                          size="small"
                          color={student.feeStatus === 'Paid' ? 'success' : 'warning'}
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.75} sx={{ justifyContent: 'flex-end', alignItems: 'center' }}>
                          {waUrl && (
                            <Tooltip
                              title={
                                student.feeStatus === 'Pending'
                                  ? 'Send WhatsApp Fee Reminder'
                                  : 'Send WhatsApp Receipt'
                              }
                            >
                              <IconButton
                                size="small"
                                component="a"
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                sx={{ color: '#059669' }}
                                aria-label="Message on WhatsApp"
                              >
                                <WhatsAppIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          {student.feeStatus === 'Pending' && (
                            <Button
                              size="small"
                              variant="outlined"
                              color="success"
                              onClick={() => setConfirmAction({ type: 'pay', student })}
                            >
                              Mark Paid
                            </Button>
                          )}
                          <Button
                            size="small"
                            color="error"
                            onClick={() => setConfirmAction({ type: 'checkout', student })}
                          >
                            Check Out
                          </Button>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {filtered.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                      <Typography variant="body2" color="text.secondary">
                        No students found.
                      </Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      <AddStudentDialog open={addOpen} onClose={() => setAddOpen(false)} />
      <ConfirmDialog
        open={Boolean(confirmAction)}
        tone={confirmAction?.type === 'pay' ? 'success' : 'danger'}
        title={
          confirmAction?.type === 'pay' ? 'Confirm Rent Payment' : 'Check Out Student?'
        }
        description={
          confirmAction?.type === 'pay'
            ? `Mark ₹${confirmAction.student.monthlyRent} rent as paid for ${confirmAction.student.name}?`
            : `Are you sure you want to check out ${confirmAction?.student.name}? This will free up their bed and log a check-out in the ledger.`
        }
        confirmLabel={confirmAction?.type === 'pay' ? 'Mark Paid' : 'Check Out'}
        onConfirm={() => {
          if (!confirmAction) return;
          if (confirmAction.type === 'pay') {
            void recordPayment(confirmAction.student.id, confirmAction.student.monthlyRent);
          } else {
            void checkoutStudent(confirmAction.student.id);
          }
        }}
        onClose={() => setConfirmAction(null)}
      />
    </Stack>
  );
}
