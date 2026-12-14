import { useState, type ReactNode } from 'react';
import {
  Avatar,
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Button,
  Container,
  IconButton,
  Paper,
  Stack,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import DashboardIcon from '@mui/icons-material/Dashboard';
import BedIcon from '@mui/icons-material/Bed';
import PeopleIcon from '@mui/icons-material/People';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import SettingsIcon from '@mui/icons-material/Settings';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import LogoutIcon from '@mui/icons-material/Logout';
import { useAuth } from '../context/AuthContext';
import { ConfirmDialog } from './ConfirmDialog';

export type NavSection = 'overview' | 'rooms' | 'guests' | 'ledger' | 'settings';

interface LayoutProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  children: ReactNode;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: ReactNode; roles: ('Owner' | 'Warden')[] }[] = [
  { id: 'overview', label: 'Dashboard', icon: <DashboardIcon fontSize="small" />, roles: ['Owner', 'Warden'] },
  { id: 'rooms', label: 'Rooms', icon: <BedIcon fontSize="small" />, roles: ['Owner', 'Warden'] },
  { id: 'guests', label: 'Students', icon: <PeopleIcon fontSize="small" />, roles: ['Owner', 'Warden'] },
  { id: 'ledger', label: 'Ledger', icon: <ReceiptLongIcon fontSize="small" />, roles: ['Owner'] },
  { id: 'settings', label: 'Settings', icon: <SettingsIcon fontSize="small" />, roles: ['Owner'] },
];

export function Layout({ activeSection, onSelectSection, children }: LayoutProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { user, logout } = useAuth();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const visibleNavItems = NAV_ITEMS.filter((item) =>
    item.roles.includes(user?.role ?? 'Warden')
  );
  const initials = (user?.name ?? 'AD')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', pb: { xs: 10, md: 5 } }}>
      {/* Top Header */}
      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: theme.zIndex.appBar,
          bgcolor: 'rgba(245, 246, 250, 0.85)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid #ECEEF2',
        }}
      >
        <Container maxWidth={false} sx={{ px: { xs: 2, sm: 3, md: 4 } }}>
          <Stack
            direction="row"
            sx={{
              height: 72,
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 2,
            }}
          >
            {/* Brand */}
            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
              <Box
                sx={{
                  width: 36,
                  height: 36,
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #A7F3D0 0%, #BAE6FD 50%, #FDE68A 100%)',
                  display: 'grid',
                  placeItems: 'center',
                  fontWeight: 800,
                  fontSize: 15,
                  color: '#111827',
                  boxShadow: '0 2px 8px rgba(17, 24, 39, 0.06)',
                }}
              >
                SL
              </Box>
              <Typography variant="h6" sx={{ fontWeight: 700, letterSpacing: '-0.02em' }}>
                StayLedger
              </Typography>
            </Stack>

            {/* Desktop Centered Pill Nav */}
            {!isMobile && (
              <Stack
                direction="row"
                spacing={0.5}
                sx={{
                  bgcolor: '#FFFFFF',
                  p: 0.6,
                  borderRadius: 999,
                  border: '1px solid #ECEEF2',
                  boxShadow: '0 2px 10px rgba(17, 24, 39, 0.03)',
                }}
              >
                {visibleNavItems.map((item) => {
                  const active = activeSection === item.id;
                  return (
                    <Button
                      key={item.id}
                      onClick={() => onSelectSection(item.id)}
                      startIcon={item.icon}
                      size="small"
                      sx={{
                        px: 2,
                        py: 0.8,
                        borderRadius: 999,
                        bgcolor: active ? '#111827' : 'transparent',
                        color: active ? '#FFFFFF' : '#6B7280',
                        '&:hover': {
                          bgcolor: active ? '#1F2937' : '#F3F4F6',
                        },
                      }}
                    >
                      {item.label}
                    </Button>
                  );
                })}
              </Stack>
            )}

            {/* Right Profile */}
            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
              <IconButton
                aria-label="Notifications"
                sx={{
                  bgcolor: '#FFFFFF',
                  border: '1px solid #ECEEF2',
                  width: 38,
                  height: 38,
                }}
              >
                <NotificationsNoneIcon fontSize="small" />
              </IconButton>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Avatar
                  sx={{
                    width: 38,
                    height: 38,
                    bgcolor: user?.role === 'Owner' ? '#EDE9FE' : '#D1FAE5',
                    color: user?.role === 'Owner' ? '#5B21B6' : '#047857',
                    fontWeight: 700,
                    fontSize: 14,
                  }}
                >
                  {initials}
                </Avatar>
                {!isMobile && (
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                      {user?.name ?? 'Hostel Admin'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {user?.role ?? 'Manager'}
                    </Typography>
                  </Box>
                )}
              </Stack>
              <IconButton
                aria-label="Logout"
                onClick={() => setLogoutOpen(true)}
                title="Sign Out"
                sx={{
                  bgcolor: '#FFFFFF',
                  border: '1px solid #ECEEF2',
                  width: 38,
                  height: 38,
                }}
              >
                <LogoutIcon fontSize="small" />
              </IconButton>
            </Stack>
          </Stack>
        </Container>
      </Box>

      {/* Main Content */}
      <Container maxWidth={false} sx={{ px: { xs: 2, sm: 3, md: 4 }, pt: { xs: 2.5, md: 3.5 } }}>
        {children}
      </Container>

      {/* Mobile Bottom Navigation */}
      {isMobile && (
        <Paper
          sx={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0,
            zIndex: theme.zIndex.appBar,
            borderTop: '1px solid #ECEEF2',
          }}
          elevation={0}
        >
          <BottomNavigation
            value={activeSection}
            onChange={(_, newValue: NavSection) => onSelectSection(newValue)}
            showLabels
          >
            {visibleNavItems.slice(0, 4).map((item) => (
              <BottomNavigationAction
                key={item.id}
                label={item.label}
                value={item.id}
                icon={item.icon}
              />
            ))}
          </BottomNavigation>
        </Paper>
      )}

      <ConfirmDialog
        open={logoutOpen}
        tone="warning"
        title="Sign Out?"
        description="Are you sure you want to sign out of your StayLedger session?"
        confirmLabel="Sign Out"
        onConfirm={logout}
        onClose={() => setLogoutOpen(false)}
      />
    </Box>
  );
}
