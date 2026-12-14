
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

    if (authLoading || (isAuthenticated && loading)) {
        return (
            <div className="container py-5 text-center">
                <div className="spinner-border text-primary"></div>
                <p className="mt-3">Loading your orders...</p>
            </div>
        );
    }

    if (!isAuthenticated) {
        return (
            <div className="container py-5 text-center">
                <i className="bi bi-lock display-1 text-muted"></i>

                <h3 className="mt-3">Login Required</h3>

                <p className="text-muted">
                    Please log in to view and track your orders.
                </p>

                <Link to="/login" className="btn btn-primary">
                    Log In
                </Link>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container py-5">
                <div className="alert alert-danger">
                    {error}
                </div>

                <button
                    className="btn btn-outline-primary"
                    onClick={() => window.location.reload()}
                >
                    Try Again
                </button>
            </div>
        );
    }

    return (
        <div className="container py-5">

            <div className="mb-4">
                <h2>My Orders</h2>
                <p className="text-muted">
                    View and track your shopping history.
                </p>
            </div>

            {orders.length === 0 ? (
                <div className="text-center py-5">
                    <i className="bi bi-bag display-1 text-muted"></i>

                    <h4 className="mt-3">
                        No orders yet
                    </h4>

                    <p className="text-muted">
                        Your orders will appear here after checkout.
                    </p>

                    <Link to="/" className="btn btn-primary">
                        Start Shopping
                    </Link>
                </div>
            ) : (
                <div className="row g-4">
                    {orders.map((order) => (
                        <div className="col-12" key={order.id}>
                            <div className="card border-0 shadow-sm">
                                <div className="card-body p-4">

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

                                        <span className={`badge ${getStatusClass(order.status)}`}>
                                            {order.status.toUpperCase()}
                                        </span>
                                    </div>

                                    <hr />

                                    <h6>Products</h6>

                                    {order.items.map((item) => (
                                        <div
                                            key={item.id}
                                            className="d-flex justify-content-between py-2"
                                        >
                                            <div>
                                                {item.product_name}

                                                <small className="text-muted d-block">
                                                    Quantity: {item.quantity}
                                                </small>
                                            </div>

                                            <span>
                                                KES {formatKES(item.line_total)}
                                            </span>
                                        </div>
                                    ))}

                                    <hr />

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

                                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
                                        <div>
                                            <strong>Total Amount</strong>

                                            <h5 className="text-primary mb-0 mt-1">
                                                {formatKES(order.total_amount)}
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
        </div>
    );
}
