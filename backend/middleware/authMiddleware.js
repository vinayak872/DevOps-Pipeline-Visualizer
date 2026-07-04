const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { verifyToken } = require("../services/tokenService");

const authenticate = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    throw new ApiError(401, "Authentication required");
  }

  const token = header.replace("Bearer ", "").trim();
  const payload = verifyToken(token);
  const user = await User.findById(payload.id).select("-password");

  if (!user) {
    throw new ApiError(401, "User no longer exists");
  }

  req.user = {
    id: user._id.toString(),
    email: user.email,
    role: user.role,
    name: user.name
  };

  next();
});

module.exports = {
  authenticate
};

