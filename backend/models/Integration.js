const mongoose = require("mongoose");

const IntegrationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, default: "github-actions" },
    token: { type: String, required: true },
    pipelineId: { type: mongoose.Schema.Types.ObjectId, ref: "Pipeline", required: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: false },
    // GitHub OAuth and webhook fields
    githubAccessToken: { type: String, required: false },
    githubConnectedAt: { type: Date, required: false },
    githubRepo: { type: String, required: false },
    githubWebhookId: { type: Number, required: false },
    githubWebhookSecret: { type: String, required: false }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Integration", IntegrationSchema);
