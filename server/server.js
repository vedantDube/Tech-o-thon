const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const morgan = require("morgan");
const socketIo = require("socket.io");
const http = require("http");
require("dotenv").config();

// Import routes
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const hospitalRoutes = require("./routes/hospitals");
const donationRoutes = require("./routes/donations");
const alertRoutes = require("./routes/alerts");
const inventoryRoutes = require("./routes/inventory");

// Import middleware
const { authMiddleware } = require("./middleware/auth");
const errorHandler = require("./middleware/errorHandler");

// Import services
const NotificationService = require("./services/notificationService");
const alertService = require("./services/alertService");

// Create notification service instance
const notificationService = new NotificationService();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
  },
});

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
});

// Middleware
app.use(helmet());
app.use(limiter);
app.use(cors());
app.use(morgan("combined"));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// MongoDB connection
mongoose
  .connect(
    process.env.MONGODB_URI || "mongodb://localhost:27017/blood_donation"
  )
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => console.error("MongoDB connection error:", err));

// Socket.io for real-time notifications
io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  // Join hospital room for real-time updates
  socket.on("join-hospital", (hospitalId) => {
    socket.join(`hospital-${hospitalId}`);
    console.log(`Socket ${socket.id} joined hospital room: ${hospitalId}`);
  });

  // Join donor room for alerts
  socket.on("join-donor", (donorId) => {
    socket.join(`donor-${donorId}`);
    console.log(`Socket ${socket.id} joined donor room: ${donorId}`);
  });

  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

// Make io available to routes
app.set("io", io);

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", authMiddleware, userRoutes);
app.use("/api/hospitals", authMiddleware, hospitalRoutes);
app.use("/api/donations", authMiddleware, donationRoutes);
app.use("/api/alerts", authMiddleware, alertRoutes);
app.use("/api/inventory", authMiddleware, inventoryRoutes);

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Error handling middleware
app.use(errorHandler);

// Initialize services with io
notificationService.initialize(io);
alertService.initialize(io);

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app;
