import { useState, useEffect } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import EventRepeatIcon from '@mui/icons-material/EventRepeat';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import DeleteIcon from '@mui/icons-material/Delete';
import LockResetIcon from '@mui/icons-material/LockReset';
import { useAuth, type AuthUser } from '../context/AuthContext';
import { useHostel } from '../context/HostelContext';
import { apiRequest } from '../lib/api';
import { ConfirmDialog } from '../components/ConfirmDialog';

export function Settings() {
  const { user } = useAuth();
  const { startNewMonth, students } = useHostel();

  const [newMonthOpen, setNewMonthOpen] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Staff (Warden) management
  const [staff, setStaff] = useState<AuthUser[]>([]);
  const [wardenName, setWardenName] = useState('');
  const [wardenEmail, setWardenEmail] = useState('');
  const [wardenPassword, setWardenPassword] = useState('');
  const [staffBusy, setStaffBusy] = useState(false);

  // Change password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest<{ staff: AuthUser[] }>('/api/staff').then((res) => {
      if (active && res.ok && res.data) {
        setStaff(res.data.staff);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleNewMonth = async () => {
    const res = await startNewMonth();
    if (res.ok) {
      setNotice({
        type: 'success',
        text: `Marked all ${students.length} active students as Pending for the new billing month.`,
      });
    } else {
      setNotice({ type: 'error', text: res.error ?? 'Failed to reset monthly dues.' });
    }
  };

  const handleAddWarden = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setStaffBusy(true);
    const res = await apiRequest<{ member: AuthUser }>('/api/staff', {
      method: 'POST',
      body: JSON.stringify({
        name: wardenName,
        email: wardenEmail,
        password: wardenPassword,
      }),
    });
    setStaffBusy(false);

    if (!res.ok || !res.data) {
      setNotice({ type: 'error', text: res.error ?? 'Could not add warden.' });
      return;
    }

    setStaff((prev) => [...prev, res.data!.member]);
    setWardenName('');
    setWardenEmail('');
    setWardenPassword('');
    setNotice({ type: 'success', text: `Warden login created for ${res.data.member.email}.` });
  };

  const handleRemoveWarden = async (id: string) => {
    const res = await apiRequest(`/api/staff/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      setStaff((prev) => prev.filter((m) => m.id !== id));
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setPwBusy(true);
    const res = await apiRequest('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    setPwBusy(false);

    if (!res.ok) {
      setNotice({ type: 'error', text: res.error ?? 'Could not update password.' });
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setNotice({ type: 'success', text: 'Your password has been updated.' });
  };

  return (
    <Stack spacing={3} sx={{ maxWidth: 680 }}>
      <Box>
        <Typography variant="h5">Settings & Hostel Admin</Typography>
        <Typography variant="body2" color="text.secondary">
          {user?.hostelName} • Cloud Database (Cloudflare D1)
        </Typography>
      </Box>

      {notice && (
        <Alert severity={notice.type} onClose={() => setNotice(null)}>
          {notice.text}
        </Alert>
      )}

      {/* Monthly Billing Cycle & Backup */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Monthly Billing & Backup
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            At the start of a new month (e.g. 1st of the month), mark all active students as{' '}
            <strong>Pending</strong> so you can track fresh rent collections, or export a full CSV
            backup for your records.
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <Button
              variant="contained"
              color="warning"
              startIcon={<EventRepeatIcon />}
              onClick={() => setNewMonthOpen(true)}
            >
              Start New Month
            </Button>
            <Button
              variant="outlined"
              component="a"
              href="/api/export"
              startIcon={<DownloadIcon />}
            >
              Download CSV Backup
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {/* Warden Accounts */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Warden & Staff Logins
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Wardens can manage rooms, check-ins, and mark rent payments—without accessing Owner
            revenue reports or settings.
          </Typography>

          <Stack spacing={1} sx={{ mb: 2.5 }}>
            {staff.map((member) => (
              <Stack
                key={member.id}
                direction="row"
                sx={{
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  p: 1.25,
                  borderRadius: 2,
                  bgcolor: '#F9FAFB',
                  border: '1px solid #F3F4F6',
                }}
              >
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {member.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {member.email}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <Chip
                    label={member.role}
                    size="small"
                    color={member.role === 'Owner' ? 'primary' : 'default'}
                  />
                  {member.role === 'Warden' && (
                    <IconButton
                      size="small"
                      color="error"
                      aria-label="Remove warden"
                      onClick={() => void handleRemoveWarden(member.id)}
                    >
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  )}
                </Stack>
              </Stack>
            ))}
          </Stack>

          <Divider sx={{ mb: 2 }} />
          <Typography variant="subtitle2" sx={{ mb: 1.5 }}>
            Add Warden Account
          </Typography>
          <form onSubmit={handleAddWarden}>
            <Stack spacing={1.5}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <TextField
                  label="Warden Name"
                  size="small"
                  value={wardenName}
                  onChange={(e) => setWardenName(e.target.value)}
                  required
                  fullWidth
                />
                <TextField
                  label="Warden Email"
                  type="email"
                  size="small"
                  value={wardenEmail}
                  onChange={(e) => setWardenEmail(e.target.value)}
                  required
                  fullWidth
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                <TextField
                  label="Initial Password (6+ chars)"
                  type="password"
                  size="small"
                  value={wardenPassword}
                  onChange={(e) => setWardenPassword(e.target.value)}
                  required
                  fullWidth
                />
                <Button
                  type="submit"
                  variant="outlined"
                  startIcon={<PersonAddIcon />}
                  disabled={staffBusy}
                  sx={{ whiteSpace: 'nowrap' }}
                >
                  {staffBusy ? 'Adding...' : 'Add Warden'}
                </Button>
              </Stack>
            </Stack>
          </form>
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Change Your Password
          </Typography>
          <form onSubmit={handleChangePassword}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ mt: 1 }}>
              <TextField
                label="Current Password"
                type="password"
                size="small"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                fullWidth
              />
              <TextField
                label="New Password (6+ chars)"
                type="password"
                size="small"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                fullWidth
              />
              <Button
                type="submit"
                variant="outlined"
                startIcon={<LockResetIcon />}
                disabled={pwBusy}
                sx={{ whiteSpace: 'nowrap' }}
              >
                {pwBusy ? 'Saving...' : 'Update'}
              </Button>
            </Stack>
          </form>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={newMonthOpen}
        tone="warning"
        title="Start New Billing Month?"
        description="This will mark all active students as Pending so you can collect and track rent for the new month. Past payment ledger entries remain preserved."
        confirmLabel="Mark All Pending"
        onConfirm={() => {
          void handleNewMonth();
        }}
        onClose={() => setNewMonthOpen(false)}
      />
    </Stack>
  );
}
