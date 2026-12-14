import { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import PaymentsIcon from '@mui/icons-material/Payments';
import { useHostel } from '../context/HostelContext';
import { RecordPaymentDialog } from '../components/RecordPaymentDialog';

export function Ledger() {
  const { ledger } = useHostel();
  const [filter, setFilter] = useState<'All' | 'Paid' | 'Pending'>('All');
  const [payOpen, setPayOpen] = useState(false);

  const filtered = ledger.filter((entry) =>
    filter === 'All' ? true : entry.status === filter
  );

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' } }}
      >
        <Box>
          <Typography variant="h5">Payment & Activity Ledger</Typography>
          <Typography variant="body2" color="text.secondary">
            Complete history of check-ins, rent payments, and check-outs
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<PaymentsIcon />} onClick={() => setPayOpen(true)}>
          Record Payment
        </Button>
      </Stack>

      <ToggleButtonGroup
        value={filter}
        exclusive
        size="small"
        onChange={(_, val) => val && setFilter(val)}
      >
        <ToggleButton value="All">All</ToggleButton>
        <ToggleButton value="Paid">Paid</ToggleButton>
        <ToggleButton value="Pending">Pending</ToggleButton>
      </ToggleButtonGroup>

      <Card>
        <CardContent sx={{ p: { xs: 1, sm: 2 } }}>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Student</TableCell>
                  <TableCell>Room</TableCell>
                  <TableCell>Action</TableCell>
                  <TableCell align="right">Amount</TableCell>
                  <TableCell align="right">Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filtered.map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell>{row.date}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{row.studentName}</TableCell>
                    <TableCell>{row.roomName}</TableCell>
                    <TableCell>{row.action}</TableCell>
                    <TableCell align="right">
                      {row.amount > 0 ? `₹${row.amount}` : '—'}
                    </TableCell>
                    <TableCell align="right">
                      <Chip
                        label={row.status}
                        size="small"
                        color={
                          row.status === 'Paid'
                            ? 'success'
                            : row.status === 'Pending'
                            ? 'warning'
                            : 'default'
                        }
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      <RecordPaymentDialog open={payOpen} onClose={() => setPayOpen(false)} />
    </Stack>
  );
}
