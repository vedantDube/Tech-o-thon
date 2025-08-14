import React, { useState, useEffect } from "react";
import {
  Container,
  Grid,
  Card,
  CardContent,
  Typography,
  Box,
  Button,
  Alert,
  Chip,
  CircularProgress,
} from "@mui/material";
import {
  Bloodtype,
  LocalHospital,
  Notifications,
  TrendingUp,
  Emergency,
} from "@mui/icons-material";
import { useAuth } from "../../contexts/AuthContext";
import { useSocket } from "../../contexts/SocketContext";
import axios from "axios";

const Dashboard = () => {
  const { user } = useAuth();
  const { connected } = useSocket();
  const [stats, setStats] = useState({
    activeAlerts: 0,
    totalDonations: 0,
    nearbyHospitals: 0,
    eligibilityStatus: true,
  });
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // Fetch different data based on user role
        if (user.role === "donor") {
          const alertsResponse = await axios.get(
            "/alerts?status=active&limit=5"
          );
          setRecentAlerts(alertsResponse.data.data.docs || []);

          setStats((prev) => ({
            ...prev,
            activeAlerts: alertsResponse.data.data.totalDocs || 0,
            totalDonations: user.donationHistory?.length || 0,
            eligibilityStatus: user.isEligible,
          }));
        } else if (user.role === "hospital" || user.role === "bloodbank") {
          const hospitalAlertsResponse = await axios.get(
            `/alerts?hospitalId=${user.hospitalId}&limit=5`
          );
          setRecentAlerts(hospitalAlertsResponse.data.data.docs || []);

          setStats((prev) => ({
            ...prev,
            activeAlerts: hospitalAlertsResponse.data.data.totalDocs || 0,
          }));
        } else if (user.role === "admin") {
          const urgentAlertsResponse = await axios.get("/alerts/urgent/list");
          setRecentAlerts(urgentAlertsResponse.data.data || []);

          setStats((prev) => ({
            ...prev,
            activeAlerts: urgentAlertsResponse.data.data.length || 0,
          }));
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  const getRoleDisplay = (role) => {
    const roleMap = {
      donor: "Blood Donor",
      hospital: "Hospital Staff",
      bloodbank: "Blood Bank Staff",
      admin: "System Administrator",
    };
    return roleMap[role] || role;
  };

  const getUrgencyColor = (urgency) => {
    const colors = {
      critical: "error",
      high: "warning",
      medium: "info",
      low: "success",
    };
    return colors[urgency] || "default";
  };

  if (loading) {
    return (
      <Container maxWidth="lg" sx={{ mt: 4, mb: 4, textAlign: "center" }}>
        <CircularProgress />
        <Typography variant="h6" sx={{ mt: 2 }}>
          Loading dashboard...
        </Typography>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ mt: 4, mb: 4 }}>
      {/* Welcome Section */}
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          {getGreeting()}, {user.firstName}! 👋
        </Typography>
        <Typography variant="subtitle1" color="text.secondary">
          {getRoleDisplay(user.role)} •{" "}
          {connected ? "🟢 Connected" : "🔴 Disconnected"}
        </Typography>
      </Box>

      {/* Connection Status Alert */}
      {!connected && (
        <Alert severity="warning" sx={{ mb: 3 }}>
          Real-time notifications are currently unavailable. Please check your
          connection.
        </Alert>
      )}

      {/* Role-specific alerts */}
      {user.role === "donor" && !user.isEligible && (
        <Alert severity="info" sx={{ mb: 3 }}>
          You are currently not eligible to donate. Reasons:{" "}
          {user.eligibilityReasons?.join(", ") || "Please check your profile."}
        </Alert>
      )}

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                <Notifications color="primary" sx={{ mr: 1 }} />
                <Typography color="text.secondary" gutterBottom>
                  Active Alerts
                </Typography>
              </Box>
              <Typography variant="h4" component="div">
                {stats.activeAlerts}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {user.role === "donor" && (
          <>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                    <Bloodtype color="primary" sx={{ mr: 1 }} />
                    <Typography color="text.secondary" gutterBottom>
                      Total Donations
                    </Typography>
                  </Box>
                  <Typography variant="h4" component="div">
                    {stats.totalDonations}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                    <TrendingUp color="primary" sx={{ mr: 1 }} />
                    <Typography color="text.secondary" gutterBottom>
                      Eligibility
                    </Typography>
                  </Box>
                  <Typography
                    variant="h6"
                    component="div"
                    color={
                      stats.eligibilityStatus ? "success.main" : "error.main"
                    }
                  >
                    {stats.eligibilityStatus ? "Eligible" : "Not Eligible"}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                    <LocalHospital color="primary" sx={{ mr: 1 }} />
                    <Typography color="text.secondary" gutterBottom>
                      Blood Type
                    </Typography>
                  </Box>
                  <Typography variant="h5" component="div">
                    <span className="blood-type-badge">{user.bloodType}</span>
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </>
        )}
      </Grid>

      {/* Recent Alerts */}
      <Card>
        <CardContent>
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 3,
            }}
          >
            <Typography variant="h6" component="h2">
              {user.role === "donor"
                ? "Active Blood Alerts Near You"
                : "Recent Alerts"}
            </Typography>
            <Button variant="outlined" size="small" href="/alerts">
              View All
            </Button>
          </Box>

          {recentAlerts.length === 0 ? (
            <Typography color="text.secondary" textAlign="center" py={4}>
              No recent alerts found.
            </Typography>
          ) : (
            <Grid container spacing={2}>
              {recentAlerts.map((alert, index) => (
                <Grid item xs={12} md={6} key={alert._id || index}>
                  <Card variant="outlined" className="hover-card">
                    <CardContent>
                      <Box
                        sx={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "start",
                          mb: 2,
                        }}
                      >
                        <Box>
                          <Typography variant="h6" component="h3">
                            {alert.hospitalId?.name || "Hospital"}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {alert.hospitalId?.location?.address?.city ||
                              "Location"}
                          </Typography>
                        </Box>
                        <Chip
                          label={alert.urgencyLevel?.toUpperCase() || "URGENT"}
                          color={getUrgencyColor(alert.urgencyLevel)}
                          size="small"
                          className={`urgency-${alert.urgencyLevel}`}
                        />
                      </Box>

                      <Box
                        sx={{ display: "flex", alignItems: "center", mb: 2 }}
                      >
                        <Emergency color="error" sx={{ mr: 1, fontSize: 20 }} />
                        <Typography variant="body1">
                          <strong>{alert.bloodType}</strong> blood needed
                        </Typography>
                      </Box>

                      <Typography
                        variant="body2"
                        color="text.secondary"
                        paragraph
                      >
                        Units required: {alert.unitsRequired}
                      </Typography>

                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ mb: 2 }}
                      >
                        {alert.reason}
                      </Typography>

                      {user.role === "donor" && (
                        <Button
                          variant="contained"
                          color="primary"
                          size="small"
                          fullWidth
                          href={`/alerts/${alert._id}`}
                        >
                          Respond to Alert
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Box sx={{ mt: 4, textAlign: "center" }}>
        <Typography variant="h6" gutterBottom>
          Quick Actions
        </Typography>
        <Box
          sx={{
            display: "flex",
            gap: 2,
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          {user.role === "donor" && (
            <>
              <Button variant="outlined" href="/alerts">
                View All Alerts
              </Button>
              <Button variant="outlined" href="/map">
                Find Nearby Hospitals
              </Button>
              <Button variant="outlined" href="/profile">
                Update Profile
              </Button>
            </>
          )}

          {(user.role === "hospital" || user.role === "bloodbank") && (
            <>
              <Button
                variant="contained"
                color="primary"
                href="/hospital/create-alert"
              >
                Create Blood Alert
              </Button>
              <Button variant="outlined" href="/hospital/inventory">
                Manage Inventory
              </Button>
              <Button variant="outlined" href="/hospital/alerts">
                View My Alerts
              </Button>
            </>
          )}

          {user.role === "admin" && (
            <>
              <Button variant="outlined" href="/admin/hospitals">
                Manage Hospitals
              </Button>
              <Button variant="outlined" href="/admin/users">
                Manage Users
              </Button>
              <Button variant="outlined" href="/admin/reports">
                View Reports
              </Button>
            </>
          )}
        </Box>
      </Box>
    </Container>
  );
};

export default Dashboard;
