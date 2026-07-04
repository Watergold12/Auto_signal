import { fetchDashboard } from "./apiClient";

export const getDashboardData = async () => {
  return fetchDashboard();
};
