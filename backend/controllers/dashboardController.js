const Build = require("../models/Build");
const Pipeline = require("../models/Pipeline");
const asyncHandler = require("../utils/asyncHandler");

const getDashboardOverview = asyncHandler(async (_req, res) => {
  const [
    totalPipelines,
    runningPipelines,
    successfulPipelines,
    failedPipelines,
    totalBuilds,
    recentBuilds
  ] = await Promise.all([
    Pipeline.countDocuments(),
    Pipeline.countDocuments({ status: "running" }),
    Pipeline.countDocuments({ status: "success" }),
    Pipeline.countDocuments({ status: "failed" }),
    Build.countDocuments(),
    Build.find()
      .populate("pipelineId", "name")
      .populate("triggeredBy", "name")
      .sort({ createdAt: -1 })
      .limit(8)
  ]);

  const recentActivities = recentBuilds.map((build) => ({
    id: build._id,
    buildNumber: build.buildNumber,
    status: build.status,
    pipelineName: build.pipelineId?.name || "Unknown pipeline",
    actor: build.triggeredBy?.name || "System",
    createdAt: build.createdAt,
    message:
      build.status === "success"
        ? `Build #${build.buildNumber} completed successfully`
        : build.status === "failed"
          ? `Build #${build.buildNumber} failed during execution`
          : `Build #${build.buildNumber} is in progress`
  }));

  res.json({
    stats: {
      totalPipelines,
      runningPipelines,
      successfulPipelines,
      failedPipelines,
      totalBuilds
    },
    recentActivities
  });
});

module.exports = {
  getDashboardOverview
};

