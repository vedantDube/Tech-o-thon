// Test each route import individually to find the problematic one

console.log("Testing auth routes...");
const authRoutes = require("./routes/auth");
console.log("Auth routes:", typeof authRoutes);

console.log("Testing user routes...");
const userRoutes = require("./routes/users");
console.log("User routes:", typeof userRoutes);

console.log("Testing hospital routes...");
const hospitalRoutes = require("./routes/hospitals");
console.log("Hospital routes:", typeof hospitalRoutes);

console.log("Testing donation routes...");
const donationRoutes = require("./routes/donations");
console.log("Donation routes:", typeof donationRoutes);

console.log("Testing alert routes...");
const alertRoutes = require("./routes/alerts");
console.log("Alert routes:", typeof alertRoutes);

console.log("Testing inventory routes...");
const inventoryRoutes = require("./routes/inventory");
console.log("Inventory routes:", typeof inventoryRoutes);

console.log("All route imports successful!");
