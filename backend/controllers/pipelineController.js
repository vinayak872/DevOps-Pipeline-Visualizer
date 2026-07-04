const Build = require("../models/Build");
const Pipeline = require("../models/Pipeline");
const { simulatePipelineExecution } = require("../services/pipelineExecutionService");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { getPagination } = require("../utils/pagination");

const normalizeStages = (stages) =>
  [...stages]
    .sort((a, b) => a.order - b.order)
    .map((stage, index) => ({
      id: stage.id,
      label: stage.label,
      type: stage.type,
      order: index + 1,
      dependencies: Array.isArray(stage.dependencies) ? stage.dependencies : [],
      position: {
        x: Number(stage.position?.x || 0),
        y: Number(stage.position?.y || 0)
      },
      status: "pending"
    }));

const listPipelines = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
  const { status, search } = req.query;

  const filter = {};

  if (status) {
    filter.status = status;
  }

  if (search) {
    filter.name = { $regex: search, $options: "i" };
  }

  const [pipelines, total] = await Promise.all([
    Pipeline.find(filter)
      .populate("createdBy", "name email role")
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit),
    Pipeline.countDocuments(filter)
  ]);

  res.json({
    pipelines,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  });
});

const getPipelineById = asyncHandler(async (req, res) => {
  const pipeline = await Pipeline.findById(req.params.id).populate("createdBy", "name email role");

  if (!pipeline) {
    throw new ApiError(404, "Pipeline not found");
  }

  const latestBuild = await Build.findOne({ pipelineId: pipeline._id })
    .sort({ createdAt: -1 })
    .populate("triggeredBy", "name email");

  res.json({
    pipeline,
    latestBuild
  });
});

const createPipeline = asyncHandler(async (req, res) => {
  const pipeline = await Pipeline.create({
    name: req.body.name,
    description: req.body.description || "",
    stages: normalizeStages(req.body.stages),
    status: "draft",
    createdBy: req.user.id
  });

  const populated = await Pipeline.findById(pipeline._id).populate("createdBy", "name email role");

  res.status(201).json({
    message: "Pipeline created successfully",
    pipeline: populated
  });
});

const updatePipeline = asyncHandler(async (req, res) => {
  const pipeline = await Pipeline.findById(req.params.id);

  if (!pipeline) {
    throw new ApiError(404, "Pipeline not found");
  }

  if (req.body.name) {
    pipeline.name = req.body.name;
  }

  if (typeof req.body.description === "string") {
    pipeline.description = req.body.description;
  }

  if (req.body.stages) {
    pipeline.stages = normalizeStages(req.body.stages);
    pipeline.status = "draft";
  }

  await pipeline.save();

  const updated = await Pipeline.findById(pipeline._id).populate("createdBy", "name email role");

  res.json({
    message: "Pipeline updated successfully",
    pipeline: updated
  });
});

const deletePipeline = asyncHandler(async (req, res) => {
  const pipeline = await Pipeline.findById(req.params.id);

  if (!pipeline) {
    throw new ApiError(404, "Pipeline not found");
  }

  await Promise.all([Build.deleteMany({ pipelineId: pipeline._id }), pipeline.deleteOne()]);

  res.json({
    message: "Pipeline deleted successfully"
  });
});

const executePipeline = asyncHandler(async (req, res) => {
  const pipeline = await Pipeline.findById(req.params.id);

  if (!pipeline) {
    throw new ApiError(404, "Pipeline not found");
  }

  const runningBuild = await Build.findOne({
    pipelineId: pipeline._id,
    status: { $in: ["queued", "running"] }
  });

  if (runningBuild) {
    throw new ApiError(409, "A build is already running for this pipeline");
  }

  const latestBuild = await Build.findOne({ pipelineId: pipeline._id }).sort({ buildNumber: -1 });

  pipeline.status = "running";
  pipeline.stages = pipeline.stages.map((stage) => ({
    ...stage.toObject(),
    status: "pending"
  }));
  await pipeline.save();

  const build = await Build.create({
    pipelineId: pipeline._id,
    buildNumber: latestBuild ? latestBuild.buildNumber + 1 : 1,
    status: "queued",
    duration: 0,
    logs: [
      {
        level: "info",
        message: `Build #${latestBuild ? latestBuild.buildNumber + 1 : 1} queued for execution`
      }
    ],
    stageSnapshots: pipeline.stages
      .sort((a, b) => a.order - b.order)
      .map((stage) => ({
        stageId: stage.id,
        label: stage.label,
        type: stage.type,
        status: "pending"
      })),
    triggeredBy: req.user.id
  });

  simulatePipelineExecution({
    pipelineId: pipeline._id.toString(),
    buildId: build._id.toString(),
    triggeredBy: req.user,
    simulateFailureStage: req.body.simulateFailureStage
  });

  res.status(202).json({
    message: "Pipeline execution started",
    build
  });
});

const getPipelineBuilds = asyncHandler(async (req, res) => {
  const pipeline = await Pipeline.findById(req.params.id);

  if (!pipeline) {
    throw new ApiError(404, "Pipeline not found");
  }

  const { page, limit, skip } = getPagination(req.query.page, req.query.limit);
  const [builds, total] = await Promise.all([
    Build.find({ pipelineId: pipeline._id })
      .populate("triggeredBy", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Build.countDocuments({ pipelineId: pipeline._id })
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

module.exports = {
  listPipelines,
  getPipelineById,
  createPipeline,
  updatePipeline,
  deletePipeline,
  executePipeline,
  getPipelineBuilds
};

