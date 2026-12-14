

import { apiRequest } from "./api";

import type {
    CreateOrderPayload,
    Order,
    InitiatePaymentResponse,
    PaymentStatusResponse,
} from "../types/order";



export const createOrder = async (
    data: CreateOrderPayload
): Promise<Order> => {
    return apiRequest<Order>("orders/", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    });
};


export const getMyOrders = async (): Promise<Order[]> => {
    return apiRequest<Order[]>("orders/my-orders/");
};


export const getOrder = async (
    orderNumber: string
): Promise<Order> => {
    return apiRequest<Order>(
        `orders/${encodeURIComponent(orderNumber)}/`
    );
};


export const initiateMpesaPayment = async (
    orderNumber: string
): Promise<InitiatePaymentResponse> => {
    return apiRequest<InitiatePaymentResponse>(
        `orders/${encodeURIComponent(orderNumber)}/pay/`,
        {
            method: "POST",
        }
    );
};


export const checkMpesaPaymentStatus = async (
    orderNumber: string
): Promise<PaymentStatusResponse> => {
    return apiRequest<PaymentStatusResponse>(
        `orders/${encodeURIComponent(orderNumber)}/payment-status/`
    );
};
