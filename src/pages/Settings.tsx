import { Box, Button, Card, CardContent, Stack, Typography } from '@mui/material';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import { useHostel } from '../context/HostelContext';

export function Settings() {
  const { resetDemoData } = useHostel();

  return (
    <Stack spacing={3} sx={{ maxWidth: 600 }}>
      <Box>
        <Typography variant="h5">Settings</Typography>
        <Typography variant="body2" color="text.secondary">
          Manage StayLedger preferences and local demo data
        </Typography>
      </Box>

      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Local Data Storage
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            All students, rooms, and ledger entries are saved automatically in your browser&apos;s
            localStorage. You can reset to the default sample data anytime.
          </Typography>
          <Button
            variant="outlined"
            color="warning"
            startIcon={<RestartAltIcon />}
            onClick={resetDemoData}
          >
            Reset Demo Data
          </Button>
        </CardContent>
      </Card>
    </Stack>
  );
}
