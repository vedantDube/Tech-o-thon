const express = require("express");
const router = express.Router();

// Placeholder for donation routes
router.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Donations endpoint - coming soon",
    data: [],
  });
});

module.exports = router;
