
import { apiRequest } from "./api";
import type { AnalyticsData } from "../types/analytics";

export const getAnalytics = async (): Promise<AnalyticsData> => {
    return apiRequest<AnalyticsData>("orders/admin/analytics/");
};
