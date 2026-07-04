const { body, param, query } = require("express-validator");

const stageMessage = "Stages must include unique ids, unique non-empty labels, type, order, and position coordinates";

const isValidStageArray = (stages) => {
  if (!Array.isArray(stages) || stages.length === 0) {
    return false;
  }

  const stageIds = new Set();
  const stageLabels = new Set();

  return stages.every((stage) => {
    const normalizedLabel = typeof stage?.label === "string" ? stage.label.trim().toLowerCase() : "";

    if (
      !stage ||
      typeof stage.id !== "string" ||
      !stage.id.trim() ||
      stageIds.has(stage.id) ||
      !normalizedLabel ||
      stageLabels.has(normalizedLabel) ||
      !["build", "test", "security", "deploy"].includes(stage.type) ||
      typeof stage.order !== "number" ||
      !stage.position ||
      typeof stage.position.x !== "number" ||
      typeof stage.position.y !== "number"
    ) {
      return false;
    }

    stageIds.add(stage.id);
    stageLabels.add(normalizedLabel);
    return true;
  });
};

const listPipelinesValidation = [
  query("page").optional().isInt({ min: 1 }).withMessage("Page must be a positive integer"),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("Limit must be between 1 and 100"),
  query("status")
    .optional()
    .isIn(["draft", "running", "success", "failed"])
    .withMessage("Invalid status filter"),
  query("search").optional().isString().withMessage("Search must be a string")
];

const pipelineIdValidation = [param("id").isMongoId().withMessage("Invalid pipeline id")];

const createPipelineValidation = [
  body("name").trim().notEmpty().withMessage("Pipeline name is required").isLength({ max: 120 }),
  body("description").optional().isString().withMessage("Description must be a string"),
  body("stages").custom(isValidStageArray).withMessage(stageMessage)
];

const updatePipelineValidation = [
  body("name").optional().trim().notEmpty().withMessage("Pipeline name cannot be empty").isLength({ max: 120 }),
  body("description").optional().isString().withMessage("Description must be a string"),
  body("stages").optional().custom(isValidStageArray).withMessage(stageMessage)
];

const executePipelineValidation = [
  body("simulateFailureStage")
    .optional()
    .isString()
    .withMessage("simulateFailureStage must be a stage id or stage type")
];

module.exports = {
  listPipelinesValidation,
  pipelineIdValidation,
  createPipelineValidation,
  updatePipelineValidation,
  executePipelineValidation
};
