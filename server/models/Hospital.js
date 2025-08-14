const mongoose = require("mongoose");

const hospitalSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    registrationNumber: {
      type: String,
      required: true,
      unique: true,
    },
    type: {
      type: String,
      enum: ["government", "private", "charitable"],
      required: true,
    },
    level: {
      type: String,
      enum: ["primary", "secondary", "tertiary"],
      required: true,
    },
    contact: {
      email: {
        type: String,
        required: true,
        lowercase: true,
      },
      phone: {
        type: String,
        required: true,
      },
      emergencyPhone: String,
      website: String,
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        index: "2dsphere",
        required: true,
      },
      address: {
        street: { type: String, required: true },
        city: { type: String, required: true },
        state: { type: String, required: true },
        zipCode: { type: String, required: true },
        country: { type: String, default: "India" },
      },
    },
    bloodBank: {
      hasBloodBank: { type: Boolean, default: false },
      capacity: {
        "A+": { type: Number, default: 0 },
        "A-": { type: Number, default: 0 },
        "B+": { type: Number, default: 0 },
        "B-": { type: Number, default: 0 },
        "AB+": { type: Number, default: 0 },
        "AB-": { type: Number, default: 0 },
        "O+": { type: Number, default: 0 },
        "O-": { type: Number, default: 0 },
      },
      currentStock: {
        "A+": { type: Number, default: 0 },
        "A-": { type: Number, default: 0 },
        "B+": { type: Number, default: 0 },
        "B-": { type: Number, default: 0 },
        "AB+": { type: Number, default: 0 },
        "AB-": { type: Number, default: 0 },
        "O+": { type: Number, default: 0 },
        "O-": { type: Number, default: 0 },
      },
      criticalLevels: {
        "A+": { type: Number, default: 5 },
        "A-": { type: Number, default: 3 },
        "B+": { type: Number, default: 5 },
        "B-": { type: Number, default: 3 },
        "AB+": { type: Number, default: 2 },
        "AB-": { type: Number, default: 2 },
        "O+": { type: Number, default: 10 },
        "O-": { type: Number, default: 8 },
      },
    },
    services: {
      emergencyServices: { type: Boolean, default: false },
      bloodDonationCenter: { type: Boolean, default: false },
      bloodTesting: { type: Boolean, default: false },
      plasmaDonation: { type: Boolean, default: false },
    },
    operatingHours: {
      monday: { open: String, close: String, is24Hours: Boolean },
      tuesday: { open: String, close: String, is24Hours: Boolean },
      wednesday: { open: String, close: String, is24Hours: Boolean },
      thursday: { open: String, close: String, is24Hours: Boolean },
      friday: { open: String, close: String, is24Hours: Boolean },
      saturday: { open: String, close: String, is24Hours: Boolean },
      sunday: { open: String, close: String, is24Hours: Boolean },
    },
    verification: {
      isVerified: { type: Boolean, default: false },
      verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      verificationDate: Date,
      documents: [
        {
          type: String,
          url: String,
          uploadDate: { type: Date, default: Date.now },
        },
      ],
    },
    ratings: {
      average: { type: Number, default: 0 },
      totalReviews: { type: Number, default: 0 },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index for geospatial queries
hospitalSchema.index({ location: "2dsphere" });

// Method to check critical blood levels
hospitalSchema.methods.getCriticalBloodTypes = function () {
  const critical = [];
  const bloodTypes = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

  for (const bloodType of bloodTypes) {
    if (
      this.bloodBank.currentStock[bloodType] <=
      this.bloodBank.criticalLevels[bloodType]
    ) {
      critical.push({
        bloodType,
        currentStock: this.bloodBank.currentStock[bloodType],
        criticalLevel: this.bloodBank.criticalLevels[bloodType],
        urgency:
          this.bloodBank.currentStock[bloodType] === 0 ? "critical" : "low",
      });
    }
  }

  return critical;
};

// Method to update blood stock
hospitalSchema.methods.updateBloodStock = function (
  bloodType,
  quantity,
  operation = "add"
) {
  if (operation === "add") {
    this.bloodBank.currentStock[bloodType] += quantity;
  } else if (operation === "subtract") {
    this.bloodBank.currentStock[bloodType] = Math.max(
      0,
      this.bloodBank.currentStock[bloodType] - quantity
    );
  } else if (operation === "set") {
    this.bloodBank.currentStock[bloodType] = Math.max(0, quantity);
  }

  return this.save();
};

// Static method to find nearby hospitals
hospitalSchema.statics.findNearby = function (
  coordinates,
  maxDistance = 50000,
  filters = {}
) {
  const query = {
    isActive: true,
    location: {
      $nearSphere: {
        $geometry: {
          type: "Point",
          coordinates: coordinates,
        },
        $maxDistance: maxDistance,
      },
    },
    ...filters,
  };

  return this.find(query);
};

// Method to check if hospital is currently open
hospitalSchema.methods.isCurrentlyOpen = function () {
  const now = new Date();
  const day = now.toLocaleLowerCase().substring(0, 3);
  const currentTime = now.toTimeString().substring(0, 5);

  const todayHours = this.operatingHours[day + "day"];
  if (!todayHours) return false;

  if (todayHours.is24Hours) return true;

  return currentTime >= todayHours.open && currentTime <= todayHours.close;
};

module.exports = mongoose.model("Hospital", hospitalSchema);
