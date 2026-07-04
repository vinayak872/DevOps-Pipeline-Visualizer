const express = require("express");

const { receiveGitHubActionsEvent } = require("../controllers/githubIntegrationController");
const { authenticateIntegration } = require("../middleware/integrationAuthMiddleware");
const validate = require("../middleware/validateMiddleware");
const { githubActionsEventValidation } = require("../validators/integrationValidators");

const { authenticate } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const { getConfig, upsertConfig } = require("../controllers/integrationConfigController");

const router = express.Router();

// Endpoint used by external GitHub Actions runners
router.post("/github/actions", authenticateIntegration, githubActionsEventValidation, validate, receiveGitHubActionsEvent);

// Webhook receiver (GitHub will POST here) - use raw body parser for signature verification
const { githubWebhookReceiver } = require("../controllers/githubWebhookController");
router.post("/github/webhook", express.raw({ type: "application/json" }), githubWebhookReceiver);

// OAuth and repo management
const { startOAuth, oauthCallback, listRepos, createWebhook } = require("../controllers/githubOAuthController");
router.get("/github/oauth/start", startOAuth);
router.get("/github/oauth/callback", oauthCallback);
router.get("/github/repos", authenticate, authorize("admin"), listRepos);
router.post("/github/repos/:owner/:repo/webhooks", authenticate, authorize("admin"), createWebhook);

// Admin endpoints to view and update integration settings
router.get("/config", authenticate, authorize("admin"), getConfig);
router.post("/config", authenticate, authorize("admin"), validate, upsertConfig);

module.exports = router;
