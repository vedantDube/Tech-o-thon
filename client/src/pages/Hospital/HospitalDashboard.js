import React from "react";
import { Container, Typography, Box, Card, CardContent } from "@mui/material";

const HospitalDashboard = () => {
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Hospital Dashboard
      </Typography>

      <Card>
        <CardContent>
          <Box sx={{ textAlign: "center", py: 4 }}>
            <Typography variant="h6" color="text.secondary">
              🏥 Hospital Management Dashboard Coming Soon
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              This page will allow hospitals to create alerts, manage inventory,
              and track donor responses.
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
};

export default HospitalDashboard;
