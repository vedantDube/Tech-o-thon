const jwt = require("jsonwebtoken");
const User = require("../models/User");

const authMiddleware = async (req, res, next) => {
  try {
    const token = req.header("Authorization")?.replace("Bearer ", "");

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Access token is required",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Account is deactivated",
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Auth middleware error:", error);
    return res.status(401).json({
      success: false,
      message: "Invalid token",
    });
  }
};

// Role-based access control middleware
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Access denied",
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required roles: ${roles.join(", ")}`,
      });
    }

    next();
  };
};

// Hospital access middleware
const hospitalAccess = async (req, res, next) => {
  try {
    if (req.user.role === "admin") {
      return next(); // Admins have access to all hospitals
    }

    if (req.user.role !== "hospital" && req.user.role !== "bloodbank") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Hospital access required",
      });
    }

    // Check if user belongs to the hospital being accessed
    const hospitalId = req.params.hospitalId || req.body.hospitalId;
    if (
      hospitalId &&
      req.user.hospitalId &&
      req.user.hospitalId.toString() !== hospitalId
    ) {
      return res.status(403).json({
        success: false,
        message: "Access denied. Can only access own hospital data",
      });
    }

    next();
  } catch (error) {
    console.error("Hospital access middleware error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error in access control",
    });
  }
};

module.exports = {
  authMiddleware,
  authorize,
  hospitalAccess,
};
