import { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  InputAdornment,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import { useHostel } from '../context/HostelContext';
import { AddStudentDialog } from '../components/AddStudentDialog';

export function Students() {
  const { students, rooms, recordPayment, checkoutStudent } = useHostel();
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  const filtered = students.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.phone.toLowerCase().includes(search.toLowerCase())
  );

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
                  return (
                    <TableRow key={student.id} hover>
                      <TableCell>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {student.name}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {student.phone}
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
                        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                          {student.feeStatus === 'Pending' && (
                            <Button
                              size="small"
                              variant="outlined"
                              color="success"
                              onClick={() => recordPayment(student.id, student.monthlyRent)}
                            >
                              Mark Paid
                            </Button>
                          )}
                          <Button
                            size="small"
                            color="error"
                            onClick={() => checkoutStudent(student.id)}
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
    </Stack>
  );
}
