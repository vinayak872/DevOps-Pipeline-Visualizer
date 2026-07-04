const Build = require("../models/Build");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { getPagination } = require("../utils/pagination");

const listBuilds = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
  const filter = {};

  if (req.query.pipelineId) {
    filter.pipelineId = req.query.pipelineId;
  }

  if (req.query.status) {
    filter.status = req.query.status;
  }

  const [builds, total] = await Promise.all([
    Build.find(filter)
      .populate("pipelineId", "name status")
      .populate("triggeredBy", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Build.countDocuments(filter)
  ]);

  res.json({
    builds,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  });
});

const getBuildById = asyncHandler(async (req, res) => {
  const build = await Build.findById(req.params.id)
    .populate("pipelineId", "name status")
    .populate("triggeredBy", "name email");

  if (!build) {
    throw new ApiError(404, "Build not found");
  }

  res.json({
    build
  });
});

const getBuildLogs = asyncHandler(async (req, res) => {
  const build = await Build.findById(req.params.id).select("logs buildNumber status pipelineId createdAt");

  if (!build) {
    throw new ApiError(404, "Build not found");
  }

  const search = req.query.q?.toLowerCase().trim();
  const stage = req.query.stage?.toLowerCase().trim();
  const level = req.query.level;

  const filteredLogs = [...build.logs]
    .filter((log) => {
      if (search && !log.message.toLowerCase().includes(search)) {
        return false;
      }

      if (
        stage &&
        ![log.stageId, log.stageLabel]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(stage))
      ) {
        return false;
      }

      if (level && log.level !== level) {
        return false;
      }

      return true;
    })
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  res.json({
    buildId: build._id,
    buildNumber: build.buildNumber,
    status: build.status,
    createdAt: build.createdAt,
    totalLogs: filteredLogs.length,
    logs: filteredLogs
  });
});

module.exports = {
  listBuilds,
  getBuildById,
  getBuildLogs
};

