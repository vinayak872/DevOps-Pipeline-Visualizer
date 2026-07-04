const { randomUUID } = require("crypto");

const STAGE_TYPES = ["build", "test", "security", "deploy"];

const stageBlueprints = [
  { type: "build", label: "Build", position: { x: 50, y: 80 } },
  { type: "test", label: "Test", position: { x: 320, y: 80 } },
  { type: "security", label: "Security Scan", position: { x: 590, y: 80 } },
  { type: "deploy", label: "Deploy", position: { x: 860, y: 80 } }
];

const createDefaultStages = () => {
  const ids = stageBlueprints.map(() => randomUUID());

  return stageBlueprints.map((stage, index) => ({
    id: ids[index],
    label: stage.label,
    type: stage.type,
    order: index + 1,
    status: "pending",
    dependencies: index === 0 ? [] : [ids[index - 1]],
    position: stage.position
  }));
};

module.exports = {
  STAGE_TYPES,
  createDefaultStages
};
