import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  LinearProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import PaymentsIcon from '@mui/icons-material/Payments';
import BedIcon from '@mui/icons-material/Bed';
import GroupIcon from '@mui/icons-material/Group';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { useHostel } from '../context/HostelContext';
import { useAuth } from '../context/AuthContext';
import { AddStudentDialog } from '../components/AddStudentDialog';
import { RecordPaymentDialog } from '../components/RecordPaymentDialog';

export function Overview() {
  const { rooms, students, ledger, loading, error } = useHostel();
  const { user } = useAuth();
  const isOwner = user?.role === 'Owner';
  const [addOpen, setAddOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);

  const totalBeds = rooms.reduce((sum, r) => sum + r.totalBeds, 0);
  const occupiedBeds = students.length;
  const occupancyPct = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  const [currentMonth] = useState(() =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })
      .format(new Date())
      .slice(0, 7)
  );

  const monthlyRevenue = ledger
    .filter((l) => l.status === 'Paid' && l.date.startsWith(currentMonth))
    .reduce((sum, l) => sum + l.amount, 0);

  const pendingStudents = students.filter((s) => s.feeStatus === 'Pending');
  const pendingDues = pendingStudents.reduce((sum, s) => sum + s.monthlyRent, 0);

  return (
    <Stack spacing={2}>
      {error && <Alert severity="error">{error}</Alert>}
      {loading && <LinearProgress sx={{ borderRadius: 999 }} />}
      <Grid container spacing={2.5}>
      {/* Left Pastel Hero Column */}
      <Grid size={{ xs: 12, lg: 4 }}>
        <Card
          sx={{
            height: '100%',
            background:
              'linear-gradient(155deg, #E0F2FE 0%, #ECFDF5 45%, #FEF3C7 85%, #FCE7F3 100%)',
            border: '1px solid rgba(255,255,255,0.8)',
          }}
        >
          <CardContent sx={{ p: 3, display: 'flex', flexDirection: 'column', height: '100%' }}>
            <Typography variant="h5" sx={{ mb: 0.75 }}>
              Hello, Hostel Admin!
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              You have {pendingStudents.length} pending fee{pendingStudents.length === 1 ? '' : 's'} and{' '}
              {Math.max(0, totalBeds - occupiedBeds)} available beds today.
            </Typography>

            <Box sx={{ mb: 3 }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                {isOwner ? 'This Month Collected' : 'Available Beds'}
              </Typography>
              <Stack
                direction="row"
                sx={{ justifyContent: 'space-between', alignItems: 'center', mt: 0.5, mb: 1.5 }}
              >
                <Typography variant="h4">
                  {isOwner
                    ? `₹${monthlyRevenue.toLocaleString('en-IN')}`
                    : `${Math.max(0, totalBeds - occupiedBeds)} Beds`}
                </Typography>
                <Button
                  variant="contained"
                  size="small"
                  startIcon={<AddIcon />}
                  onClick={() => setAddOpen(true)}
                >
                  Add Student
                </Button>
              </Stack>

              <LinearProgress
                variant="determinate"
                value={occupancyPct}
                sx={{
                  height: 8,
                  borderRadius: 999,
                  bgcolor: 'rgba(255,255,255,0.7)',
                  '& .MuiLinearProgress-bar': {
                    borderRadius: 999,
                    background: 'linear-gradient(90deg, #34D399 0%, #60A5FA 50%, #F472B6 100%)',
                  },
                }}
              />
              <Stack direction="row" sx={{ justifyContent: 'space-between', mt: 0.75 }}>
                <Typography variant="caption" color="text.secondary">
                  Bed Occupancy
                </Typography>
                <Typography variant="caption" sx={{ fontWeight: 700 }}>
                  {occupiedBeds} / {totalBeds} beds ({occupancyPct}%)
                </Typography>
              </Stack>
            </Box>

            {/* Mini Pastel Sub-cards */}
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 6 }}>
                <Card sx={{ bgcolor: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(8px)' }}>
                  <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
                      <Box
                        sx={{
                          p: 0.75,
                          borderRadius: 2,
                          bgcolor: '#EDE9FE',
                          color: '#6D28D9',
                          display: 'flex',
                        }}
                      >
                        <GroupIcon fontSize="small" />
                      </Box>
                      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                        Students
                      </Typography>
                    </Stack>
                    <Typography variant="h5">{students.length}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      Active residents
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>

              <Grid size={{ xs: 6 }}>
                <Card sx={{ bgcolor: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(8px)' }}>
                  <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mb: 1 }}>
                      <Box
                        sx={{
                          p: 0.75,
                          borderRadius: 2,
                          bgcolor: '#FFEDD5',
                          color: '#C2410C',
                          display: 'flex',
                        }}
                      >
                        <WarningAmberIcon fontSize="small" />
                      </Box>
                      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                        {isOwner ? 'Pending' : 'Pending Fees'}
                      </Typography>
                    </Stack>
                    <Typography variant="h5">
                      {isOwner
                        ? `₹${pendingDues.toLocaleString('en-IN')}`
                        : pendingStudents.length}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {pendingStudents.length} due(s)
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Grid>

      {/* Right Column */}
      <Grid size={{ xs: 12, lg: 8 }}>
        <Stack spacing={2.5}>
          {/* Top Summary Cards */}
          <Grid container spacing={2.5}>
            {isOwner && (
              <Grid size={{ xs: 12, sm: 6 }}>
                <Card sx={{ height: '100%' }}>
                  <CardContent sx={{ p: 2.5 }}>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                      <Box>
                        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                          Quick Payment
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Log monthly student rent
                        </Typography>
                      </Box>
                      <Box sx={{ p: 1, borderRadius: 3, bgcolor: '#D1FAE5', color: '#047857', display: 'flex' }}>
                        <PaymentsIcon fontSize="small" />
                      </Box>
                    </Stack>
                    <Button
                      variant="outlined"
                      fullWidth
                      onClick={() => setPayOpen(true)}
                      sx={{ borderColor: '#E5E7EB', color: '#111827' }}
                    >
                      Record Payment
                    </Button>
                  </CardContent>
                </Card>
              </Grid>
            )}

            <Grid size={{ xs: 12, sm: isOwner ? 6 : 12 }}>
              <Card sx={{ height: '100%' }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                        Room Capacity
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {rooms.length} active rooms configured
                      </Typography>
                    </Box>
                    <Box sx={{ p: 1, borderRadius: 3, bgcolor: '#E0F2FE', color: '#0369A1', display: 'flex' }}>
                      <BedIcon fontSize="small" />
                    </Box>
                  </Stack>
                  <Stack direction="row" spacing={1}>
                    <Chip
                      label={`${Math.max(0, totalBeds - occupiedBeds)} Beds Free`}
                      size="small"
                      sx={{ bgcolor: '#ECFDF5', color: '#047857' }}
                    />
                    <Chip
                      label={`${occupiedBeds} Occupied`}
                      size="small"
                      sx={{ bgcolor: '#F3F4F6', color: '#374151' }}
                    />
                  </Stack>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Room & Bed Status */}
          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Room & Bed Status
              </Typography>
              <Grid container spacing={2}>
                {rooms.map((room) => {
                  const occupied = students.filter((s) => s.roomId === room.id).length;
                  const pct = Math.min(100, Math.round((occupied / room.totalBeds) * 100));
                  const isFull = occupied >= room.totalBeds;
                  return (
                    <Grid key={room.id} size={{ xs: 12, sm: 6 }}>
                      <Box
                        sx={{
                          p: 2,
                          borderRadius: 3,
                          bgcolor: '#F9FAFB',
                          border: '1px solid #F3F4F6',
                        }}
                      >
                        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                          <Typography variant="body2" sx={{ fontWeight: 700 }}>
                            {room.name}
                          </Typography>
                          <Chip
                            label={isFull ? 'Full' : 'Available'}
                            size="small"
                            sx={{
                              bgcolor: isFull ? '#FEE2E2' : '#D1FAE5',
                              color: isFull ? '#B91C1C' : '#047857',
                              fontSize: 11,
                              height: 22,
                            }}
                          />
                        </Stack>
                        <LinearProgress
                          variant="determinate"
                          value={pct}
                          sx={{
                            height: 6,
                            borderRadius: 999,
                            bgcolor: '#E5E7EB',
                            mb: 0.75,
                            '& .MuiLinearProgress-bar': {
                              borderRadius: 999,
                              bgcolor: isFull ? '#F87171' : '#34D399',
                            },
                          }}
                        />
                        <Typography variant="caption" color="text.secondary">
                          {occupied}/{room.totalBeds} beds • ₹{room.monthlyRent}/mo
                        </Typography>
                      </Box>
                    </Grid>
                  );
                })}
              </Grid>
            </CardContent>
          </Card>

          {/* Recent Activity */}
          <Card>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Recent Student & Ledger Activity
              </Typography>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Student</TableCell>
                      <TableCell>Room</TableCell>
                      <TableCell>Action</TableCell>
                      <TableCell align="right">Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {ledger.slice(0, 5).map((row) => (
                      <TableRow key={row.id} hover>
                        <TableCell>
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {row.studentName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {row.date}
                          </Typography>
                        </TableCell>
                        <TableCell>{row.roomName}</TableCell>
                        <TableCell>
                          {row.action}
                          {isOwner && row.amount > 0 ? ` (₹${row.amount})` : ''}
                        </TableCell>
                        <TableCell align="right">
                          <Chip
                            label={row.status}
                            size="small"
                            sx={{
                              bgcolor:
                                row.status === 'Paid'
                                  ? '#D1FAE5'
                                  : row.status === 'Pending'
                                  ? '#FEF3C7'
                                  : '#F3F4F6',
                              color:
                                row.status === 'Paid'
                                  ? '#047857'
                                  : row.status === 'Pending'
                                  ? '#B45309'
                                  : '#374151',
                            }}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Stack>
      </Grid>

      <AddStudentDialog open={addOpen} onClose={() => setAddOpen(false)} />
      <RecordPaymentDialog open={payOpen} onClose={() => setPayOpen(false)} />
    </Grid>
    </Stack>
  );
}
