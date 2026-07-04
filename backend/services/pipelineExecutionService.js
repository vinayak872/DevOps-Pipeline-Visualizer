const Build = require("../models/Build");
const Pipeline = require("../models/Pipeline");
const logger = require("./logger");
const { emitPipelineEvent } = require("./socketService");

const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const buildLogEntry = (stage, level, message) => ({
  timestamp: new Date(),
  stageId: stage?.id || null,
  stageLabel: stage?.label || null,
  level,
  message
});

const notificationPayload = ({ pipelineId, buildId, type, title, message }) => ({
  id: `${buildId}-${Date.now()}`,
  pipelineId,
  buildId,
  type,
  title,
  message,
  timestamp: new Date().toISOString()
});

const simulatePipelineExecution = async ({
  pipelineId,
  buildId,
  triggeredBy,
  simulateFailureStage
}) => {
  const stageDuration = Number(process.env.SIMULATION_STAGE_DURATION_MS || 1800);

  try {
    const pipeline = await Pipeline.findById(pipelineId);
    const build = await Build.findById(buildId);

    if (!pipeline || !build) {
      return;
    }

    const executionStartedAt = Date.now();
    build.status = "running";
    build.logs.push(buildLogEntry(null, "info", `Pipeline "${pipeline.name}" execution started`));
    await build.save();

    emitPipelineEvent(pipelineId, "build:status-update", {
      pipelineId,
      buildId,
      status: "running",
      pipelineStatus: "running"
    });

    for (const stage of pipeline.stages.sort((left, right) => left.order - right.order)) {
      const snapshot = build.stageSnapshots.find((item) => item.stageId === stage.id);

      stage.status = "running";
      if (snapshot) {
        snapshot.status = "running";
        snapshot.startedAt = new Date();
      }

      pipeline.markModified("stages");
      build.logs.push(buildLogEntry(stage, "info", `${stage.label} started`));

      await Promise.all([pipeline.save(), build.save()]);

      emitPipelineEvent(pipelineId, "build:stage-update", {
        pipelineId,
        buildId,
        stageId: stage.id,
        stageLabel: stage.label,
        status: "running"
      });

      emitPipelineEvent(pipelineId, "build:log", {
        pipelineId,
        buildId,
        log: build.logs[build.logs.length - 1]
      });

      await delay(stageDuration);

      const shouldFail =
        simulateFailureStage &&
        [stage.id, stage.type, stage.label.toLowerCase()].includes(simulateFailureStage.toLowerCase());

      if (snapshot) {
        snapshot.completedAt = new Date();
        snapshot.duration = snapshot.startedAt
          ? snapshot.completedAt.getTime() - snapshot.startedAt.getTime()
          : stageDuration;
      }

      if (shouldFail) {
        stage.status = "failed";
        pipeline.status = "failed";

        if (snapshot) {
          snapshot.status = "failed";
        }

        build.status = "failed";
        build.duration = Date.now() - executionStartedAt;
        build.logs.push(buildLogEntry(stage, "error", `${stage.label} failed during execution`));

        pipeline.markModified("stages");
        await Promise.all([pipeline.save(), build.save()]);

        emitPipelineEvent(pipelineId, "build:stage-update", {
          pipelineId,
          buildId,
          stageId: stage.id,
          stageLabel: stage.label,
          status: "failed"
        });

        emitPipelineEvent(pipelineId, "build:status-update", {
          pipelineId,
          buildId,
          status: "failed",
          pipelineStatus: "failed",
          duration: build.duration
        });

        emitPipelineEvent(pipelineId, "build:log", {
          pipelineId,
          buildId,
          log: build.logs[build.logs.length - 1]
        });

        const notification = notificationPayload({
          pipelineId,
          buildId,
          type: "failure",
          title: "Pipeline failed",
          message: `${pipeline.name} failed in the ${stage.label} stage`
        });

        emitPipelineEvent(pipelineId, "notification", notification);
        return;
      }

      stage.status = "success";
      if (snapshot) {
        snapshot.status = "success";
      }

      build.logs.push(buildLogEntry(stage, "success", `${stage.label} completed successfully`));
      pipeline.markModified("stages");

      await Promise.all([pipeline.save(), build.save()]);

      emitPipelineEvent(pipelineId, "build:stage-update", {
        pipelineId,
        buildId,
        stageId: stage.id,
        stageLabel: stage.label,
        status: "success"
      });

      emitPipelineEvent(pipelineId, "build:log", {
        pipelineId,
        buildId,
        log: build.logs[build.logs.length - 1]
      });

      if (stage.type === "deploy") {
        const deploymentNotification = notificationPayload({
          pipelineId,
          buildId,
          type: "deployment",
          title: "Deployment completed",
          message: `${pipeline.name} deployment stage reached production successfully`
        });

        emitPipelineEvent(pipelineId, "notification", deploymentNotification);
      }
    }

    pipeline.status = "success";
    build.status = "success";
    build.duration = Date.now() - executionStartedAt;

    await Promise.all([pipeline.save(), build.save()]);

    emitPipelineEvent(pipelineId, "build:status-update", {
      pipelineId,
      buildId,
      status: "success",
      pipelineStatus: "success",
      duration: build.duration
    });

    emitPipelineEvent(pipelineId, "build:log", {
      pipelineId,
      buildId,
      log: build.logs[build.logs.length - 1]
    });

    const successNotification = notificationPayload({
      pipelineId,
      buildId,
      type: "success",
      title: "Pipeline succeeded",
      message: `${pipeline.name} completed all stages successfully`
    });

    emitPipelineEvent(pipelineId, "notification", successNotification);
  } catch (error) {
    logger.error(`Pipeline simulation failed: ${error.message}`);
  }
};

module.exports = {
  simulatePipelineExecution
};
