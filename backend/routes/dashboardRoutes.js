const express = require("express");

const { getDashboardOverview } = require("../controllers/dashboardController");
const { authenticate } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/overview", authenticate, getDashboardOverview);

module.exports = router;

