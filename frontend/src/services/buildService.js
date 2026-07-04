import api from "./api";

export const getBuilds = async (params) => {
  const { data } = await api.get("/builds", { params });
  return data;
};

export const getBuildById = async (buildId) => {
  const { data } = await api.get(`/builds/${buildId}`);
  return data;
};

export const getBuildLogs = async (buildId, params) => {
  const { data } = await api.get(`/builds/${buildId}/logs`, { params });
  return data;
};

