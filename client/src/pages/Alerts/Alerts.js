import React from "react";
import { Container, Typography, Box, Card, CardContent } from "@mui/material";

const Alerts = () => {
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Blood Alerts
      </Typography>

      <Card>
        <CardContent>
          <Box sx={{ textAlign: "center", py: 4 }}>
            <Typography variant="h6" color="text.secondary">
              🚧 Blood Alerts Page Coming Soon
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              This page will show real-time blood shortage alerts and allow
              donors to respond.
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
};

export default Alerts;
