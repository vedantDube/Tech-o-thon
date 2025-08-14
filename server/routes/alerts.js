const express = require("express");
const Joi = require("joi");
const Alert = require("../models/Alert");
const Hospital = require("../models/Hospital");
const User = require("../models/User");
const { authorize, hospitalAccess } = require("../middleware/auth");
const NotificationService = require("../services/notificationService");

const router = express.Router();

// Lazy initialization of notification service
let notificationService = null;
function getNotificationService() {
  if (!notificationService) {
    notificationService = new NotificationService();
  }
  return notificationService;
}

// Validation schemas
const createAlertSchema = Joi.object({
  hospitalId: Joi.string().hex().length(24).required(),
  bloodType: Joi.string()
    .valid("A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-")
    .required(),
  urgencyLevel: Joi.string()
    .valid("low", "medium", "high", "critical")
    .required(),
  unitsRequired: Joi.number().integer().min(1).required(),
  currentStock: Joi.number().integer().min(0).default(0),
  reason: Joi.string().max(500).required(),
  patientInfo: Joi.object({
    age: Joi.number().integer().min(0).max(120),
    condition: Joi.string().max(200),
    isEmergency: Joi.boolean().default(false),
  }).optional(),
  searchRadius: Joi.number().min(1).max(200).default(50),
});

const responseSchema = Joi.object({
  responseType: Joi.string()
    .valid("interested", "confirmed", "declined")
    .required(),
  estimatedArrival: Joi.date().greater("now").optional(),
  notes: Joi.string().max(200).optional(),
});

// @route   POST /api/alerts
// @desc    Create a new blood shortage alert
// @access  Private (Hospital, Blood Bank, Admin)
router.post(
  "/",
  authorize("hospital", "bloodbank", "admin"),
  async (req, res) => {
    try {
      const { error, value } = createAlertSchema.validate(req.body);
      if (error) {
        return res.status(400).json({
          success: false,
          message: error.details[0].message,
        });
      }

      const { hospitalId } = value;

      // Verify hospital exists and user has access
      const hospital = await Hospital.findById(hospitalId);
      if (!hospital) {
        return res.status(404).json({
          success: false,
          message: "Hospital not found",
        });
      }

      // Check access rights
      if (
        req.user.role !== "admin" &&
        req.user.hospitalId &&
        req.user.hospitalId.toString() !== hospitalId
      ) {
        return res.status(403).json({
          success: false,
          message: "Access denied",
        });
      }

      // Create alert with hospital location
      const alertData = {
        ...value,
        location: hospital.location,
        createdBy: req.user._id,
      };

      const alert = new Alert(alertData);
      await alert.save();

      // Populate hospital information
      await alert.populate("hospitalId", "name location contact");

      // Find and notify eligible donors
      const eligibleDonors = await User.findNearbyDonors(
        value.bloodType,
        hospital.location.coordinates,
        value.searchRadius * 1000 // Convert km to meters
      );

      // Send notifications to eligible donors
      const notificationResult =
        await getNotificationService().sendBloodShortageAlert(
          alert,
          eligibleDonors
        );

      // Update alert with notification stats
      alert.notifications = notificationResult;
      await alert.save();

      // Emit real-time update to hospital dashboard
      const io = req.app.get("io");
      io.to(`hospital-${hospitalId}`).emit("new-alert", {
        alert: alert.toObject(),
        eligibleDonors: eligibleDonors.length,
      });

      // Emit to admin dashboard
      io.emit("urgent-alert", {
        alert: alert.toObject(),
        hospital: hospital.name,
      });

      res.status(201).json({
        success: true,
        message: "Blood shortage alert created successfully",
        data: {
          alert,
          notificationStats: notificationResult,
          eligibleDonors: eligibleDonors.length,
        },
      });
    } catch (error) {
      console.error("Create alert error:", error);
      res.status(500).json({
        success: false,
        message: "Server error while creating alert",
      });
    }
  }
);

// @route   GET /api/alerts
// @desc    Get alerts with filtering and pagination
// @access  Private
router.get("/", async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      bloodType,
      urgencyLevel,
      hospitalId,
      latitude,
      longitude,
      radius = 50,
    } = req.query;

    // Build query
    let query = {};

    // Role-based filtering
    if (req.user.role === "hospital" || req.user.role === "bloodbank") {
      if (req.user.hospitalId) {
        query.hospitalId = req.user.hospitalId;
      }
    } else if (req.user.role === "donor") {
      // Donors can only see active alerts
      query.status = { $in: ["active", "partially_fulfilled"] };
      query.expiresAt = { $gt: new Date() };
    }

    // Apply filters
    if (status) query.status = status;
    if (bloodType) query.bloodType = bloodType;
    if (urgencyLevel) query.urgencyLevel = urgencyLevel;
    if (hospitalId) query.hospitalId = hospitalId;

    // Geolocation filtering
    if (latitude && longitude) {
      query.location = {
        $nearSphere: {
          $geometry: {
            type: "Point",
            coordinates: [parseFloat(longitude), parseFloat(latitude)],
          },
          $maxDistance: parseFloat(radius) * 1000, // Convert km to meters
        },
      };
    }

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: { urgencyLevel: -1, createdAt: -1 },
      populate: [
        { path: "hospitalId", select: "name location contact" },
        { path: "createdBy", select: "firstName lastName" },
      ],
    };

    const alerts = await Alert.paginate(query, options);

    res.json({
      success: true,
      data: alerts,
    });
  } catch (error) {
    console.error("Get alerts error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching alerts",
    });
  }
});

// @route   GET /api/alerts/:id
// @desc    Get specific alert details
// @access  Private
router.get("/:id", async (req, res) => {
  try {
    const alert = await Alert.findById(req.params.id)
      .populate("hospitalId", "name location contact")
      .populate("createdBy", "firstName lastName")
      .populate("responses.donorId", "firstName lastName phone bloodType");

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: "Alert not found",
      });
    }

    // Check access rights
    if (req.user.role === "hospital" || req.user.role === "bloodbank") {
      if (
        req.user.hospitalId &&
        alert.hospitalId._id.toString() !== req.user.hospitalId.toString()
      ) {
        return res.status(403).json({
          success: false,
          message: "Access denied",
        });
      }
    }

    res.json({
      success: true,
      data: alert,
    });
  } catch (error) {
    console.error("Get alert error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching alert",
    });
  }
});

// @route   POST /api/alerts/:id/respond
// @desc    Donor response to blood shortage alert
// @access  Private (Donor only)
router.post("/:id/respond", authorize("donor"), async (req, res) => {
  try {
    const { error, value } = responseSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message,
      });
    }

    const alert = await Alert.findById(req.params.id).populate(
      "hospitalId",
      "name location contact"
    );

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: "Alert not found",
      });
    }

    // Check if alert is still active
    if (
      alert.status === "fulfilled" ||
      alert.status === "expired" ||
      alert.isExpired
    ) {
      return res.status(400).json({
        success: false,
        message: "Alert is no longer active",
      });
    }

    // Check if donor is eligible
    const donor = req.user;
    donor.checkDonationEligibility();

    if (!donor.isEligible) {
      return res.status(400).json({
        success: false,
        message: "You are not eligible to donate",
        reasons: donor.eligibilityReasons,
      });
    }

    // Check blood type compatibility
    const compatibleTypes = User.getCompatibleBloodTypes(alert.bloodType);
    if (!compatibleTypes.includes(donor.bloodType)) {
      return res.status(400).json({
        success: false,
        message: "Your blood type is not compatible for this request",
      });
    }

    // Add response
    await alert.addResponse(
      donor._id,
      value.responseType,
      value.estimatedArrival,
      value.notes
    );

    // Send notification to hospital
    const io = req.app.get("io");
    io.to(`hospital-${alert.hospitalId._id}`).emit("donor-response", {
      alertId: alert._id,
      donor: {
        id: donor._id,
        name: donor.fullName,
        bloodType: donor.bloodType,
        phone: donor.phone,
      },
      response: value.responseType,
      estimatedArrival: value.estimatedArrival,
    });

    res.json({
      success: true,
      message: "Response recorded successfully",
      data: {
        alertId: alert._id,
        response: value.responseType,
      },
    });
  } catch (error) {
    console.error("Respond to alert error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while recording response",
    });
  }
});

// @route   PUT /api/alerts/:id/status
// @desc    Update alert status (Hospital/Admin only)
// @access  Private (Hospital, Blood Bank, Admin)
router.put(
  "/:id/status",
  authorize("hospital", "bloodbank", "admin"),
  async (req, res) => {
    try {
      const { status, unitsCollected } = req.body;

      const validStatuses = [
        "active",
        "partially_fulfilled",
        "fulfilled",
        "cancelled",
      ];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid status",
        });
      }

      const alert = await Alert.findById(req.params.id);
      if (!alert) {
        return res.status(404).json({
          success: false,
          message: "Alert not found",
        });
      }

      // Check access rights
      if (
        req.user.role !== "admin" &&
        req.user.hospitalId &&
        alert.hospitalId.toString() !== req.user.hospitalId.toString()
      ) {
        return res.status(403).json({
          success: false,
          message: "Access denied",
        });
      }

      alert.status = status;
      if (unitsCollected !== undefined) {
        alert.fulfillment.unitsCollected = unitsCollected;
        alert.fulfillment.lastUpdated = new Date();
      }

      await alert.save();

      // Emit real-time update
      const io = req.app.get("io");
      io.to(`hospital-${alert.hospitalId}`).emit("alert-updated", {
        alertId: alert._id,
        status: alert.status,
        fulfillment: alert.fulfillment,
      });

      res.json({
        success: true,
        message: "Alert status updated successfully",
        data: alert,
      });
    } catch (error) {
      console.error("Update alert status error:", error);
      res.status(500).json({
        success: false,
        message: "Server error while updating alert",
      });
    }
  }
);

// @route   GET /api/alerts/urgent
// @desc    Get urgent alerts for dashboard
// @access  Private
router.get("/urgent/list", async (req, res) => {
  try {
    const urgentAlerts = await Alert.getUrgentAlerts();

    res.json({
      success: true,
      data: urgentAlerts,
    });
  } catch (error) {
    console.error("Get urgent alerts error:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching urgent alerts",
    });
  }
});

module.exports = router;
