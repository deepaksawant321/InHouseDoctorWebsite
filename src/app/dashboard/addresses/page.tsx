'use client';

import { Box, Typography, Button, Grid, Card, CardContent, Chip, IconButton, CircularProgress, Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, Alert, Tooltip } from '@mui/material';
import { useState, useEffect } from 'react';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import Link from 'next/link';
import { addressesApi } from '@/services/api';
import EmptyState from '@/components/EmptyState';
import LocationOnIcon from '@mui/icons-material/LocationOn';

export default function AddressBook() {
  const [addresses, setAddresses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [toDelete, setToDelete] = useState<{ id: string; title: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    fetchAddresses();
  }, []);

  const fetchAddresses = () => {
    setLoading(true);
    addressesApi.getAll().then(res => {
      const data = res.data.data || res.data || [];
      const mapped = data.map((a: any) => ({
        id: a.id,
        title: a.title || 'Address',
        line1: [a.addressLine1, a.addressLine2].filter(Boolean).join(', '),
        area: a.area || '',
        city: a.city || '',
        pincode: a.pincode || '',
        isDefault: a.isDefault || false,
      }));
      setAddresses(mapped);
    }).catch(console.error).finally(() => setLoading(false));
  };

  const handleSetDefault = async (id: string) => {
    try {
      await addressesApi.setDefault(id);
      fetchAddresses();
    } catch (err) {
      console.error('Failed to set default', err);
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    setActionError('');
    try {
      await addressesApi.delete(toDelete.id);
      setToDelete(null);
      fetchAddresses();
    } catch (err) {
      console.error('Failed to delete address', err);
      setToDelete(null);
      setActionError('We could not delete this address. If it is used by a booking, it has to stay. Please try again or contact support.');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}><CircularProgress /></Box>;

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant="h4" component="h2" sx={{ fontWeight: 800 }}>
          Address Book
        </Typography>
        <Button
          component={Link}
          href="/dashboard/addresses/add"
          variant="contained"
          startIcon={<AddIcon />}
          sx={{ borderRadius: 2, px: 3, py: 1, textTransform: 'none', fontWeight: 600 }}
        >
          Add Address
        </Button>
      </Box>

      {actionError && (
        <Alert severity="error" onClose={() => setActionError('')} sx={{ mb: 3 }}>{actionError}</Alert>
      )}

      <Grid container spacing={3}>
        {addresses.length === 0 ? (
          <EmptyState 
            title="No Addresses Found" 
            description="You haven't added any addresses to your address book yet." 
            actionText="Add Address"
            actionHref="/dashboard/addresses/add"
            icon={<LocationOnIcon />}
          />
        ) : (
          addresses.map((addr) => (
            <Grid size={{ xs: 12, md: 6 }} key={addr.id}>
              <Card elevation={0} sx={{ borderRadius: '16px', border: '1px solid', borderColor: addr.isDefault ? 'primary.main' : 'divider', position: 'relative' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      {addr.title}
                    </Typography>
                    {addr.isDefault && (
                      <Chip label="Default" size="small" color="primary" sx={{ fontWeight: 600 }} />
                    )}
                  </Box>
                  <Typography variant="body1" sx={{ mb: 0.5 }}>
                    {addr.line1}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                    {addr.area}, {addr.city} - {addr.pincode}
                  </Typography>
                  
                  <Box sx={{ display: 'flex', gap: 1, pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
                    {!addr.isDefault && (
                      <Button variant="text" size="small" onClick={() => handleSetDefault(addr.id)} sx={{ borderRadius: 2, textTransform: 'none', mr: 'auto' }}>
                        Set as Default
                      </Button>
                    )}
                    <Tooltip title="Delete address">
                      <IconButton
                        size="small"
                        color="error"
                        aria-label={`Delete address ${addr.title}`}
                        onClick={() => setToDelete({ id: addr.id, title: addr.title })}
                        sx={{ ml: addr.isDefault ? 'auto' : 0 }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))
        )}
      </Grid>

      <Dialog open={!!toDelete} onClose={() => !deleting && setToDelete(null)} aria-labelledby="delete-address-title">
        <DialogTitle id="delete-address-title">Delete this address?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            &ldquo;{toDelete?.title}&rdquo; will be removed from your address book. This cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setToDelete(null)} disabled={deleting}>Keep address</Button>
          <Button color="error" variant="contained" onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Deleting…' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
