export interface CreateOrderPayload {
    full_name: string;
    phone_number: string;
    county: string;
    town: string;
    delivery_address: string;
    items: {
        product_id: number;
        quantity: number;
    }[];
}

export interface OrderItem {
    id: number;
    product: number;
    product_name: string;
    sku: string;
    unit_price: string;
    quantity: number;
    line_total: string;
}

export interface Order {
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
    items: OrderItem[];
    created_at: string;
}


export interface InitiatePaymentResponse {
    message: string;
    payment_id: number;
    checkout_request_id: string;
    status: string;
}

export interface PaymentStatusResponse {
    order_number: string;
    payment_status: string;
    status: string;
    message?: string;
}
