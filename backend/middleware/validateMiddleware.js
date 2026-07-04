const { validationResult } = require("express-validator");

const ApiError = require("../utils/ApiError");

const validate = (req, _res, next) => {
  const errors = validationResult(req);

  if (errors.isEmpty()) {
    next();
    return;
  }

  next(new ApiError(400, "Validation failed", errors.array()));
};

module.exports = validate;

