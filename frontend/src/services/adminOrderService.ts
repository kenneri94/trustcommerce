
import { apiRequest } from "./api";

export interface AdminOrderItem {
    id: number;
    product: number;
    product_name: string;
    sku: string;
    unit_price: string;
    quantity: number;
    line_total: string;
}

export interface AdminOrder {
    id: number;
    order_number: string;
    status: string;
    payment_status: string;
    full_name: string;
    phone_number: string;
    county: string;
    town: string;
    delivery_address: string;
    subtotal: string;
    delivery_fee: string;
    total_amount: string;
    items: AdminOrderItem[];
    created_at: string;
}

export async function getAdminOrders(): Promise<AdminOrder[]> {
    return apiRequest<AdminOrder[]>("orders/admin/orders/");
}

export async function updateAdminOrderStatus(
    orderNumber: string,
    status: string
): Promise<AdminOrder> {
    return apiRequest<AdminOrder>(
        `orders/admin/orders/${orderNumber}/status/`,
        {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ status }),
        }
    );
}
