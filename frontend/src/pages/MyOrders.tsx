
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { formatKES } from "../utils/currency";

import { useAuth } from "../context/AuthContext";
import { getMyOrders } from "../services/orderService";
import type { Order } from "../types/order";

export default function MyOrders() {
    const { isAuthenticated, isLoading: authLoading } = useAuth();

    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        if (authLoading) {
            return;
        }

        if (!isAuthenticated) {
            setLoading(false);
            return;
        }

        const fetchOrders = async () => {
            try {
                setError("");

                const data = await getMyOrders();
                setOrders(data);
            } catch (err) {
                setError(
                    err instanceof Error
                        ? err.message
                        : "Unable to load your orders."
                );
            } finally {
                setLoading(false);
            }
        };

        fetchOrders();
    }, [isAuthenticated, authLoading]);

    const getStatusClass = (status: string) => {
        switch (status) {
            case "delivered":
                return "bg-success";

            case "cancelled":
                return "bg-danger";

            case "shipped":
                return "bg-info text-dark";

            case "confirmed":
            case "processing":
                return "bg-primary";

            default:
                return "bg-warning text-dark";
        }
    };

    // Loading state
    if (authLoading || (isAuthenticated && loading)) {
        return (
            <div className="container py-5 text-center">
                <div
                    className="spinner-border text-primary"
                    role="status"
                    aria-label="Loading"
                ></div>

                <p className="mt-3">Loading your orders...</p>
            </div>
        );
    }

    // Authentication state
    if (!isAuthenticated) {
        return (
            <div className="container py-5">
                <div className="text-center">
                    <i className="bi bi-lock display-1 text-muted"></i>

                    <h3 className="mt-3">Login Required</h3>

                    <p className="text-muted">
                        Please log in to view and track your orders.
                    </p>

                    <div className="d-flex justify-content-center flex-wrap gap-2">
                        <Link to="/login" className="btn btn-primary">
                            <i className="bi bi-box-arrow-in-right me-2"></i>
                            Log In
                        </Link>

                        <Link
                            to="/"
                            className="btn btn-outline-secondary"
                        >
                            <i className="bi bi-house me-2"></i>
                            Back to Home
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    // Error state
    if (error) {
        return (
            <div className="container py-5">
                <div className="alert alert-danger" role="alert">
                    <i className="bi bi-exclamation-triangle me-2"></i>
                    {error}
                </div>

                <div className="d-flex flex-wrap gap-2">
                    <button
                        className="btn btn-outline-primary"
                        onClick={() => window.location.reload()}
                    >
                        <i className="bi bi-arrow-clockwise me-2"></i>
                        Try Again
                    </button>

                    <Link
                        to="/"
                        className="btn btn-outline-secondary"
                    >
                        <i className="bi bi-house me-2"></i>
                        Back to Home
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="container py-5">

            {/* Page heading and navigation */}
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
                <div>
                    <h2>My Orders</h2>

                    <p className="text-muted mb-0">
                        View and track your shopping history.
                    </p>
                </div>

                <div className="d-flex flex-wrap gap-2">
                    <Link
                        to="/"
                        className="btn btn-outline-secondary"
                    >
                        <i className="bi bi-house me-2"></i>
                        Home
                    </Link>

                    <Link
                        to="/"
                        className="btn btn-primary"
                    >
                        <i className="bi bi-cart me-2"></i>
                        Continue Shopping
                    </Link>
                </div>
            </div>

            {/* Empty orders state */}
            {orders.length === 0 ? (
                <div className="text-center py-5">
                    <i className="bi bi-bag display-1 text-muted"></i>

                    <h4 className="mt-3">
                        No orders yet
                    </h4>

                    <p className="text-muted">
                        Your orders will appear here after checkout.
                    </p>

                    <Link
                        to="/"
                        className="btn btn-primary"
                    >
                        <i className="bi bi-cart me-2"></i>
                        Start Shopping
                    </Link>
                </div>
            ) : (

                /* Orders list */
                <div className="row g-4">
                    {orders.map((order) => (
                        <div className="col-12" key={order.id}>
                            <div className="card border-0 shadow-sm">
                                <div className="card-body p-4">

                                    {/* Order header */}
                                    <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                                        <div>
                                            <small className="text-muted">
                                                Order Number
                                            </small>

                                            <h6 className="mt-1">
                                                {order.order_number}
                                            </h6>

                                            <small className="text-muted">
                                                {new Date(
                                                    order.created_at
                                                ).toLocaleString("en-KE")}
                                            </small>
                                        </div>

                                        <span
                                            className={`badge ${getStatusClass(
                                                order.status
                                            )}`}
                                        >
                                            {order.status.toUpperCase()}
                                        </span>
                                    </div>

                                    <hr />

                                    {/* Products */}
                                    <h6>Products</h6>

                                    {order.items.map((item) => (
                                        <div
                                            key={item.id}
                                            className="d-flex justify-content-between align-items-start gap-3 py-2"
                                        >
                                            <div>
                                                {item.product_name}

                                                <small className="text-muted d-block">
                                                    Quantity: {item.quantity}
                                                </small>
                                            </div>

                                            <span className="text-nowrap">
                                                KES {formatKES(item.line_total)}
                                            </span>
                                        </div>
                                    ))}

                                    <hr />

                                    {/* Delivery and payment information */}
                                    <div className="row g-3">
                                        <div className="col-md-6">
                                            <small className="text-muted">
                                                Delivery Location
                                            </small>

                                            <p className="mb-0">
                                                {order.town}, {order.county}
                                            </p>
                                        </div>

                                        <div className="col-md-6">
                                            <small className="text-muted">
                                                Payment Status
                                            </small>

                                            <p className="mb-0">
                                                {order.payment_status.toUpperCase()}
                                            </p>
                                        </div>
                                    </div>

                                    <hr />

                                    {/* Order total and details link */}
                                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
                                        <div>
                                            <strong>Total Amount</strong>

                                            <h5 className="text-primary mb-0 mt-1">
                                                KES {formatKES(order.total_amount)}
                                            </h5>
                                        </div>

                                        <Link
                                            to={`/my-orders/${order.order_number}`}
                                            className="btn btn-outline-primary"
                                        >
                                            View Details
                                            <i className="bi bi-arrow-right ms-2"></i>
                                        </Link>
                                    </div>

                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Bottom navigation */}
            <div className="border-top mt-5 pt-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
                <Link
                    to="/"
                    className="text-decoration-none"
                >
                    <i className="bi bi-arrow-left me-2"></i>
                    Return to Store
                </Link>

                <Link
                    to="/"
                    className="btn btn-primary"
                >
                    <i className="bi bi-cart me-2"></i>
                    Continue Shopping
                </Link>
            </div>

        </div>
    );
}
