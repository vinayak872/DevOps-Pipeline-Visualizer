const asyncHandler = require("../utils/asyncHandler");
const { ingestGitHubActionsEvent } = require("../services/githubActionsIngestionService");

const receiveGitHubActionsEvent = asyncHandler(async (req, res) => {
  const { build, pipeline } = await ingestGitHubActionsEvent(req.body);

  res.status(202).json({
    message: "GitHub Actions event processed",
    pipelineId: pipeline._id,
    buildId: build._id,
    buildNumber: build.buildNumber,
    status: build.status
  });
});

module.exports = {
  receiveGitHubActionsEvent
};
