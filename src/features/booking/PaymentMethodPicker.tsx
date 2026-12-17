'use client';

import { alpha, Box, FormControl, FormControlLabel, FormLabel, Radio, RadioGroup, Typography } from '@mui/material';

export type PaymentMethod = 'Razorpay' | 'ManualUPI';

const OPTIONS: { value: PaymentMethod; title: string; text: string }[] = [
  { value: 'Razorpay', title: 'Pay online', text: 'Secure payment by Razorpay. Confirmed straight away.' },
  { value: 'ManualUPI', title: 'UPI with screenshot', text: 'Pay to our UPI ID and upload proof. Our team checks it.' },
];

interface Props {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  disabled?: boolean;
}

export const PaymentMethodPicker = ({ value, onChange, disabled }: Props) => (
  <FormControl component="fieldset" disabled={disabled} sx={{ width: '100%', mb: 4 }}>
    <FormLabel component="legend" sx={{ fontWeight: 700, color: 'text.primary', mb: 1.5 }}>How would you like to pay?</FormLabel>
    <RadioGroup value={value} onChange={(_, v) => onChange(v as PaymentMethod)} sx={{ gap: 1.5 }}>
      {OPTIONS.map((o) => (
        <FormControlLabel
          key={o.value}
          value={o.value}
          control={<Radio />}
          label={
            <Box>
              <Typography variant="subtitle2" component="span" sx={{ display: 'block', fontWeight: 700 }}>{o.title}</Typography>
              <Typography variant="body2" component="span" color="text.secondary">{o.text}</Typography>
            </Box>
          }
          sx={{
            m: 0, p: 1.5, borderRadius: '16px', border: '1px solid',
            borderColor: value === o.value ? 'primary.main' : 'divider',
            bgcolor: value === o.value ? alpha('#0A5CB8', 0.04) : 'background.paper',
          }}
        />
      ))}
    </RadioGroup>
  </FormControl>
);
