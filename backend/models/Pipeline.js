const mongoose = require("mongoose");

const stageSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true
    },
    label: {
      type: String,
      required: true,
      trim: true
    },
    type: {
      type: String,
      enum: ["build", "test", "security", "deploy"],
      required: true
    },
    order: {
      type: Number,
      required: true
    },
    status: {
      type: String,
      enum: ["pending", "running", "success", "failed"],
      default: "pending"
    },
    dependencies: {
      type: [String],
      default: []
    },
    position: {
      x: { type: Number, default: 0 },
      y: { type: Number, default: 0 }
    }
  },
  {
    _id: false
  }
);

const pipelineSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: ""
    },
    stages: {
      type: [stageSchema],
      default: []
    },
    status: {
      type: String,
      enum: ["draft", "running", "success", "failed"],
      default: "draft"
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  {
    timestamps: true
  }
);

pipelineSchema.index({ name: "text", status: 1 });

module.exports = mongoose.model("Pipeline", pipelineSchema);

