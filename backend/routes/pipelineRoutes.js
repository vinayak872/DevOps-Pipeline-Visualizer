const express = require("express");

const {
  createPipeline,
  deletePipeline,
  executePipeline,
  getPipelineBuilds,
  getPipelineById,
  listPipelines,
  updatePipeline
} = require("../controllers/pipelineController");
const { authenticate } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const validate = require("../middleware/validateMiddleware");
const {
  createPipelineValidation,
  executePipelineValidation,
  listPipelinesValidation,
  pipelineIdValidation,
  updatePipelineValidation
} = require("../validators/pipelineValidators");

const router = express.Router();

router.use(authenticate);

router.get("/", listPipelinesValidation, validate, listPipelines);
router.post("/", authorize("admin"), createPipelineValidation, validate, createPipeline);
router.get("/:id", pipelineIdValidation, validate, getPipelineById);
router.patch(
  "/:id",
  authorize("admin"),
  [...pipelineIdValidation, ...updatePipelineValidation],
  validate,
  updatePipeline
);
router.delete("/:id", authorize("admin"), pipelineIdValidation, validate, deletePipeline);
router.post(
  "/:id/execute",
  authorize("admin"),
  [...pipelineIdValidation, ...executePipelineValidation],
  validate,
  executePipeline
);
router.get("/:id/builds", pipelineIdValidation, validate, getPipelineBuilds);

module.exports = router;

