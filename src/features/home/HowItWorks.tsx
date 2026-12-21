'use client';

import { Box, Container, Typography, useTheme, alpha } from '@mui/material';
import { m as motion } from 'framer-motion';
import { fadeInUp, staggerContainer } from '@/constants/animations';
import { accent, strongAccent } from '@/theme/accent';
import AssignmentIcon from '@mui/icons-material/Assignment';
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import HealthAndSafetyIcon from '@mui/icons-material/HealthAndSafety';

const steps = [
  {
    number: '01',
    icon: <AssignmentIcon sx={{ fontSize: 28 }} />,
    title: 'Request Service',
    description: 'Tell us your health concern and preferred time. No waiting rooms, no hassle.',
    color: '#0A5CB8',
  },
  {
    number: '02',
    icon: <ManageAccountsIcon sx={{ fontSize: 28 }} />,
    title: 'Admin Assigns Doctor',
    description: 'Our team carefully matches you with the most suitable verified doctor.',
    color: '#14B5A5',
  },
  {
    number: '03',
    icon: <DirectionsCarIcon sx={{ fontSize: 28 }} />,
    title: 'Doctor Visits Home',
    description: 'Your doctor arrives at your home, fully equipped for the consultation.',
    color: '#2B8CE6',
  },
  {
    number: '04',
    icon: <HealthAndSafetyIcon sx={{ fontSize: 28 }} />,
    title: 'Receive Care',
    description: 'Get professional diagnosis, treatment, and a personalised care plan.',
    color: '#14B5A5',
  },
];

export const HowItWorks = ({ showHeader = true }: { showHeader?: boolean }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <Box
      component="section"
      id="how-it-works"
      sx={{ py: { xs: 7, md: 10 }, bgcolor: 'background.default' }}
    >
      <Container maxWidth="lg">
        {/* Section Header */}
        <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true, margin: '-80px' }}>
          {showHeader && (
            <motion.div variants={fadeInUp}>
              <Box sx={{ mb: { xs: 5, md: 8 } }}>
                <Typography variant="h2" sx={{ mb: 1, fontSize: { xs: "1.75rem", md: "2.4rem" } }}>How It Works</Typography>
                <Typography color="text.secondary" sx={{ maxWidth: 520 }}>
                  Four simple steps to get premium healthcare delivered to your doorstep.
                </Typography>
              </Box>
            </motion.div>
          )}

          {/* Steps — horizontal timeline on desktop, vertical on mobile */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(4, 1fr)' },
              gap: { xs: 2, md: 0 },
              position: 'relative',
            }}
          >
            {/* Connector line (desktop only) */}
            <Box
              sx={{
                display: { xs: 'none', md: 'block' },
                position: 'absolute',
                top: 56,
                left: '12.5%',
                right: '12.5%',
                height: 2,
                background: `linear-gradient(90deg, #0A5CB8, #14B5A5, #2B8CE6, #14B5A5)`,
                zIndex: 0,
              }}
            />

            {steps.map((step, index) => (
              <motion.div
                key={index}
                variants={fadeInUp}
                custom={index}
                style={{ position: 'relative', zIndex: 1 }}
              >
                <Box sx={{ display: 'flex', flexDirection: { xs: 'row', md: 'column' }, alignItems: { xs: 'flex-start', md: 'center' }, gap: 3, textAlign: { xs: 'left', md: 'center' }, px: { md: 2 } }}>
                  {/* Icon Circle */}
                  <Box
                    sx={{
                      flexShrink: 0,
                      width: 72, height: 72, borderRadius: '50%',
                      bgcolor: 'background.paper',
                      border: '3px solid',
                      borderColor: accent(step.color, isDark),
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      boxShadow: `0 8px 24px ${alpha(accent(step.color, isDark), 0.25)}`,
                      position: 'relative',
                      mx: { md: 'auto' },
                      color: accent(step.color, isDark),
                    }}
                  >
                    {step.icon}
                    <Box
                      sx={{
                        position: 'absolute', top: -10, right: -10,
                        width: 28, height: 28, borderRadius: '50%',
                        bgcolor: strongAccent(step.color), color: 'white',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '0.65rem', fontWeight: 800,
                      }}
                    >
                      {step.number}
                    </Box>
                  </Box>

                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.75 }}>
                      {step.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                      {step.description}
                    </Typography>
                  </Box>
                </Box>
              </motion.div>
            ))}
          </Box>
        </motion.div>
      </Container>
    </Box>
  );
};
