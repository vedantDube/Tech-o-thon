const express = require("express");
const User = require("../models/User");
const { authorize } = require("../middleware/auth");

const router = express.Router();

// @route   GET /api/users/profile
// @desc    Get current user profile
// @access  Private
router.get("/profile", async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error("Get profile error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching profile",
    });
  }
});

// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
router.put("/profile", async (req, res) => {
  try {
    const updates = req.body;
    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    }).select("-password");

    res.json({
      success: true,
      message: "Profile updated successfully",
      data: user,
    });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while updating profile",
    });
  }
});

// @route   GET /api/users/donors/nearby
// @desc    Find nearby donors for blood type
// @access  Private (Hospital, Blood Bank, Admin)
router.get(
  "/donors/nearby",
  authorize("hospital", "bloodbank", "admin"),
  async (req, res) => {
    try {
      const { bloodType, latitude, longitude, radius = 50 } = req.query;

      if (!bloodType || !latitude || !longitude) {
        return res.status(400).json({
          success: false,
          message: "Blood type, latitude, and longitude are required",
        });
      }

      const donors = await User.findNearbyDonors(
        bloodType,
        [parseFloat(longitude), parseFloat(latitude)],
        parseFloat(radius) * 1000
      );

      res.json({
        success: true,
        data: donors,
        count: donors.length,
      });
    } catch (error) {
      console.error("Find nearby donors error:", error);
      res.status(500).json({
        success: false,
        message: "Server error while finding donors",
      });
    }
  }
);

module.exports = router;
