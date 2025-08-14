import React from "react";
import { Container, Typography, Box, Card, CardContent } from "@mui/material";

const Profile = () => {
  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        Profile
      </Typography>

      <Card>
        <CardContent>
          <Box sx={{ textAlign: "center", py: 4 }}>
            <Typography variant="h6" color="text.secondary">
              👤 Profile Management Coming Soon
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              This page will allow users to manage their personal information
              and preferences.
            </Typography>
          </Box>
        </CardContent>
      </Card>
    </Container>
  );
};

export default Profile;
