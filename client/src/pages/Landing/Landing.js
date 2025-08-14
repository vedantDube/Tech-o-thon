import React from "react";
import { Link } from "react-router-dom";
import {
  Container,
  Typography,
  Button,
  Box,
  Grid,
  Card,
  CardContent,
  CardActions,
  useTheme,
} from "@mui/material";
import {
  Bloodtype,
  LocalHospital,
  Notifications,
  Speed,
  Security,
  People,
} from "@mui/icons-material";

const Landing = () => {
  const theme = useTheme();

  const features = [
    {
      icon: <Notifications color="primary" sx={{ fontSize: 40 }} />,
      title: "Real-Time Alerts",
      description:
        "Get instant notifications when blood is urgently needed near you.",
    },
    {
      icon: <LocalHospital color="primary" sx={{ fontSize: 40 }} />,
      title: "Hospital Network",
      description:
        "Connected with verified hospitals and blood banks nationwide.",
    },
    {
      icon: <Speed color="primary" sx={{ fontSize: 40 }} />,
      title: "Quick Response",
      description: "Emergency blood requests reach donors within minutes.",
    },
    {
      icon: <Security color="primary" sx={{ fontSize: 40 }} />,
      title: "Secure & Safe",
      description:
        "All donors are verified and follow strict health protocols.",
    },
    {
      icon: <People color="primary" sx={{ fontSize: 40 }} />,
      title: "Community Driven",
      description: "Join thousands of life-savers in your community.",
    },
    {
      icon: <Bloodtype color="primary" sx={{ fontSize: 40 }} />,
      title: "All Blood Types",
      description: "Supporting all blood types including rare ones.",
    },
  ];

  const stats = [
    { number: "10,000+", label: "Registered Donors" },
    { number: "500+", label: "Partner Hospitals" },
    { number: "25,000+", label: "Lives Saved" },
    { number: "98%", label: "Success Rate" },
  ];

  return (
    <Box>
      {/* Hero Section */}
      <Box
        sx={{
          background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
          color: "white",
          py: 8,
          textAlign: "center",
        }}
      >
        <Container maxWidth="lg">
          <Typography
            variant="h2"
            component="h1"
            gutterBottom
            sx={{ fontWeight: 700, mb: 3 }}
          >
            Save Lives Through Blood Donation
          </Typography>
          <Typography
            variant="h5"
            component="p"
            gutterBottom
            sx={{ mb: 4, opacity: 0.9 }}
          >
            Real-time blood shortage alerts connecting donors with hospitals
            when every second counts.
          </Typography>
          <Box
            sx={{
              display: "flex",
              gap: 2,
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <Button
              component={Link}
              to="/register"
              variant="contained"
              size="large"
              sx={{
                bgcolor: theme.palette.primary.main,
                "&:hover": { bgcolor: theme.palette.primary.dark },
                px: 4,
                py: 1.5,
              }}
            >
              Become a Donor
            </Button>
            <Button
              component={Link}
              to="/login"
              variant="outlined"
              size="large"
              sx={{
                borderColor: "white",
                color: "white",
                "&:hover": {
                  borderColor: "white",
                  bgcolor: "rgba(255,255,255,0.1)",
                },
                px: 4,
                py: 1.5,
              }}
            >
              Sign In
            </Button>
          </Box>
        </Container>
      </Box>

      {/* Stats Section */}
      <Box sx={{ py: 6, bgcolor: "background.paper" }}>
        <Container maxWidth="lg">
          <Grid container spacing={4}>
            {stats.map((stat, index) => (
              <Grid item xs={6} md={3} key={index}>
                <Box sx={{ textAlign: "center" }}>
                  <Typography
                    variant="h3"
                    color="primary"
                    sx={{ fontWeight: 700, mb: 1 }}
                  >
                    {stat.number}
                  </Typography>
                  <Typography variant="body1" color="text.secondary">
                    {stat.label}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Features Section */}
      <Box sx={{ py: 8, bgcolor: "#f8f9fa" }}>
        <Container maxWidth="lg">
          <Typography
            variant="h3"
            component="h2"
            textAlign="center"
            gutterBottom
            sx={{ mb: 6, fontWeight: 600 }}
          >
            How It Works
          </Typography>
          <Grid container spacing={4}>
            {features.map((feature, index) => (
              <Grid item xs={12} md={4} key={index}>
                <Card
                  sx={{
                    height: "100%",
                    textAlign: "center",
                    transition: "transform 0.2s",
                    "&:hover": { transform: "translateY(-4px)" },
                  }}
                >
                  <CardContent sx={{ p: 3 }}>
                    <Box sx={{ mb: 2 }}>{feature.icon}</Box>
                    <Typography
                      variant="h6"
                      component="h3"
                      gutterBottom
                      sx={{ fontWeight: 600 }}
                    >
                      {feature.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      {feature.description}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Emergency Alert Demo */}
      <Box sx={{ py: 8, bgcolor: "background.paper" }}>
        <Container maxWidth="lg">
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={6}>
              <Typography
                variant="h3"
                component="h2"
                gutterBottom
                sx={{ fontWeight: 600 }}
              >
                Emergency Blood Alerts
              </Typography>
              <Typography variant="body1" color="text.secondary" paragraph>
                When hospitals face critical blood shortages, our system
                instantly identifies and notifies eligible donors within the
                optimal radius. Every notification includes essential details
                like blood type, urgency level, and hospital location.
              </Typography>
              <Typography variant="body1" color="text.secondary" paragraph>
                Donors receive alerts via SMS, email, and push notifications,
                ensuring the fastest possible response time. Our geolocation
                matching ensures only nearby eligible donors are contacted.
              </Typography>
            </Grid>
            <Grid item xs={12} md={6}>
              <Card
                sx={{
                  p: 3,
                  bgcolor: "#fff3cd",
                  border: "2px solid #ffeaa7",
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <Box
                  sx={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    right: 0,
                    height: 4,
                    bgcolor: theme.palette.primary.main,
                    animation: "pulse 2s infinite",
                  }}
                />
                <Typography
                  variant="h6"
                  color="error"
                  gutterBottom
                  sx={{ fontWeight: 600 }}
                >
                  🚨 URGENT: Blood Needed
                </Typography>
                <Typography variant="body2" paragraph>
                  <strong>Hospital:</strong> City General Hospital
                  <br />
                  <strong>Blood Type:</strong> O- (Universal Donor)
                  <br />
                  <strong>Units Needed:</strong> 3 units
                  <br />
                  <strong>Priority:</strong> CRITICAL
                  <br />
                  <strong>Distance:</strong> 2.5 km from your location
                </Typography>
                <Button variant="contained" color="primary" fullWidth>
                  Respond to Alert
                </Button>
              </Card>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* CTA Section */}
      <Box
        sx={{
          background: "linear-gradient(135deg, #dc3545 0%, #c82333 100%)",
          color: "white",
          py: 8,
          textAlign: "center",
        }}
      >
        <Container maxWidth="md">
          <Typography
            variant="h3"
            component="h2"
            gutterBottom
            sx={{ fontWeight: 600, mb: 3 }}
          >
            Ready to Save Lives?
          </Typography>
          <Typography
            variant="h6"
            component="p"
            gutterBottom
            sx={{ mb: 4, opacity: 0.9 }}
          >
            Join our community of heroes. Register as a donor and be the
            difference between life and death for someone in need.
          </Typography>
          <Button
            component={Link}
            to="/register"
            variant="contained"
            size="large"
            sx={{
              bgcolor: "white",
              color: theme.palette.primary.main,
              "&:hover": {
                bgcolor: "rgba(255,255,255,0.9)",
                transform: "translateY(-2px)",
              },
              px: 4,
              py: 1.5,
              fontWeight: 600,
            }}
          >
            Register Now
          </Button>
        </Container>
      </Box>
    </Box>
  );
};

export default Landing;
