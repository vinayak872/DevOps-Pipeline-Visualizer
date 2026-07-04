const ApiError = require("../utils/ApiError");

const authorize = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    next(new ApiError(403, "You do not have permission to perform this action"));
    return;
  }

  next();
};

module.exports = {
  authorize
};

