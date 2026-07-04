const express = require("express");

const { getBuildById, getBuildLogs, listBuilds } = require("../controllers/buildController");
const { authenticate } = require("../middleware/authMiddleware");
const validate = require("../middleware/validateMiddleware");
const { buildIdValidation, listBuildsValidation, logsQueryValidation } = require("../validators/buildValidators");

const router = express.Router();

router.use(authenticate);

router.get("/", listBuildsValidation, validate, listBuilds);
router.get("/:id", buildIdValidation, validate, getBuildById);
router.get("/:id/logs", [...buildIdValidation, ...logsQueryValidation], validate, getBuildLogs);

module.exports = router;

