require("dotenv").config();

const mongoose = require("mongoose");

const connectDB = require("../config/db");
const Build = require("../models/Build");
const Pipeline = require("../models/Pipeline");
const User = require("../models/User");
const { createPipelineSeeds, users } = require("../data/sampleData");

const createBuildSeed = (pipeline, status, buildNumber, triggeredBy) => {
  const stageSnapshots = pipeline.stages
    .sort((left, right) => left.order - right.order)
    .map((stage, index) => {
      const failed = status === "failed" && index === 2;
      const startedAt = new Date(Date.now() - (pipeline.stages.length - index) * 2 * 60 * 1000);
      const completedAt = failed ? startedAt : new Date(startedAt.getTime() + 90 * 1000);

      return {
        stageId: stage.id,
        label: stage.label,
        type: stage.type,
        status: failed ? "failed" : status === "running" && index > 1 ? "pending" : "success",
        startedAt: status === "running" && index > 1 ? null : startedAt,
        completedAt: status === "running" && index > 1 ? null : completedAt,
        duration: status === "running" && index > 1 ? 0 : 90000
      };
    });

  return {
    pipelineId: pipeline._id,
    buildNumber,
    status,
    duration: status === "running" ? 240000 : 360000,
    triggeredBy,
    stageSnapshots,
    logs: [
      {
        level: "info",
        message: `Build #${buildNumber} initialized`
      },
      {
        level: status === "failed" ? "error" : "success",
        message:
          status === "failed"
            ? "Security Scan failed because a vulnerable package was detected"
            : status === "running"
              ? "Deploy stage is waiting for infrastructure capacity"
              : "Pipeline completed successfully"
      }
    ]
  };
};

const seed = async () => {
  try {
    await connectDB();

    await Promise.all([User.deleteMany({}), Pipeline.deleteMany({}), Build.deleteMany({})]);

    const createdUsers = await User.create(users);
    const admin = createdUsers.find((user) => user.role === "admin");
    const standardUser = createdUsers.find((user) => user.role === "user");

    const pipelineSeeds = createPipelineSeeds().map((pipelineSeed) => ({
      ...pipelineSeed,
      createdBy: admin._id,
      stages: pipelineSeed.stages.map((stage, index) => ({
        ...stage,
        status:
          pipelineSeed.status === "failed" && index === 2
            ? "failed"
            : pipelineSeed.status === "running" && index === 3
              ? "running"
              : "success"
      }))
    }));

    const createdPipelines = await Pipeline.create(pipelineSeeds);

    await Build.create([
      createBuildSeed(createdPipelines[0], "success", 14, admin._id),
      createBuildSeed(createdPipelines[1], "failed", 9, admin._id),
      createBuildSeed(createdPipelines[2], "running", 27, standardUser._id)
    ]);

    console.log("Seed completed successfully");
    console.log("Admin login: admin@pipelineviz.dev / Admin1234");
    console.log("User login: user@pipelineviz.dev / User12345");
  } catch (error) {
    console.error("Seed failed", error);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seed();

