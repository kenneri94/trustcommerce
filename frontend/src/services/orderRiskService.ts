
import { apiRequest } from "./api";
import type { OrderRiskAssessment } from "../types/orderRisk";

export async function assessOrderRisk(
    orderNumber: string
): Promise<OrderRiskAssessment> {
    return apiRequest<OrderRiskAssessment>(
        `ai/assess-order/${encodeURIComponent(orderNumber)}/`,
        { method: "POST" }
    );
}

export async function getOrderRiskAssessments(): Promise<OrderRiskAssessment[]> {
    return apiRequest<OrderRiskAssessment[]>("ai/assessments/");
}
