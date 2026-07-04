import api from "./api";

export const getDashboardOverview = async () => {
  const { data } = await api.get("/dashboard/overview");
  return data;
};

