const express = require("express");

const { getProfile, login, register } = require("../controllers/authController");
const { authenticate } = require("../middleware/authMiddleware");
const validate = require("../middleware/validateMiddleware");
const { loginValidation, registerValidation } = require("../validators/authValidators");

const router = express.Router();

router.post("/register", registerValidation, validate, register);
router.post("/login", loginValidation, validate, login);
router.get("/me", authenticate, getProfile);

module.exports = router;

