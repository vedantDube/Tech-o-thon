const express = require("express");
const Hospital = require("../models/Hospital");
const { authorize, hospitalAccess } = require("../middleware/auth");

const router = express.Router();

// @route   GET /api/hospitals
// @desc    Get hospitals with filtering
// @access  Private
router.get("/", async (req, res) => {
  try {
    const { latitude, longitude, radius = 50, hasBloodBank } = req.query;

    let query = { isActive: true };

    if (hasBloodBank === "true") {
      query["bloodBank.hasBloodBank"] = true;
    }

    let hospitals;
    if (latitude && longitude) {
      hospitals = await Hospital.findNearby(
        [parseFloat(longitude), parseFloat(latitude)],
        parseFloat(radius) * 1000,
        query
      );
    } else {
      hospitals = await Hospital.find(query);
    }

    res.json({
      success: true,
      data: hospitals,
      count: hospitals.length,
    });
  } catch (error) {
    console.error("Get hospitals error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching hospitals",
    });
  }
});

// @route   GET /api/hospitals/:id/inventory
// @desc    Get hospital blood inventory
// @access  Private
router.get("/:id/inventory", async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.params.id);

    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: "Hospital not found",
      });
    }

    const criticalLevels = hospital.getCriticalBloodTypes();

    res.json({
      success: true,
      data: {
        currentStock: hospital.bloodBank.currentStock,
        capacity: hospital.bloodBank.capacity,
        criticalLevels: hospital.bloodBank.criticalLevels,
        criticalBloodTypes: criticalLevels,
      },
    });
  } catch (error) {
    console.error("Get inventory error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching inventory",
    });
  }
});

module.exports = router;
