const mongoose = require("mongoose");

const alertSchema = new mongoose.Schema(
  {
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hospital",
      required: true,
    },
    bloodType: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
      required: true,
    },
    urgencyLevel: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      required: true,
    },
    unitsRequired: {
      type: Number,
      required: true,
      min: 1,
    },
    currentStock: {
      type: Number,
      default: 0,
    },
    reason: {
      type: String,
      required: true,
      maxlength: 500,
    },
    patientInfo: {
      age: Number,
      condition: String,
      isEmergency: { type: Boolean, default: false },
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
      },
    },
    searchRadius: {
      type: Number,
      default: 50, // kilometers
    },
    status: {
      type: String,
      enum: [
        "active",
        "partially_fulfilled",
        "fulfilled",
        "expired",
        "cancelled",
      ],
      default: "active",
    },
    expiresAt: {
      type: Date,
      default: function () {
        // Auto-expire after 24 hours for critical, 72 hours for others
        const hours = this.urgencyLevel === "critical" ? 24 : 72;
        return new Date(Date.now() + hours * 60 * 60 * 1000);
      },
    },
    responses: [
      {
        donorId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        responseType: {
          type: String,
          enum: ["interested", "confirmed", "declined", "no_response"],
        },
        responseTime: { type: Date, default: Date.now },
        estimatedArrival: Date,
        notes: String,
      },
    ],
    notifications: {
      totalSent: { type: Number, default: 0 },
      emailsSent: { type: Number, default: 0 },
      smsSent: { type: Number, default: 0 },
      pushSent: { type: Number, default: 0 },
    },
    fulfillment: {
      unitsCollected: { type: Number, default: 0 },
      donorsResponded: { type: Number, default: 0 },
      donorsConfirmed: { type: Number, default: 0 },
      lastUpdated: { type: Date, default: Date.now },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index for geospatial queries and status filtering
alertSchema.index({ location: "2dsphere" });
alertSchema.index({ status: 1, expiresAt: 1 });
alertSchema.index({ hospitalId: 1, status: 1 });
alertSchema.index({ bloodType: 1, status: 1, urgencyLevel: 1 });

// Virtual to check if alert is expired
alertSchema.virtual("isExpired").get(function () {
  return new Date() > this.expiresAt;
});

// Virtual to calculate response rate
alertSchema.virtual("responseRate").get(function () {
  if (this.notifications.totalSent === 0) return 0;
  return (
    (this.fulfillment.donorsResponded / this.notifications.totalSent) * 100
  );
});

// Method to add donor response
alertSchema.methods.addResponse = function (
  donorId,
  responseType,
  estimatedArrival = null,
  notes = ""
) {
  const existingResponse = this.responses.find(
    (r) => r.donorId.toString() === donorId.toString()
  );

  if (existingResponse) {
    existingResponse.responseType = responseType;
    existingResponse.responseTime = new Date();
    existingResponse.estimatedArrival = estimatedArrival;
    existingResponse.notes = notes;
  } else {
    this.responses.push({
      donorId,
      responseType,
      estimatedArrival,
      notes,
    });
  }

  // Update fulfillment stats
  this.fulfillment.donorsResponded = this.responses.filter(
    (r) => r.responseType !== "no_response"
  ).length;
  this.fulfillment.donorsConfirmed = this.responses.filter(
    (r) => r.responseType === "confirmed"
  ).length;
  this.fulfillment.lastUpdated = new Date();

  // Update status based on fulfillment
  if (this.fulfillment.unitsCollected >= this.unitsRequired) {
    this.status = "fulfilled";
  } else if (this.fulfillment.unitsCollected > 0) {
    this.status = "partially_fulfilled";
  }

  return this.save();
};

// Method to update collected units
alertSchema.methods.updateCollectedUnits = function (units) {
  this.fulfillment.unitsCollected += units;
  this.fulfillment.lastUpdated = new Date();

  if (this.fulfillment.unitsCollected >= this.unitsRequired) {
    this.status = "fulfilled";
  } else if (this.fulfillment.unitsCollected > 0) {
    this.status = "partially_fulfilled";
  }

  return this.save();
};

// Static method to find active alerts by blood type and location
alertSchema.statics.findActiveByBloodTypeAndLocation = function (
  bloodType,
  coordinates,
  maxDistance = 100000
) {
  return this.find({
    bloodType,
    status: { $in: ["active", "partially_fulfilled"] },
    expiresAt: { $gt: new Date() },
    location: {
      $nearSphere: {
        $geometry: {
          type: "Point",
          coordinates: coordinates,
        },
        $maxDistance: maxDistance,
      },
    },
  }).populate("hospitalId", "name location contact");
};

// Static method to get urgent alerts
alertSchema.statics.getUrgentAlerts = function () {
  return this.find({
    urgencyLevel: { $in: ["high", "critical"] },
    status: { $in: ["active", "partially_fulfilled"] },
    expiresAt: { $gt: new Date() },
  }).populate("hospitalId", "name location contact");
};

// Middleware to auto-expire alerts
alertSchema.pre("save", function (next) {
  if (this.isExpired && this.status === "active") {
    this.status = "expired";
  }
  next();
});

module.exports = mongoose.model("Alert", alertSchema);
