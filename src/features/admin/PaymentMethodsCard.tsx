'use client';

import { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Button, Chip, CircularProgress, Divider, FormControlLabel, Switch, TextField, Typography } from '@mui/material';
import Grid from '@mui/material/Grid';
import { adminApi, type PaymentSettings, type PaymentSettingsUpdate } from '@/services/api';
import { publicAssetUrl } from '@/utils/files';
import { apiErrorMessage } from '@/utils/apiError';

const WEBHOOK_URL = publicAssetUrl('/api/payments/razorpay/webhook');
const KEY_ID = /^rzp_(test|live)_[A-Za-z0-9]{6,60}$/;

/** Payment methods on/off and Razorpay keys. Saved separately from the other settings; secrets are write-only. */
export const PaymentMethodsCard = () => {
  const [saved, setSaved] = useState<PaymentSettings | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [manualOn, setManualOn] = useState(true);
  const [razorpayOn, setRazorpayOn] = useState(false);
  const [keyId, setKeyId] = useState('');
  const [keySecret, setKeySecret] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [busy, setBusy] = useState<'save' | 'test' | null>(null);
  const [message, setMessage] = useState<{ severity: 'success' | 'error'; text: string } | null>(null);

  const apply = useCallback((s: PaymentSettings) => {
    setSaved(s);
    setManualOn(s.manualUpiEnabled);
    setRazorpayOn(s.razorpayEnabled);
    setKeyId(s.razorpayKeyId ?? '');
    setKeySecret('');
    setWebhookSecret('');
  }, []);

  useEffect(() => {
    adminApi.getPaymentSettings().then((res) => apply(res.data.data)).catch(() => setLoadError(true));
  }, [apply]);

  const run = async (kind: 'save' | 'test') => {
    setMessage(null);
    const id = keyId.trim();
    if (id && !KEY_ID.test(id)) {
      setMessage({ severity: 'error', text: 'Key ID should look like rzp_test_... or rzp_live_...' });
      return;
    }
    const keys = {
      ...(id && id !== saved?.razorpayKeyId ? { razorpayKeyId: id } : {}),
      ...(keySecret.trim() ? { razorpayKeySecret: keySecret.trim() } : {}),
    };
    setBusy(kind);
    try {
      if (kind === 'test') {
        const res = await adminApi.testRazorpay(keys);
        setSaved(res.data.data);
        setMessage({ severity: 'success', text: Object.keys(keys).length ? 'Razorpay accepted these keys. Save to start using them.' : 'Razorpay accepted the saved keys.' });
      } else {
        const update: PaymentSettingsUpdate = { manualUpiEnabled: manualOn, razorpayEnabled: razorpayOn, ...keys };
        if (webhookSecret.trim()) update.razorpayWebhookSecret = webhookSecret.trim();
        const res = await adminApi.updatePaymentSettings(update);
        apply(res.data.data);
        setMessage({ severity: 'success', text: 'Payment methods saved.' });
      }
    } catch (err) {
      setMessage({ severity: 'error', text: apiErrorMessage(err, kind === 'test' ? 'The connection test failed.' : 'Could not save payment methods.') });
    } finally {
      setBusy(null);
    }
  };

  const mode = keyId.startsWith('rzp_live_') ? 'live' : keyId.startsWith('rzp_test_') ? 'test' : null;

  return (
    <Box component="section" aria-labelledby="payment-methods-title" sx={{ p: 4, borderRadius: '24px', bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider', mb: 4 }}>
      <Typography id="payment-methods-title" variant="h6" component="h2" sx={{ fontWeight: 700 }}>Payment Methods</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>Choose how patients can pay. At least one method must stay on.</Typography>

      {loadError && <Alert severity="error">Could not load payment methods. Please refresh the page.</Alert>}
      {!saved && !loadError && <CircularProgress size={28} />}
      {saved && (
        <Box component="form" autoComplete="off" onSubmit={(e) => { e.preventDefault(); run('save'); }}>
          {!saved.encryptionReady && (
            <Alert severity="warning" sx={{ mb: 3 }}>
              Razorpay keys cannot be saved yet: SETTINGS_ENCRYPTION_KEY is missing on the API server.
            </Alert>
          )}
          {saved.encryptionReady && !saved.secretsReadable && (
            <Alert severity="error" sx={{ mb: 3 }}>
              The saved Razorpay secrets can no longer be read, so Razorpay is hidden from patients. Enter them again.
            </Alert>
          )}

          <FormControlLabel control={<Switch checked={manualOn} onChange={(e) => setManualOn(e.target.checked)} />} label="Manual UPI" slotProps={{ typography: { sx: { fontWeight: 700 } } }} />
          <Typography variant="body2" color="text.secondary">Patients pay to your UPI ID and upload a screenshot. You verify each payment. Set the UPI ID and QR code below.</Typography>

          <Divider sx={{ my: 3 }} />

          <Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap' }}>
            <FormControlLabel control={<Switch checked={razorpayOn} onChange={(e) => setRazorpayOn(e.target.checked)} />} label="Razorpay" slotProps={{ typography: { sx: { fontWeight: 700 } } }} />
            {mode && <Chip size="small" label={mode === 'live' ? 'Live mode' : 'Test mode'} color={mode === 'live' ? 'success' : 'warning'} />}
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Patients pay online and the booking is confirmed automatically.{mode === 'test' ? ' In test mode no real money is taken.' : ''}
          </Typography>

          <Grid container spacing={3}>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField fullWidth label="Key ID" placeholder="rzp_test_..." value={keyId} onChange={(e) => setKeyId(e.target.value)} slotProps={{ htmlInput: { autoComplete: 'off', spellCheck: false } }} />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth type="password" label="Key Secret" value={keySecret} onChange={(e) => setKeySecret(e.target.value)}
                helperText={saved.hasKeySecret ? 'Saved. Leave empty to keep it.' : 'Not set'}
                slotProps={{ htmlInput: { autoComplete: 'new-password' } }}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField
                fullWidth type="password" label="Webhook Secret" value={webhookSecret} onChange={(e) => setWebhookSecret(e.target.value)}
                helperText={saved.hasWebhookSecret ? 'Saved. Leave empty to keep it.' : 'Not set'}
                slotProps={{ htmlInput: { autoComplete: 'new-password' } }}
              />
            </Grid>
          </Grid>

          {razorpayOn && !saved.hasWebhookSecret && !webhookSecret && (
            <Alert severity="warning" sx={{ mt: 3 }}>
              Without a webhook, a payment may not be confirmed if the patient closes the browser too early.
            </Alert>
          )}
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            In the Razorpay dashboard, add a webhook with this URL and the events payment.authorized, payment.captured and order.paid:
          </Typography>
          <Typography variant="body2" sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>{WEBHOOK_URL}</Typography>

          {message && <Alert severity={message.severity} role={message.severity === 'error' ? 'alert' : 'status'} sx={{ mt: 3 }}>{message.text}</Alert>}

          <Box sx={{ display: 'flex', justifyContent: 'flex-end', flexWrap: 'wrap', gap: 2, mt: 3 }}>
            <Button variant="outlined" onClick={() => run('test')} disabled={!!busy || (!saved.hasKeySecret && !keySecret)}>
              {busy === 'test' ? 'Testing...' : 'Test connection'}
            </Button>
            <Button type="submit" variant="contained" disabled={!!busy}>{busy === 'save' ? 'Saving...' : 'Save payment methods'}</Button>
          </Box>
        </Box>
      )}
    </Box>
  );
};
