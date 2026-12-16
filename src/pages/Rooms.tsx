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
  IconButton,
  LinearProgress,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import { useHostel, type Room } from '../context/HostelContext';

export function Rooms() {
  const { rooms, students, addRoom, updateRoom } = useHostel();
  const [open, setOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [name, setName] = useState('');
  const [floor, setFloor] = useState('1st Floor');
  const [type, setType] = useState<'Dorm' | 'Private'>('Dorm');
  const [totalBeds, setTotalBeds] = useState('6');
  const [monthlyRent, setMonthlyRent] = useState('950');

  const openAdd = () => {
    setEditingRoom(null);
    setName('');
    setFloor('1st Floor');
    setType('Dorm');
    setTotalBeds('6');
    setMonthlyRent('950');
    setOpen(true);
  };

  const openEdit = (room: Room) => {
    setEditingRoom(room);
    setName(room.name);
    setFloor(room.floor || '1st Floor');
    setType(room.type);
    setTotalBeds(String(room.totalBeds));
    setMonthlyRent(String(room.monthlyRent));
    setOpen(true);
  };

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const payload = {
      name: name.trim(),
      floor: floor.trim() || '1st Floor',
      type,
      totalBeds: Math.max(1, Number(totalBeds) || 1),
      monthlyRent: Math.max(1, Number(monthlyRent) || 900),
    };
    const res = editingRoom
      ? await updateRoom(editingRoom.id, payload)
      : await addRoom(payload);
    if (res.ok) {
      setOpen(false);
    }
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
            Track bed capacity, floor numbers, monthly rent, and assigned students
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}>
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
                    <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                      <Chip
                        label={isFull ? 'Full' : 'Available'}
                        size="small"
                        color={isFull ? 'default' : 'success'}
                      />
                      <IconButton size="small" aria-label="Edit room" onClick={() => openEdit(room)}>
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                    {room.floor || '1st Floor'} • {room.type} • ₹{room.monthlyRent}/mo per bed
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
        <form onSubmit={handleSaveRoom}>
          <DialogTitle>{editingRoom ? 'Edit Room' : 'Add New Room'}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                label="Room Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. 6 Sharing Dorm (Lower Bed)"
                required
                fullWidth
                autoFocus
              />
              <TextField
                label="Floor Number"
                value={floor}
                onChange={(e) => setFloor(e.target.value)}
                placeholder="e.g. Ground Floor, 1st Floor, 2nd Floor"
                required
                fullWidth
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
              {editingRoom ? 'Update Room' : 'Save Room'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Stack>
  );
}
