const crypto = require("crypto");
const asyncHandler = require("../utils/asyncHandler");
const Integration = require("../models/Integration");
const { ingestGitHubActionsEvent } = require("../services/githubActionsIngestionService");
const ApiError = require("../utils/ApiError");

const verifySignature = (secret, payloadRaw, signatureHeader) => {
  if (!secret) return false;
  const hmac = crypto.createHmac("sha256", secret);
  hmac.update(payloadRaw);
  const expected = `sha256=${hmac.digest("hex")}`;

  try {
    const a = Buffer.from(expected);
    const b = Buffer.from(signatureHeader || "");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch (_err) {
    return false;
  }
};

const githubWebhookReceiver = asyncHandler(async (req, res) => {
  const payloadRaw = req.body; // raw Buffer from express.raw
  const event = req.get("x-github-event");
  const signature = req.get("x-hub-signature-256");

  const config = await Integration.findOne({ name: "github-actions" }).lean();

  if (!config) {
    throw new ApiError(503, "Integration not configured");
  }

  const secret = config.githubWebhookSecret;

  if (!verifySignature(secret, payloadRaw, signature)) {
    throw new ApiError(401, "Invalid webhook signature");
  }

  let payload;
  try {
    payload = JSON.parse(payloadRaw.toString());
  } catch (err) {
    throw new ApiError(400, "Invalid JSON payload");
  }

  // Map common GitHub Actions webhook events to the ingestion payload shape
  const buildPayload = {
    pipelineId: config.pipelineId ? config.pipelineId.toString() : undefined,
    runId: payload.workflow_run?.id || payload.workflow_job?.run_id || `${Date.now()}`,
    runNumber: payload.workflow_run?.run_number || null,
    repository: payload.repository?.full_name || undefined,
    workflow: payload.workflow_run?.name || payload.workflow_job?.workflow_name || undefined,
    branch: payload.workflow_run?.head_branch || undefined,
    commitSha: payload.workflow_run?.head_sha || payload.workflow_job?.head_sha || undefined,
    actor: payload.sender?.login || undefined,
    runUrl: payload.workflow_run?.html_url || undefined
  };

  if (event === "workflow_job") {
    const job = payload.workflow_job;
    const statusMap = {
      queued: "queued",
      in_progress: "running",
      completed: job.conclusion === "success" ? "success" : "failed"
    };

    const status = statusMap[job.status] || "running";

    const stagePayload = {
      ...buildPayload,
      stageLabel: job.name,
      stageId: null,
      status,
      startedAt: job.started_at || undefined,
      completedAt: job.completed_at || undefined,
      message: job.steps ? `Job ${job.name} ${status}` : `Job ${job.name} ${status}`
    };

    await ingestGitHubActionsEvent(stagePayload);
  } else if (event === "workflow_run") {
    const run = payload.workflow_run;

    const status = run.status === "completed" ? (run.conclusion === "success" ? "success" : "failed") : run.status;

    const runPayload = {
      ...buildPayload,
      status,
      startedAt: run.created_at || undefined,
      completedAt: run.updated_at || undefined,
      message: `Workflow ${run.status}`
    };

    await ingestGitHubActionsEvent(runPayload);
  } else {
    // ignore other events
    res.status(204).end();
    return;
  }

  res.json({ message: "Webhook processed" });
});

module.exports = {
  githubWebhookReceiver
};
