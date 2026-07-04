const asyncHandler = require("../utils/asyncHandler");
const Integration = require("../models/Integration");
const ApiError = require("../utils/ApiError");

const getConfig = asyncHandler(async (req, res) => {
  const config = await Integration.findOne({ name: "github-actions" }).lean();

  if (!config) {
    res.json({ config: null });
    return;
  }

  res.json({ config });
});

const upsertConfig = asyncHandler(async (req, res) => {
  const { token, pipelineId } = req.body;

  if (!token || typeof token !== "string" || !token.trim()) {
    throw new ApiError(422, "A non-empty token is required");
  }

  let config = await Integration.findOne({ name: "github-actions" });

  if (!config) {
    config = await Integration.create({ name: "github-actions", token: token.trim(), pipelineId, createdBy: req.user.id });
  } else {
    config.token = token.trim();
    config.pipelineId = pipelineId || config.pipelineId;
    await config.save();
  }

  res.json({ message: "Integration configuration updated", config });
});

module.exports = {
  getConfig,
  upsertConfig
};
