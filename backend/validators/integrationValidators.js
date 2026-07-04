const { body } = require("express-validator");

const githubActionsEventValidation = [
  body("pipelineId").isMongoId().withMessage("pipelineId must be a valid pipeline id"),
  body("runId")
    .trim()
    .notEmpty()
    .withMessage("runId is required")
    .isLength({ max: 120 })
    .withMessage("runId must be 120 characters or fewer"),
  body("runNumber").optional().isInt({ min: 1 }).withMessage("runNumber must be a positive integer"),
  body("status")
    .trim()
    .isIn(["queued", "running", "success", "failed"])
    .withMessage("status must be queued, running, success, or failed"),
  body("stageId").optional().isString().withMessage("stageId must be a string"),
  body("stageLabel").optional().isString().withMessage("stageLabel must be a string"),
  body("repository").optional().isString().withMessage("repository must be a string"),
  body("workflow").optional().isString().withMessage("workflow must be a string"),
  body("branch").optional().isString().withMessage("branch must be a string"),
  body("commitSha").optional().isString().withMessage("commitSha must be a string"),
  body("actor").optional().isString().withMessage("actor must be a string"),
  body("runUrl").optional().isString().withMessage("runUrl must be a string"),
  body("message").optional().isString().withMessage("message must be a string"),
  body("level")
    .optional()
    .isIn(["info", "warn", "error", "success"])
    .withMessage("level must be info, warn, error, or success"),
  body("startedAt").optional().isISO8601().withMessage("startedAt must be a valid ISO 8601 date"),
  body("completedAt").optional().isISO8601().withMessage("completedAt must be a valid ISO 8601 date"),
  body().custom((payload) => {
    if (!payload.stageId && !payload.stageLabel) {
      return true;
    }

    if (payload.status === "queued") {
      throw new Error("Stage updates cannot use queued status");
    }

    return true;
  })
];

module.exports = {
  githubActionsEventValidation
};
