
export interface DailySale {
    date: string;
    revenue: string;
}

export interface BestSellingProduct {
    product_name: string;
    units_sold: number;
    revenue: string;
}

export interface AnalyticsData {
    total_revenue: string;
    total_orders: number;
    total_customers: number;
    low_stock_products: number;
    sales_last_7_days: DailySale[];
    best_selling_products: BestSellingProduct[];
}
