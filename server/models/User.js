const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
    },
    role: {
      type: String,
      enum: ["donor", "hospital", "bloodbank", "admin"],
      default: "donor",
    },
    bloodType: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
      required: function () {
        return this.role === "donor";
      },
    },
    dateOfBirth: {
      type: Date,
      required: function () {
        return this.role === "donor";
      },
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
      address: {
        street: String,
        city: String,
        state: String,
        zipCode: String,
        country: { type: String, default: "India" },
      },
    },
    donationHistory: [
      {
        date: { type: Date, default: Date.now },
        hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital" },
        bloodType: String,
        units: { type: Number, default: 1 },
        status: {
          type: String,
          enum: ["completed", "cancelled"],
          default: "completed",
        },
      },
    ],
    lastDonationDate: {
      type: Date,
    },
    isEligible: {
      type: Boolean,
      default: true,
    },
    eligibilityReasons: [String],
    preferences: {
      emailNotifications: { type: Boolean, default: true },
      smsNotifications: { type: Boolean, default: true },
      pushNotifications: { type: Boolean, default: true },
      maxTravelDistance: { type: Number, default: 50 }, // in kilometers
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    verificationStatus: {
      email: { type: Boolean, default: false },
      phone: { type: Boolean, default: false },
      identity: { type: Boolean, default: false },
    },
  },
  {
    timestamps: true,
  }
);

// Index for geospatial queries
userSchema.index({ location: "2dsphere" });

// Virtual for full name
userSchema.virtual("fullName").get(function () {
  return `${this.firstName} ${this.lastName}`;
});

// Check if user is eligible to donate
userSchema.methods.checkDonationEligibility = function () {
  const now = new Date();
  const lastDonation = this.lastDonationDate;

  // Basic eligibility checks
  const reasons = [];

  if (!this.isActive) {
    reasons.push("Account is inactive");
  }

  if (!this.verificationStatus.identity) {
    reasons.push("Identity not verified");
  }

  // Age check (18-65 years)
  const age = Math.floor(
    (now - this.dateOfBirth) / (365.25 * 24 * 60 * 60 * 1000)
  );
  if (age < 18 || age > 65) {
    reasons.push("Age must be between 18 and 65 years");
  }

  // Last donation check (minimum 3 months gap)
  if (lastDonation) {
    const monthsSinceLastDonation =
      (now - lastDonation) / (30 * 24 * 60 * 60 * 1000);
    if (monthsSinceLastDonation < 3) {
      reasons.push("Must wait 3 months between donations");
    }
  }

  this.eligibilityReasons = reasons;
  this.isEligible = reasons.length === 0;

  return this.isEligible;
};

// Hash password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();

  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Find donors by blood type and location
userSchema.statics.findNearbyDonors = function (
  bloodType,
  coordinates,
  maxDistance = 50000
) {
  const compatibleBloodTypes = this.getCompatibleBloodTypes(bloodType);

  return this.find({
    role: "donor",
    bloodType: { $in: compatibleBloodTypes },
    isEligible: true,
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
  });
};

// Get compatible blood types for donation
userSchema.statics.getCompatibleBloodTypes = function (requiredBloodType) {
  const compatibility = {
    "A+": ["A+", "A-", "O+", "O-"],
    "A-": ["A-", "O-"],
    "B+": ["B+", "B-", "O+", "O-"],
    "B-": ["B-", "O-"],
    "AB+": ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
    "AB-": ["A-", "B-", "AB-", "O-"],
    "O+": ["O+", "O-"],
    "O-": ["O-"],
  };

  return compatibility[requiredBloodType] || [];
};

module.exports = mongoose.model("User", userSchema);
