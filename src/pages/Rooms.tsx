import { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  LinearProgress,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { useHostel } from '../context/HostelContext';

export function Rooms() {
  const { rooms, students, addRoom } = useHostel();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<'Dorm' | 'Private'>('Dorm');
  const [totalBeds, setTotalBeds] = useState('6');
  const [monthlyRent, setMonthlyRent] = useState('250');

  const handleAddRoom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addRoom({
      name: name.trim(),
      type,
      totalBeds: Math.max(1, Number(totalBeds) || 1),
      monthlyRent: Math.max(1, Number(monthlyRent) || 200),
    });
    setName('');
    setOpen(false);
  };

  return (
    <Stack spacing={3}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ justifyContent: 'space-between', alignItems: { xs: 'stretch', sm: 'center' } }}
      >
        <Box>
          <Typography variant="h5">Rooms & Beds</Typography>
          <Typography variant="body2" color="text.secondary">
            Track bed capacity, monthly rent, and assigned students per room
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={() => setOpen(true)}>
          Add Room
        </Button>
      </Stack>

      <Grid container spacing={2}>
        {rooms.map((room) => {
          const roomStudents = students.filter((s) => s.roomId === room.id);
          const pct = Math.min(100, Math.round((roomStudents.length / room.totalBeds) * 100));
          const isFull = roomStudents.length >= room.totalBeds;

          return (
            <Grid key={room.id} size={{ xs: 12, sm: 6, lg: 4 }}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                    <Typography variant="h6">{room.name}</Typography>
                    <Chip
                      label={isFull ? 'Full' : 'Available'}
                      size="small"
                      color={isFull ? 'default' : 'success'}
                    />
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                    {room.type} • ₹{room.monthlyRent}/mo per bed
                  </Typography>
                  <LinearProgress
                    variant="determinate"
                    value={pct}
                    color={isFull ? 'primary' : 'secondary'}
                    sx={{ height: 6, borderRadius: 3, mb: 1 }}
                  />
                  <Typography variant="caption" color="text.secondary">
                    {roomStudents.length} of {room.totalBeds} beds occupied
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          );
        })}
      </Grid>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="xs">
        <form onSubmit={handleAddRoom}>
          <DialogTitle>Add New Room</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                label="Room Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Dorm D - 301"
                required
                fullWidth
                autoFocus
              />
              <TextField
                select
                label="Room Type"
                value={type}
                onChange={(e) => setType(e.target.value as 'Dorm' | 'Private')}
                fullWidth
              >
                <MenuItem value="Dorm">Dorm</MenuItem>
                <MenuItem value="Private">Private</MenuItem>
              </TextField>
              <TextField
                label="Total Beds"
                type="number"
                value={totalBeds}
                onChange={(e) => setTotalBeds(e.target.value)}
                required
                fullWidth
              />
              <TextField
                label="Monthly Rent (₹)"
                type="number"
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(e.target.value)}
                required
                fullWidth
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">
              Save Room
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Stack>
  );
}
