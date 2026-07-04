const { createDefaultStages } = require("../utils/stageTemplates");

const users = [
  {
    name: "Platform Admin",
    email: "admin@pipelineviz.dev",
    password: "Admin1234",
    role: "admin"
  },
  {
    name: "Release Engineer",
    email: "user@pipelineviz.dev",
    password: "User12345",
    role: "user"
  }
];

const createPipelineSeeds = () => [
  {
    name: "Frontend Delivery",
    description: "Build, test, and deploy the customer-facing React application.",
    status: "success",
    stages: createDefaultStages()
  },
  {
    name: "Backend Release",
    description: "Validate Node.js APIs, run security checks, and deploy services.",
    status: "failed",
    stages: createDefaultStages()
  },
  {
    name: "Infrastructure Provisioning",
    description: "Provision IaC changes and publish deployment notifications.",
    status: "running",
    stages: createDefaultStages()
  }
];

module.exports = {
  users,
  createPipelineSeeds
};

