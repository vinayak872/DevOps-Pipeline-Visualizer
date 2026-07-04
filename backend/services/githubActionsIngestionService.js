const Build = require("../models/Build");
const Pipeline = require("../models/Pipeline");
const ApiError = require("../utils/ApiError");
const { emitPipelineEvent } = require("./socketService");

const terminalStatuses = new Set(["success", "failed"]);

const buildLogEntry = (stage, level, message, timestamp = new Date()) => ({
  timestamp,
  stageId: stage?.id || null,
  stageLabel: stage?.label || null,
  level,
  message
});

const notificationPayload = ({ pipelineId, buildId, type, title, message }) => ({
  id: `${buildId}-${type}-${Date.now()}`,
  pipelineId,
  buildId,
  type,
  title,
  message,
  timestamp: new Date().toISOString()
});

const normalizeLookup = (value) => (typeof value === "string" ? value.trim().toLowerCase() : "");

const resolveLogLevel = (status, level) => {
  if (level) {
    return level;
  }

  if (status === "failed") {
    return "error";
  }

  if (status === "success") {
    return "success";
  }

  return "info";
};

const findStage = (pipeline, { stageId, stageLabel }) => {
  if (stageId) {
    return pipeline.stages.find((stage) => stage.id === stageId.trim()) || null;
  }

  if (stageLabel) {
    const lookup = normalizeLookup(stageLabel);
    return pipeline.stages.find((stage) => normalizeLookup(stage.label) === lookup) || null;
  }

  return null;
};

const applyStageStatus = (snapshot, status, timestamp) => {
  if (!snapshot) {
    return;
  }

  if (status === "running" && !snapshot.startedAt) {
    snapshot.startedAt = timestamp;
  }

  if (terminalStatuses.has(status)) {
    if (!snapshot.startedAt) {
      snapshot.startedAt = timestamp;
    }

    snapshot.completedAt = timestamp;
    snapshot.duration = snapshot.startedAt ? timestamp.getTime() - snapshot.startedAt.getTime() : 0;
  }

  snapshot.status = status;
};

const inferAggregateStatus = (snapshots, fallbackStatus = "running") => {
  if (snapshots.some((snapshot) => snapshot.status === "failed")) {
    return "failed";
  }

  if (snapshots.length > 0 && snapshots.every((snapshot) => snapshot.status === "success")) {
    return "success";
  }

  if (snapshots.some((snapshot) => ["running", "success"].includes(snapshot.status))) {
    return "running";
  }

  return fallbackStatus;
};

const syncPipelineStageStatuses = (pipeline, build) => {
  pipeline.stages.forEach((stage) => {
    const snapshot = build.stageSnapshots.find((item) => item.stageId === stage.id);

    if (snapshot) {
      stage.status = snapshot.status;
    }
  });

  pipeline.markModified("stages");
};

const applyExternalMetadata = (build, payload) => {
  build.source = "github-actions";
  build.externalRunId = payload.runId;
  build.externalRunNumber = payload.runNumber ?? build.externalRunNumber;
  build.externalUrl = payload.runUrl || build.externalUrl;
  build.externalRepository = payload.repository || build.externalRepository;
  build.externalWorkflow = payload.workflow || build.externalWorkflow;
  build.externalBranch = payload.branch || build.externalBranch;
  build.externalCommitSha = payload.commitSha || build.externalCommitSha;
  build.externalActor = payload.actor || build.externalActor;
};

const createExternalBuild = async (pipeline, payload) => {
  const latestBuild = await Build.findOne({ pipelineId: pipeline._id }).sort({ buildNumber: -1 });

  pipeline.status = payload.status === "queued" ? "running" : payload.status;
  pipeline.stages.forEach((stage) => {
    stage.status = "pending";
  });
  pipeline.markModified("stages");

  const build = await Build.create({
    pipelineId: pipeline._id,
    buildNumber: latestBuild ? latestBuild.buildNumber + 1 : 1,
    status: payload.status === "queued" ? "queued" : "running",
    duration: 0,
    logs: [],
    stageSnapshots: pipeline.stages
      .sort((left, right) => left.order - right.order)
      .map((stage) => ({
        stageId: stage.id,
        label: stage.label,
        type: stage.type,
        status: "pending"
      })),
    source: "github-actions",
    externalRunId: payload.runId,
    externalRunNumber: payload.runNumber ?? null,
    externalUrl: payload.runUrl || null,
    externalRepository: payload.repository || null,
    externalWorkflow: payload.workflow || null,
    externalBranch: payload.branch || null,
    externalCommitSha: payload.commitSha || null,
    externalActor: payload.actor || null
  });

  return build;
};

const emitBuildLog = (pipelineId, buildId, log) => {
  emitPipelineEvent(pipelineId, "build:log", {
    pipelineId,
    buildId,
    log
  });
};

const maybeEmitNotification = ({ pipeline, build, stage, status }) => {
  if (status === "failed") {
    emitPipelineEvent(
      pipeline._id.toString(),
      "notification",
      notificationPayload({
        pipelineId: pipeline._id.toString(),
        buildId: build._id.toString(),
        type: "failure",
        title: "Pipeline failed",
        message: stage
          ? `${pipeline.name} failed in the ${stage.label} stage`
          : `${pipeline.name} failed in GitHub Actions`
      })
    );
    return;
  }

  if (stage?.type === "deploy" && status === "success") {
    emitPipelineEvent(
      pipeline._id.toString(),
      "notification",
      notificationPayload({
        pipelineId: pipeline._id.toString(),
        buildId: build._id.toString(),
        type: "deployment",
        title: "Deployment completed",
        message: `${pipeline.name} deployment stage reached production successfully`
      })
    );
    return;
  }

  if (!stage && status === "success") {
    emitPipelineEvent(
      pipeline._id.toString(),
      "notification",
      notificationPayload({
        pipelineId: pipeline._id.toString(),
        buildId: build._id.toString(),
        type: "success",
        title: "Pipeline succeeded",
        message: `${pipeline.name} completed all GitHub Actions stages successfully`
      })
    );
  }
};

const ingestGitHubActionsEvent = async (payload) => {
  const pipeline = await Pipeline.findById(payload.pipelineId);

  if (!pipeline) {
    throw new ApiError(404, "Pipeline not found");
  }

  let build = await Build.findOne({
    pipelineId: pipeline._id,
    externalRunId: payload.runId
  });

  if (!build) {
    build = await createExternalBuild(pipeline, payload);
  }

  applyExternalMetadata(build, payload);

  const eventTimestamp = payload.completedAt
    ? new Date(payload.completedAt)
    : payload.startedAt
      ? new Date(payload.startedAt)
      : new Date();

  const stage = findStage(pipeline, payload);
  const stageStatus = payload.status === "queued" ? "pending" : payload.status;

  if ((payload.stageId || payload.stageLabel) && !stage) {
    throw new ApiError(422, "No matching stage was found for the provided GitHub Actions job");
  }

  let snapshot = null;

  if (stage) {
    snapshot = build.stageSnapshots.find((item) => item.stageId === stage.id) || null;

    stage.status = stageStatus;
    applyStageStatus(snapshot, stageStatus, eventTimestamp);
    syncPipelineStageStatuses(pipeline, build);

    emitPipelineEvent(pipeline._id.toString(), "build:stage-update", {
      pipelineId: pipeline._id.toString(),
      buildId: build._id.toString(),
      stageId: stage.id,
      stageLabel: stage.label,
      status: stageStatus
    });
  }

  const aggregateStatus = stage
    ? inferAggregateStatus(build.stageSnapshots, "running")
    : payload.status;

  build.status = aggregateStatus === "queued" ? "queued" : aggregateStatus;
  pipeline.status = aggregateStatus === "queued" ? "running" : aggregateStatus;

  if (terminalStatuses.has(build.status)) {
    build.duration = eventTimestamp.getTime() - new Date(build.createdAt).getTime();
  }

  const logMessage =
    payload.message ||
    (stage
      ? `${stage.label} ${stageStatus === "running" ? "started" : stageStatus}`
      : `GitHub Actions workflow ${payload.status}`);

  const log = buildLogEntry(stage, resolveLogLevel(stage ? stageStatus : payload.status, payload.level), logMessage, eventTimestamp);
  build.logs.push(log);

  await Promise.all([pipeline.save(), build.save()]);

  emitBuildLog(pipeline._id.toString(), build._id.toString(), log);

  emitPipelineEvent(pipeline._id.toString(), "build:status-update", {
    pipelineId: pipeline._id.toString(),
    buildId: build._id.toString(),
    status: build.status,
    pipelineStatus: pipeline.status,
    duration: build.duration,
    source: build.source
  });

  if (build.status === "success" && stage && build.stageSnapshots.every((item) => item.status === "success")) {
    maybeEmitNotification({
      pipeline,
      build,
      stage: null,
      status: "success"
    });
  } else {
    maybeEmitNotification({
      pipeline,
      build,
      stage,
      status: stage ? stageStatus : payload.status
    });
  }

  return {
    pipeline,
    build
  };
};

module.exports = {
  ingestGitHubActionsEvent
};
