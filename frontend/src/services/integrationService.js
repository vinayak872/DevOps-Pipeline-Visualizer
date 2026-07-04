import api from "./api";

export const getIntegrationConfig = async () => {
  const { data } = await api.get("/integrations/config");
  return data;
};

export const upsertIntegrationConfig = async (payload) => {
  const { data } = await api.post("/integrations/config", payload);
  return data;
};

export const getGitHubRepos = async () => {
  const { data } = await api.get("/integrations/github/repos");
  return data;
};

export const createRepoWebhook = async (owner, repo) => {
  const { data } = await api.post(`/integrations/github/repos/${owner}/${repo}/webhooks`);
  return data;
};
