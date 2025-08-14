const express = require("express");
const router = express.Router();

// Placeholder for inventory routes
router.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Inventory endpoint - coming soon",
    data: [],
  });
});

module.exports = router;
