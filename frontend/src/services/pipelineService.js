import api from "./api";

export const getPipelines = async (params) => {
  const { data } = await api.get("/pipelines", { params });
  return data;
};

export const getPipelineById = async (pipelineId) => {
  const { data } = await api.get(`/pipelines/${pipelineId}`);
  return data;
};

export const createPipeline = async (payload) => {
  const { data } = await api.post("/pipelines", payload);
  return data;
};

export const updatePipeline = async (pipelineId, payload) => {
  const { data } = await api.patch(`/pipelines/${pipelineId}`, payload);
  return data;
};

export const startPipeline = async (pipelineId, payload = {}) => {
  const { data } = await api.post(`/pipelines/${pipelineId}/execute`, payload);
  return data;
};

export const getPipelineBuilds = async (pipelineId, params) => {
  const { data } = await api.get(`/pipelines/${pipelineId}/builds`, { params });
  return data;
};

