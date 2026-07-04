const mongoose = require("mongoose");

const buildLogSchema = new mongoose.Schema(
  {
    timestamp: {
      type: Date,
      default: Date.now
    },
    stageId: {
      type: String,
      default: null
    },
    stageLabel: {
      type: String,
      default: null
    },
    level: {
      type: String,
      enum: ["info", "warn", "error", "success"],
      default: "info"
    },
    message: {
      type: String,
      required: true
    }
  },
  {
    _id: false
  }
);

const stageSnapshotSchema = new mongoose.Schema(
  {
    stageId: {
      type: String,
      required: true
    },
    label: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ["build", "test", "security", "deploy"],
      required: true
    },
    status: {
      type: String,
      enum: ["pending", "running", "success", "failed"],
      default: "pending"
    },
    startedAt: {
      type: Date,
      default: null
    },
    completedAt: {
      type: Date,
      default: null
    },
    duration: {
      type: Number,
      default: 0
    }
  },
  {
    _id: false
  }
);

const buildSchema = new mongoose.Schema(
  {
    pipelineId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Pipeline",
      required: true
    },
    buildNumber: {
      type: Number,
      required: true
    },
    status: {
      type: String,
      enum: ["queued", "running", "success", "failed"],
      default: "queued"
    },
    duration: {
      type: Number,
      default: 0
    },
    logs: {
      type: [buildLogSchema],
      default: []
    },
    stageSnapshots: {
      type: [stageSnapshotSchema],
      default: []
    },
    triggeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    source: {
      type: String,
      enum: ["manual", "github-actions"],
      default: "manual"
    },
    externalRunId: {
      type: String,
      default: null
    },
    externalRunNumber: {
      type: Number,
      default: null
    },
    externalUrl: {
      type: String,
      default: null
    },
    externalRepository: {
      type: String,
      default: null
    },
    externalWorkflow: {
      type: String,
      default: null
    },
    externalBranch: {
      type: String,
      default: null
    },
    externalCommitSha: {
      type: String,
      default: null
    },
    externalActor: {
      type: String,
      default: null
    }
  },
  {
    timestamps: true
  }
);

buildSchema.index({ pipelineId: 1, buildNumber: -1 });
buildSchema.index({ status: 1, createdAt: -1 });
buildSchema.index({ pipelineId: 1, externalRunId: 1 }, { sparse: true });

module.exports = mongoose.model("Build", buildSchema);
