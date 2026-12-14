
export interface OrderRiskAssessment {
    id: number;
    order_number: string;
    risk_score: number;
    risk_level: "low" | "medium" | "high";
    reasons: string[];
    recommendation: string;
    created_at: string;
}
