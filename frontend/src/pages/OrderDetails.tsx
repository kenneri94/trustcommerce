
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import { formatKES } from "../utils/currency";

import {
    getOrder,
    initiateMpesaPayment,
    checkMpesaPaymentStatus,
} from "../services/orderService";

import type {
    Order,
} from "../types/order";

export default function OrderDetails() {
    const { orderNumber } = useParams<{ orderNumber: string }>();

    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [paymentLoading, setPaymentLoading] = useState(false);
    const [paymentChecking, setPaymentChecking] = useState(false);
    const [paymentMessage, setPaymentMessage] = useState("");
    const [paymentError, setPaymentError] = useState("");
    const [hasPendingPayment, setHasPendingPayment] = useState(false);


    useEffect(() => {
        const fetchOrder = async () => {
            if (!orderNumber) {
                setError("Order number is missing.");
                setLoading(false);
                return;
            }

            try {
                const data = await getOrder(orderNumber);
                setOrder(data);
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to retrieve order details."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchOrder();
    }, [orderNumber]);

    const handleInitiatePayment = async () => {
        if (!order || paymentLoading || paymentChecking) return;

        setPaymentLoading(true);
        setPaymentError("");
        setPaymentMessage("");

        try {
            const response = await initiateMpesaPayment(
                order.order_number
            );

            setHasPendingPayment(response.status === "pending");

            setPaymentMessage(
                response.message || "Payment request submitted."
            );
        } catch (err) {
            setPaymentError(
                err instanceof Error
                    ? err.message
                    : "Unable to initiate payment."
            );
        } finally {
            setPaymentLoading(false);
        }
    };

    const handleCheckPayment = async () => {
        if (!order || paymentLoading || paymentChecking) return;

        setPaymentChecking(true);
        setPaymentError("");
        setPaymentMessage("");

        try {
            const response = await checkMpesaPaymentStatus(
                order.order_number
            );

            setHasPendingPayment(response.status === "pending");

            setOrder((current) => {
                if (!current) return current;

                return {
                    ...current,
                    payment_status: response.payment_status,
                };
            });

            setPaymentMessage(
                response.message || "Payment status updated."
            );
        } catch (err) {
            setPaymentError(
                err instanceof Error
                    ? err.message
                    : "Unable to check payment status."
            );
        } finally {
            setPaymentChecking(false);
        }
    };

    if (loading) {
        return (
            <div className="container py-5 text-center">
                <div className="spinner-border text-primary"></div>
                <p className="mt-3">Loading order details...</p>
            </div>
        );
    }

    if (error || !order) {
        return (
            <div className="container py-5">
                <div className="alert alert-danger">
                    {error || "Order not found."}
                </div>

                <Link to="/my-orders" className="btn btn-primary">
                    Back to My Orders
                </Link>
            </div>
        );
    }

    return (
        <div className="container py-5">
            <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-3">
                <div>
                    <h2>Order Details</h2>

                    <p className="text-muted mb-0">
                        Order #{order.order_number}
                    </p>
                </div>

                <Link
                    to="/my-orders"
                    className="btn btn-outline-primary"
                >
                    <i className="bi bi-arrow-left me-2"></i>
                    My Orders
                </Link>
            </div>

            <div className="row g-4">
                <div className="col-lg-8">
                    <div className="card border-0 shadow-sm mb-4">
                        <div className="card-body p-4">
                            <h5 className="mb-3">
                                Purchased Products
                            </h5>

                            {order.items.map((item) => (
                                <div
                                    key={item.id}
                                    className="d-flex justify-content-between align-items-center border-bottom py-3"
                                >
                                    <div>
                                        <h6 className="mb-1">
                                            {item.product_name}
                                        </h6>

                                        <small className="text-muted">
                                            SKU: {item.sku}
                                        </small>

                                        <div className="text-muted small">
                                            Quantity: {item.quantity}
                                        </div>
                                    </div>

                                    <strong>
                                        {formatKES(item.line_total)}
                                        
                                    </strong>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="card border-0 shadow-sm">
                        <div className="card-body p-4">
                            <h5 className="mb-3">
                                Delivery Information
                            </h5>

                            <p>
                                <strong>Name:</strong> {order.full_name}
                            </p>

                            <p>
                                <strong>Phone:</strong> {order.phone_number}
                            </p>

                            <p>
                                <strong>County:</strong> {order.county}
                            </p>

                            <p>
                                <strong>Town:</strong> {order.town}
                            </p>

                            <p className="mb-0">
                                <strong>Address:</strong>{" "}
                                {order.delivery_address}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="col-lg-4">
                    <div className="card border-0 shadow-sm">
                        <div className="card-body p-4">
                            <h5 className="mb-4">
                                Order Summary
                            </h5>

                            <p className="d-flex justify-content-between">
                                <span>Order Status</span>
                                <strong>
                                    {order.status.toUpperCase()}
                                </strong>
                            </p>

                            <p className="d-flex justify-content-between">
                                <span>Payment Status</span>
                                <strong>
                                    {order.payment_status.toUpperCase()}
                                </strong>
                            </p>

                            <p className="d-flex justify-content-between">
                                <span>Order Date</span>
                                <strong>
                                    {new Date(
                                        order.created_at
                                    ).toLocaleDateString("en-KE")}
                                </strong>
                            </p>

                            <hr />

                            <p className="d-flex justify-content-between">
                                <span>Subtotal</span>
                                <strong>
                                    {formatKES(order.subtotal)}
                                </strong>
                            </p>

                            <p className="d-flex justify-content-between">
                                <span>Delivery Fee</span>
                                <strong>
                                   {formatKES(order.delivery_fee)}
                                </strong>
                            </p>

                            <hr />

                            <div className="d-flex justify-content-between">
                                <strong>Total</strong>

                                <h5 className="text-primary">
                                    {formatKES(order.total_amount)}
                                </h5>
                            </div>

                            <hr />

                            <h5 className="mb-3">M-Pesa Payment</h5>

                            <div className="mb-3">
                                <span className="text-muted">
                                    Payment status:{" "}
                                </span>

                                <strong>
                                    {order.payment_status.toUpperCase()}
                                </strong>
                            </div>

                            {paymentError && (
                                <div className="alert alert-danger">
                                    {paymentError}
                                </div>
                            )}

                            {paymentMessage && (
                                <div className="alert alert-info">
                                    {paymentMessage}
                                </div>
                            )}

                            {order.payment_status !== "paid" && (
                                <>
                                    <button
                                        type="button"
                                        className="btn btn-success w-100 mb-2"
                                        onClick={handleInitiatePayment}
                                        disabled={
                                            paymentLoading ||
                                            paymentChecking ||
                                            hasPendingPayment
                                        }
                                    >
                                        {paymentLoading
                                            ? "Initiating..."
                                            : hasPendingPayment
                                                ? "Payment Request Pending"
                                                : "Initiate M-Pesa Payment"}
                                    </button>

                                    <button
                                        type="button"
                                        className="btn btn-outline-primary w-100"
                                        onClick={handleCheckPayment}
                                        disabled={
                                            paymentChecking ||
                                            paymentLoading
                                        }
                                    >
                                        {paymentChecking
                                            ? "Checking..."
                                            : "Check Payment Status"}
                                    </button>
                                </>
                            )}

                            {order.payment_status === "paid" && (
                                <div className="alert alert-success mb-0">
                                    Payment confirmed successfully.
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
