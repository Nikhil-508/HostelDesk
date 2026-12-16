import { useEffect, useState } from 'react';
import { Box, CircularProgress, CssBaseline, ThemeProvider } from '@mui/material';
import { theme } from './theme';
import { AuthProvider, useAuth } from './context/AuthContext';
import { HostelProvider } from './context/HostelContext';
import { Layout, type NavSection } from './components/Layout';
import { Overview } from './pages/Overview';
import { Rooms } from './pages/Rooms';
import { Students } from './pages/Students';
import { Ledger } from './pages/Ledger';
import { Settings } from './pages/Settings';
import { Auth } from './pages/Auth';

function AppContent() {
  const { user, loading } = useAuth();
  const [activeSection, setActiveSection] = useState<NavSection>('overview');

  useEffect(() => {
    setActiveSection('overview');
  }, [user?.id]);

  if (loading) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!user) {
    return <Auth />;
  }

  const renderSection = () => {
    const isOwner = user.role === 'Owner';
    switch (activeSection) {
      case 'overview':
        return <Overview />;
      case 'rooms':
        return <Rooms />;
      case 'guests':
        return <Students />;
      case 'ledger':
        return isOwner ? <Ledger /> : <Overview />;
      case 'settings':
        return isOwner ? <Settings /> : <Overview />;
    }
  };

  return (
    <HostelProvider>
      <Layout activeSection={activeSection} onSelectSection={setActiveSection}>
        {renderSection()}
      </Layout>
    </HostelProvider>
  );
}

export function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
