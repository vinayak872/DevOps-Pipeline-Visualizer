const { param, query } = require("express-validator");

const listBuildsValidation = [
  query("pipelineId").optional().isMongoId().withMessage("pipelineId must be a valid MongoDB id"),
  query("status")
    .optional()
    .isIn(["queued", "running", "success", "failed"])
    .withMessage("Invalid build status"),
  query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer"),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("Limit must be between 1 and 100")
];

const buildIdValidation = [param("id").isMongoId().withMessage("Invalid build id")];

const logsQueryValidation = [
  query("q").optional().isString().withMessage("q must be a string"),
  query("stage").optional().isString().withMessage("stage must be a string"),
  query("level")
    .optional()
    .isIn(["info", "warn", "error", "success"])
    .withMessage("Invalid log level")
];

module.exports = {
  listBuildsValidation,
  buildIdValidation,
  logsQueryValidation
};

