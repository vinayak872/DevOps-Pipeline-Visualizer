const express = require("express");

const { getAnalyticsOverview } = require("../controllers/analyticsController");
const { authenticate } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/overview", authenticate, getAnalyticsOverview);

module.exports = router;

