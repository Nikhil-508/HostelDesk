import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import BadgeIcon from '@mui/icons-material/Badge';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import { useAuth, type UserRole } from '../context/AuthContext';

export function Auth() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<UserRole>('Owner');
  const [name, setName] = useState('');
  const [hostelName, setHostelName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'login') {
      const res = login(email, password);
      if (!res.ok) setError(res.error ?? 'Login failed.');
    } else {
      if (!name.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      const res = register({ name, email, password, role, hostelName });
      if (!res.ok) setError(res.error ?? 'Registration failed.');
    }
  };

  const fillDemo = (demoRole: UserRole) => {
    setMode('login');
    setError('');
    setEmail(demoRole === 'Owner' ? 'owner@stayledger.com' : 'warden@stayledger.com');
    setPassword('password123');
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        p: 2,
        background:
          'linear-gradient(135deg, #E0F2FE 0%, #ECFDF5 40%, #FEF3C7 75%, #FCE7F3 100%)',
      }}
    >
      <Card sx={{ width: '100%', maxWidth: 440, p: { xs: 1, sm: 2 } }}>
        <CardContent>
          {/* Brand Header */}
          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', mb: 2.5 }}>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #A7F3D0 0%, #BAE6FD 50%, #FDE68A 100%)',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 800,
                fontSize: 16,
                color: '#111827',
              }}
            >
              SL
            </Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.1 }}>
                StayLedger
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Hostel Owner & Warden Portal
              </Typography>
            </Box>
          </Stack>

          <Typography variant="h5" sx={{ mb: 0.5 }}>
            {mode === 'login' ? 'Welcome back' : 'Create an account'}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
            {mode === 'login'
              ? 'Sign in to manage rooms, students, and hostel ledger.'
              : 'Register as a Hostel Owner or Warden to get started.'}
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2, borderRadius: 3 }}>
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
            <Stack spacing={2}>
              {mode === 'register' && (
                <>
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600, mb: 0.75, display: 'block' }}>
                      Select Role
                    </Typography>
                    <ToggleButtonGroup
                      value={role}
                      exclusive
                      fullWidth
                      size="small"
                      onChange={(_, val) => val && setRole(val)}
                    >
                      <ToggleButton value="Owner" sx={{ borderRadius: 3, py: 1 }}>
                        <AdminPanelSettingsIcon fontSize="small" sx={{ mr: 0.75 }} />
                        Hostel Owner
                      </ToggleButton>
                      <ToggleButton value="Warden" sx={{ borderRadius: 3, py: 1 }}>
                        <BadgeIcon fontSize="small" sx={{ mr: 0.75 }} />
                        Warden
                      </ToggleButton>
                    </ToggleButtonGroup>
                  </Box>

                  <TextField
                    label="Full Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    fullWidth
                    size="small"
                  />
                  <TextField
                    label="Hostel Name"
                    value={hostelName}
                    onChange={(e) => setHostelName(e.target.value)}
                    placeholder="e.g. StayLedger Residency"
                    fullWidth
                    size="small"
                  />
                </>
              )}

              <TextField
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                fullWidth
                size="small"
              />
              <TextField
                label="Password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                fullWidth
                size="small"
                slotProps={{
                  input: {
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPassword((prev) => !prev)}
                          edge="end"
                          size="small"
                        >
                          {showPassword ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  },
                }}
              />

              <Button type="submit" variant="contained" size="large" fullWidth sx={{ py: 1.2 }}>
                {mode === 'login' ? 'Sign In' : `Register as ${role}`}
              </Button>
            </Stack>
          </form>

          {mode === 'login' && (
            <>
              <Divider sx={{ my: 2.5 }}>
                <Typography variant="caption" color="text.secondary">
                  Quick Demo Login
                </Typography>
              </Divider>
              <Stack direction="row" spacing={1} sx={{ justifyContent: 'center' }}>
                <Chip
                  label="Demo Owner"
                  onClick={() => fillDemo('Owner')}
                  sx={{ bgcolor: '#EDE9FE', color: '#5B21B6', cursor: 'pointer' }}
                />
                <Chip
                  label="Demo Warden"
                  onClick={() => fillDemo('Warden')}
                  sx={{ bgcolor: '#D1FAE5', color: '#047857', cursor: 'pointer' }}
                />
              </Stack>
            </>
          )}

          <Stack direction="row" sx={{ justifyContent: 'center', mt: 2.5 }}>
            <Button
              size="small"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError('');
              }}
              sx={{ color: 'text.secondary' }}
            >
              {mode === 'login'
                ? "Don't have an account? Register"
                : 'Already have an account? Sign In'}
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
