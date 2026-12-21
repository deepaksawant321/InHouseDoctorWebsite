'use client';

import { Alert, Box, Typography, Tabs, Tab, Card, CardContent, Chip, Button, Stack, CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions, Divider } from '@mui/material';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { bookingsApi, servicesApi, settingsApi } from '@/services/api';
import { useRouter } from 'next/navigation';
import EmptyState from '@/components/EmptyState';
import { openPrivateFile } from '@/utils/files';
import { formatDate } from '@/utils/date';
import { payWithRazorpay, UNCONFIRMED_MESSAGE } from '@/utils/razorpay';

/** Booking stages where an unpaid booking can still be paid for online. */
const PAYABLE_STATUSES = ['Created', 'Pending', 'Confirmed', 'PaymentPending', 'DoctorAssigned', 'DoctorConfirmed'];
const UNPAID = ['Pending', 'Rejected', 'Failed'];

/** Chip colour per real API status (same grouping as the admin StatusBadge). */
function bookingChipColor(status: string): 'success' | 'warning' | 'error' | 'primary' {
  if (['Completed', 'VisitCompleted'].includes(status)) return 'success';
  if (['Cancelled', 'Rejected', 'Failed', 'NoShow'].includes(status)) return 'error';
  if (['Created', 'Pending', 'PaymentPending'].includes(status)) return 'warning';
  return 'primary'; // Confirmed, DoctorAssigned, DoctorConfirmed, PaymentVerified, VisitStarted
}

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function CustomTabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div role="tabpanel" hidden={value !== index} {...other}>
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );
}

export default function MyBookings() {
  const [tab, setTab] = useState(0);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  // Set from ?patient=<id> (the "View History" button on My Patients).
  const [patientFilter, setPatientFilter] = useState<string | null>(null);
  const [selected, setSelected] = useState<any | null>(null);
  const [files, setFiles] = useState<any[] | null>(null);

  const [razorpayOn, setRazorpayOn] = useState(false);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [payMessage, setPayMessage] = useState<{ severity: 'success' | 'info' | 'warning' | 'error'; text: string } | null>(null);

  const router = useRouter();

  useEffect(() => {
    settingsApi.get().then((res) => setRazorpayOn(!!res.data.data?.paymentMethods?.razorpay)).catch(() => undefined);
  }, []);

  const payNow = async (bookingId: string) => {
    setPayMessage(null);
    setPayingId(bookingId);
    const result = await payWithRazorpay(bookingId);
    setPayingId(null);
    if (result.status === 'paid') {
      setPayMessage({ severity: 'success', text: 'Payment received. We will assign a doctor shortly.' });
      setReloadKey((k) => k + 1);
    } else if (result.status === 'closed') {
      setPayMessage({ severity: 'info', text: 'The payment was not completed. Your booking is saved, so you can pay when you are ready.' });
    } else if (result.status === 'unconfirmed') {
      setPayMessage({ severity: 'warning', text: UNCONFIRMED_MESSAGE });
    } else {
      setPayMessage({ severity: 'error', text: result.message });
    }
  };

  useEffect(() => {
    setLoadError(false);
    setLoading(true);
    setPatientFilter(new URLSearchParams(window.location.search).get('patient'));
    Promise.all([
      bookingsApi.getMyBookings(),
      servicesApi.findAllActive().catch(() => null),
    ]).then(([res, servicesRes]) => {
      const serviceNames = new Map<string, string>(
        (servicesRes?.data?.data || []).map((svc: any) => [String(svc.id), svc.serviceName]),
      );
      // Map backend booking format to the UI format
      const mapped = (res.data.data || []).map((b: any) => ({
        rawId: String(b.id),
        paymentStatus: b.paymentStatus,
        id: b.bookingNo || `#${String(b.id).slice(0, 6)}`,
        service: serviceNames.get(String(b.serviceId)) || 'Home healthcare visit',
        patient: b.patient?.fullName || 'Self',
        patientId: b.patient?.id != null ? String(b.patient.id) : null,
        // PreferredDate is a date-only column, so format it in UTC to avoid shifting the day
        date: formatDate(b.scheduledDate, { utc: true }) + (b.preferredTime ? `, ${b.preferredTime}` : ''),
        status: b.status,
      }));
      setBookings(mapped);
    }).catch((err) => { console.error(err); setLoadError(true); }).finally(() => setLoading(false));
  }, [reloadKey]);

  const openDetails = (booking: any) => {
    setSelected(booking);
    setFiles(null);
    bookingsApi.getPrescriptions(booking.rawId)
      .then((res) => setFiles(res.data.data || []))
      .catch(() => setFiles([]));
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}><CircularProgress /></Box>;

  if (loadError) {
    return (
      <Box>
        <Typography variant="h4" sx={{ fontWeight: 800, mb: 4 }}>My Bookings</Typography>
        <EmptyState
          title="We couldn't load your bookings"
          description="Something went wrong while contacting the server. Your bookings are safe - please try again."
          actionText="Try again"
          onAction={() => setReloadKey((k) => k + 1)}
        />
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 800, mb: 4 }}>
        My Bookings
      </Typography>

      {patientFilter && (
        <Alert
          severity="info"
          sx={{ mb: 3 }}
          action={<Button color="inherit" size="small" component={Link} href="/dashboard/bookings" onClick={() => setPatientFilter(null)}>Show all</Button>}
        >
          Showing bookings for {bookings.find((b) => b.patientId === patientFilter)?.patient ?? 'this patient'} only.
        </Alert>
      )}

      {payMessage && <Alert severity={payMessage.severity} onClose={() => setPayMessage(null)} sx={{ mb: 3 }}>{payMessage.text}</Alert>}

      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tabs value={tab} onChange={(e, v) => setTab(v)} aria-label="booking tabs">
          <Tab label="Upcoming" sx={{ textTransform: 'none', fontWeight: 600, fontSize: '1rem' }} />
          <Tab label="Completed" sx={{ textTransform: 'none', fontWeight: 600, fontSize: '1rem' }} />
          <Tab label="Cancelled" sx={{ textTransform: 'none', fontWeight: 600, fontSize: '1rem' }} />
        </Tabs>
      </Box>

      {[0, 1, 2].map((tabIndex) => {
        const statuses = [
          ['Created', 'Pending', 'Confirmed', 'DoctorAssigned', 'PaymentPending', 'PaymentVerified', 'DoctorConfirmed', 'VisitStarted'], 
          ['Completed', 'VisitCompleted'], 
          ['Cancelled', 'Rejected', 'Failed', 'NoShow']
        ];
        const filtered = bookings.filter((b) => statuses[tabIndex].includes(b.status) && (!patientFilter || b.patientId === patientFilter));

        return (
          <CustomTabPanel value={tab} index={tabIndex} key={tabIndex}>
            {filtered.length === 0 ? (
              <EmptyState
                title="No Bookings Found"
                description={`You don't have any ${['upcoming', 'completed', 'cancelled'][tabIndex]} bookings.`}
                actionText={tabIndex === 0 ? "Book a Service" : undefined}
                actionHref={tabIndex === 0 ? "/book/service" : undefined}
              />
            ) : (
              <Stack spacing={2}>
                {filtered.map((booking) => (
                  <Card key={booking.id} elevation={0} sx={{ borderRadius: '16px', border: '1px solid', borderColor: 'divider' }}>
                    <CardContent sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, alignItems: 'center', justifyContent: 'space-between' }}>
                      <Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                          <Typography variant="h6" sx={{ fontWeight: 700 }}>{booking.service}</Typography>
                          <Chip
                            label={booking.status.replace(/([a-z])([A-Z])/g, '$1 $2')}
                            size="small"
                            color={bookingChipColor(booking.status)}
                            sx={{ fontWeight: 600 }}
                          />
                        </Box>
                        <Typography variant="body2" color="text.secondary">
                          Patient: <strong>{booking.patient}</strong> • ID: {booking.id}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Scheduled: {booking.date}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        {razorpayOn && PAYABLE_STATUSES.includes(booking.status) && UNPAID.includes(booking.paymentStatus) && (
                          <Button onClick={() => payNow(booking.rawId)} disabled={payingId !== null} variant="contained" size="small" sx={{ borderRadius: 2, textTransform: 'none' }}>
                            {payingId === booking.rawId ? 'Opening...' : 'Pay now'}
                          </Button>
                        )}
                        <Button onClick={() => openDetails(booking)} variant="outlined" size="small" sx={{ borderRadius: 2, textTransform: 'none' }}>
                          View Details
                        </Button>
                        {booking.status === 'Cancelled' && (
                          <Button onClick={() => router.push('/book/service')} variant="contained" size="small" sx={{ borderRadius: 2, textTransform: 'none' }}>
                            Rebook
                          </Button>
                        )}
                      </Box>
                    </CardContent>
                  </Card>
                ))}
              </Stack>
            )}
          </CustomTabPanel>
        );
      })}
      <Dialog open={!!selected} onClose={() => setSelected(null)} fullWidth maxWidth="sm" aria-labelledby="booking-details-title">
        <DialogTitle id="booking-details-title">Booking {selected?.id}</DialogTitle>
        <DialogContent dividers>
          {selected && (
            <Stack spacing={1.5}>
              <Typography variant="body2"><strong>Service:</strong> {selected.service}</Typography>
              <Typography variant="body2"><strong>Patient:</strong> {selected.patient}</Typography>
              <Typography variant="body2"><strong>Scheduled:</strong> {selected.date}</Typography>
              <Typography variant="body2"><strong>Status:</strong> {selected.status}</Typography>
              <Typography variant="body2"><strong>Payment:</strong> {selected.paymentStatus || 'Not paid'}</Typography>
              <Divider />
              <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>Documents you uploaded</Typography>
              {files === null ? (
                <CircularProgress size={20} />
              ) : files.length === 0 ? (
                <Typography variant="body2" color="text.secondary">No documents were uploaded for this booking.</Typography>
              ) : (
                files.map((f) => (
                  <Box key={f.id} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
                    <Typography variant="body2" noWrap sx={{ minWidth: 0 }}>{f.fileName}</Typography>
                    <Button size="small" variant="outlined" onClick={() => openPrivateFile(f.filePath)}>View</Button>
                  </Box>
                ))
              )}
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelected(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
