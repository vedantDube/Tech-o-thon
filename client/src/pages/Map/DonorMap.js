import React from "react";
import { Container, Typography, Box, Card, CardContent } from "@mui/material";

const DonorMap = () => {
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Hospital Map
      </Typography>

      <Card>
        <CardContent>
          <Box sx={{ textAlign: "center", py: 4 }}>
            <Typography variant="h6" color="text.secondary">
              🗺️ Interactive Hospital Map Coming Soon
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              This page will show nearby hospitals with blood banks on an
              interactive map.
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
};

export default DonorMap;
