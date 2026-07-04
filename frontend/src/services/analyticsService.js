import api from "./api";

export const getAnalyticsOverview = async (days = 30) => {
  const { data } = await api.get("/analytics/overview", {
    params: { days }
  });
  return data;
};

