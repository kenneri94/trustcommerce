
import { useEffect, useState } from "react";

import { formatKES } from "../utils/currency";

import {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    BarChart,
    Bar,
} from "recharts";

import { getAnalytics } from "../services/analyticsService";
import type { AnalyticsData } from "../types/analytics";

import {
    assessOrderRisk,
    getOrderRiskAssessments,
} from "../services/orderRiskService";

import type { OrderRiskAssessment } from "../types/orderRisk";

import {
    getAdminOrders,
    updateAdminOrderStatus,
} from "../services/adminOrderService";

import type { AdminOrder } from "../services/adminOrderService";


const ORDER_STATUSES = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
];



function formatDate(value: string): string {
    return new Date(value).toLocaleDateString("en-KE", {
        day: "numeric",
        month: "short",
        year: "numeric",
    });
}


function formatDateTime(value: string): string {
    return new Date(value).toLocaleString("en-KE", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}


function statusBadge(status: string) {
    const classes: Record<string, string> = {
        pending: "bg-warning text-dark",
        confirmed: "bg-info text-dark",
        processing: "bg-primary",
        shipped: "bg-secondary",
        delivered: "bg-success",
        cancelled: "bg-danger",
        paid: "bg-success",
        failed: "bg-danger",
    };

    return (
        <span className={`badge ${classes[status] || "bg-secondary"}`}>
            {status.charAt(0).toUpperCase() + status.slice(1)}
        </span>
    );
}


function riskBadge(riskLevel: OrderRiskAssessment["risk_level"]) {
    const classes = {
        low: "bg-success",
        medium: "bg-warning text-dark",
        high: "bg-danger",
    };

    return (
        <span className={`badge ${classes[riskLevel]}`}>
            {riskLevel.toUpperCase()} RISK
        </span>
    );
}


export default function AdminDashboard() {

    // Analytics state
    const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
    const [analyticsLoading, setAnalyticsLoading] = useState(true);
    const [analyticsError, setAnalyticsError] = useState("");


    // Order state
    const [orders, setOrders] = useState<AdminOrder[]>([]);
    const [ordersLoading, setOrdersLoading] = useState(true);
    const [ordersError, setOrdersError] = useState("");
    const [updatingOrder, setUpdatingOrder] = useState<string | null>(null);


    // Risk assessment state
    const [assessments, setAssessments] = useState<
        Record<string, OrderRiskAssessment>
    >({});

    const [assessingOrder, setAssessingOrder] = useState<string | null>(null);

    const [assessmentErrors, setAssessmentErrors] = useState<
        Record<string, string>
    >({});

    const [assessmentHistoryLoading, setAssessmentHistoryLoading] =
        useState(true);

    const [assessmentHistoryError, setAssessmentHistoryError] = useState("");


    // Load analytics
    useEffect(() => {

        async function loadAnalytics() {
            try {
                setAnalyticsLoading(true);
                setAnalyticsError("");

                const data = await getAnalytics();

                setAnalytics(data);

            } catch (err) {
                setAnalyticsError(
                    err instanceof Error
                        ? err.message
                        : "Unable to load dashboard analytics."
                );

            } finally {
                setAnalyticsLoading(false);
            }
        }

        loadAnalytics();

    }, []);


    // Load orders
    useEffect(() => {

        async function loadOrders() {
            try {
                setOrdersLoading(true);
                setOrdersError("");

                const data = await getAdminOrders();

                setOrders(data);

            } catch (err) {
                setOrdersError(
                    err instanceof Error
                        ? err.message
                        : "Unable to load orders."
                );

            } finally {
                setOrdersLoading(false);
            }
        }

        loadOrders();

    }, []);


    // Load saved risk assessment history
    useEffect(() => {

        async function loadAssessmentHistory() {
            try {
                setAssessmentHistoryLoading(true);
                setAssessmentHistoryError("");

                const results = await getOrderRiskAssessments();

                const assessmentMap: Record<
                    string,
                    OrderRiskAssessment
                > = {};

                results.forEach((assessment) => {
                    assessmentMap[assessment.order_number] = assessment;
                });

                setAssessments(assessmentMap);

            } catch (err) {
                setAssessmentHistoryError(
                    err instanceof Error
                        ? err.message
                        : "Unable to load assessment history."
                );

            } finally {
                setAssessmentHistoryLoading(false);
            }
        }

        loadAssessmentHistory();

    }, []);


    // Run risk assessment
    async function handleRiskAssessment(orderNumber: string) {

        if (assessingOrder !== null) {
            return;
        }

        try {
            setAssessingOrder(orderNumber);

            setAssessmentErrors((current) => ({
                ...current,
                [orderNumber]: "",
            }));

            const result = await assessOrderRisk(orderNumber);

            setAssessments((current) => ({
                ...current,
                [orderNumber]: result,
            }));

        } catch (err) {
            setAssessmentErrors((current) => ({
                ...current,
                [orderNumber]:
                    err instanceof Error
                        ? err.message
                        : "Unable to assess order risk.",
            }));

        } finally {
            setAssessingOrder(null);
        }
    }


    // Update order status
    async function handleStatusChange(
        orderNumber: string,
        newStatus: string
    ) {

        try {
            setUpdatingOrder(orderNumber);

            const updatedOrder = await updateAdminOrderStatus(
                orderNumber,
                newStatus
            );

            setOrders((currentOrders) =>
                currentOrders.map((order) =>
                    order.order_number === orderNumber
                        ? updatedOrder
                        : order
                )
            );

        } catch (err) {
            alert(
                err instanceof Error
                    ? err.message
                    : "Unable to update order status."
            );

        } finally {
            setUpdatingOrder(null);
        }
    }


    // Prepare chart data
    const salesData = analytics?.sales_last_7_days?.map((sale) => ({
        date: sale.date,
        revenue: Number(sale.revenue),
    })) || [];


    const productsData = analytics?.best_selling_products?.map((product) => ({
        name: product.product_name,
        units_sold: product.units_sold,
    })) || [];


    return (

        <div className="container-fluid py-4">

            {/* Dashboard heading */}
            <div className="d-flex justify-content-between align-items-center mb-4">

                <div>
                    <h2 className="fw-bold mb-1">
                        Admin Dashboard
                    </h2>

                    <p className="text-muted mb-0">
                        Manage your store and monitor performance.
                    </p>
                </div>

            </div>


            {/* STORE OVERVIEW */}
            <section className="mb-5">

                <h4 className="fw-semibold mb-3">
                    Store Overview
                </h4>


                {analyticsLoading && (
                    <div className="text-center py-4">

                        <div className="spinner-border" role="status">
                            <span className="visually-hidden">
                                Loading...
                            </span>
                        </div>

                        <p className="text-muted mt-2">
                            Loading analytics...
                        </p>

                    </div>
                )}


                {analyticsError && (
                    <div className="alert alert-danger">
                        {analyticsError}
                    </div>
                )}


                {analytics && (
                    <>

                        {/* Summary cards */}
                        <div className="row g-4 mb-4">

                            <div className="col-12 col-sm-6 col-xl-3">

                                <div className="card border-0 shadow-sm h-100">

                                    <div className="card-body">

                                        <p className="text-muted mb-2">
                                            Total Revenue
                                        </p>

                                        <h4 className="fw-bold mb-0">
                                            {formatKES(analytics.total_revenue)}
                                        </h4>

                                    </div>

                                </div>

                            </div>


                            <div className="col-12 col-sm-6 col-xl-3">

                                <div className="card border-0 shadow-sm h-100">

                                    <div className="card-body">

                                        <p className="text-muted mb-2">
                                            Total Orders
                                        </p>

                                        <h4 className="fw-bold mb-0">
                                            {analytics.total_orders}
                                        </h4>

                                    </div>

                                </div>

                            </div>


                            <div className="col-12 col-sm-6 col-xl-3">

                                <div className="card border-0 shadow-sm h-100">

                                    <div className="card-body">

                                        <p className="text-muted mb-2">
                                            Total Customers
                                        </p>

                                        <h4 className="fw-bold mb-0">
                                            {analytics.total_customers}
                                        </h4>

                                    </div>

                                </div>

                            </div>

                        </div>


                        {/* Analytics charts */}
                        <div className="row g-4">

                            {/* Sales chart */}
                            <div className="col-12 col-xl-7">

                                <div className="card border-0 shadow-sm h-100">

                                    <div className="card-body">

                                        <h5 className="fw-semibold mb-4">
                                            Sales Over the Last 7 Days
                                        </h5>

                                        <div style={{ width: "100%", height: 300 }}>

                                            <ResponsiveContainer>

                                                <LineChart data={salesData}>

                                                    <CartesianGrid strokeDasharray="3 3" />

                                                    <XAxis dataKey="date" />

                                                    <YAxis />

                                                    <Tooltip
                                                        formatter={(value) =>
                                                            formatKES(Number(value ?? 0))
                                                        }
                                                    />

                                                    <Line
                                                        type="monotone"
                                                        dataKey="revenue"
                                                        stroke="#0d6efd"
                                                        strokeWidth={3}
                                                        dot={{ r: 4 }}
                                                    />

                                                </LineChart>

                                            </ResponsiveContainer>

                                        </div>

                                    </div>

                                </div>

                            </div>


                            {/* Best-selling products chart */}
                            <div className="col-12 col-xl-5">

                                <div className="card border-0 shadow-sm h-100">

                                    <div className="card-body">

                                        <h5 className="fw-semibold mb-4">
                                            Best-Selling Products
                                        </h5>

                                        <div style={{ width: "100%", height: 300 }}>

                                            <ResponsiveContainer>

                                                <BarChart data={productsData}>

                                                    <CartesianGrid strokeDasharray="3 3" />

                                                    <XAxis
                                                        dataKey="name"
                                                        interval={0}
                                                        angle={-20}
                                                        textAnchor="end"
                                                        height={80}
                                                    />

                                                    <YAxis />

                                                    <Tooltip />

                                                    <Bar
                                                        dataKey="units_sold"
                                                        fill="#198754"
                                                    />

                                                </BarChart>

                                            </ResponsiveContainer>

                                        </div>

                                    </div>

                                </div>

                            </div>

                        </div>

                    </>
                )}

            </section>


            {/* ORDER MANAGEMENT */}
            <section>

                <div className="d-flex justify-content-between align-items-center mb-3">

                    <div>

                        <h4 className="fw-semibold mb-1">
                            Order Management
                        </h4>

                        <p className="text-muted mb-0">
                            View customer orders and update their status.
                        </p>

                    </div>


                    <button
                        type="button"
                        className="btn btn-outline-primary"
                        onClick={() => window.location.reload()}
                    >
                        <i className="bi bi-arrow-clockwise me-2"></i>
                        Refresh
                    </button>

                </div>


                {/* Risk assessment explanation */}
                <div className="alert alert-info small">

                    <strong>Order Risk Assessment:</strong>{" "}

                    This is an advisory, rules-based assessment. It identifies
                    indicators that may require review. It does not establish
                    fraud or replace independent payment verification.
                    Administrators make all final decisions.

                </div>


                {/* Assessment history loading */}
                {assessmentHistoryLoading && (
                    <p className="text-muted small">
                        Loading saved risk assessments...
                    </p>
                )}


                {assessmentHistoryError && (
                    <div className="alert alert-warning small">
                        Could not load saved assessment history:{" "}
                        {assessmentHistoryError}
                    </div>
                )}


                {/* Orders loading */}
                {ordersLoading && (
                    <div className="text-center py-4">

                        <div className="spinner-border" role="status">
                            <span className="visually-hidden">
                                Loading orders...
                            </span>
                        </div>

                        <p className="text-muted mt-2">
                            Loading orders...
                        </p>

                    </div>
                )}


                {/* Orders error */}
                {ordersError && (
                    <div className="alert alert-danger">
                        {ordersError}
                    </div>
                )}


                {/* Empty orders */}
                {!ordersLoading && !ordersError && orders.length === 0 && (
                    <div className="alert alert-info">
                        No orders have been placed yet.
                    </div>
                )}


                {/* Orders table */}
                {!ordersLoading && !ordersError && orders.length > 0 && (

                    <div className="card border-0 shadow-sm">

                        <div className="table-responsive">

                            <table className="table table-hover align-middle mb-0">

                                <thead className="table-light">

                                    <tr>

                                        <th className="px-3">Order Number</th>

                                        <th>Customer</th>

                                        <th>Date</th>

                                        <th>Total</th>

                                        <th>Payment</th>

                                        <th>Order Status</th>

                                        <th>Update Status</th>

                                        <th>Risk Assessment</th>

                                    </tr>

                                </thead>


                                <tbody>

                                    {orders.map((order) => {

                                        const assessment = assessments[order.order_number];

                                        return (

                                            <tr key={order.order_number}>

                                                {/* Order number */}
                                                <td className="px-3">

                                                    <span className="fw-semibold">
                                                        {order.order_number.slice(0, 8)}
                                                    </span>

                                                </td>


                                                {/* Customer */}
                                                <td>

                                                    <div className="fw-semibold">
                                                        {order.full_name}
                                                    </div>

                                                    <small className="text-muted">
                                                        {order.phone_number}
                                                    </small>

                                                </td>


                                                {/* Date */}
                                                <td>
                                                    {formatDate(order.created_at)}
                                                </td>


                                                {/* Total */}
                                                <td className="fw-semibold">
                                                    {formatKES(order.total_amount)}
                                                </td>


                                                {/* Payment status */}
                                                <td>
                                                    {statusBadge(order.payment_status)}
                                                </td>


                                                {/* Order status */}
                                                <td>
                                                    {statusBadge(order.status)}
                                                </td>


                                                {/* Update status */}
                                                <td>

                                                    <select
                                                        className="form-select form-select-sm"
                                                        value={order.status}
                                                        disabled={
                                                            updatingOrder === order.order_number
                                                        }
                                                        onChange={(event) =>
                                                            handleStatusChange(
                                                                order.order_number,
                                                                event.target.value
                                                            )
                                                        }
                                                    >

                                                        {ORDER_STATUSES.map((status) => (

                                                            <option
                                                                key={status}
                                                                value={status}
                                                            >
                                                                {status.charAt(0).toUpperCase() +
                                                                    status.slice(1)}
                                                            </option>

                                                        ))}

                                                    </select>


                                                    {updatingOrder === order.order_number && (
                                                        <small className="text-muted">
                                                            Updating...
                                                        </small>
                                                    )}

                                                </td>


                                                {/* Risk assessment */}
                                                <td style={{ minWidth: "230px" }}>

                                                    <button
                                                        type="button"
                                                        className="btn btn-sm btn-outline-primary"
                                                        onClick={() =>
                                                            handleRiskAssessment(
                                                                order.order_number
                                                            )
                                                        }
                                                        disabled={assessingOrder !== null}
                                                    >

                                                        {assessingOrder === order.order_number
                                                            ? "Assessing..."
                                                            : "Assess Risk"}

                                                    </button>


                                                    {/* Assessment errors */}
                                                    {assessmentErrors[order.order_number] && (

                                                        <div className="text-danger small mt-2">
                                                            {assessmentErrors[order.order_number]}
                                                        </div>

                                                    )}


                                                    {/* Assessment result */}
                                                    {assessment && (

                                                        <div className="mt-2">

                                                            {riskBadge(assessment.risk_level)}


                                                            <div className="small mt-2">

                                                                <strong>
                                                                    Score:
                                                                </strong>{" "}

                                                                {assessment.risk_score}/100

                                                            </div>


                                                            <div className="small text-muted mt-1">

                                                                Assessed:{" "}

                                                                {formatDateTime(
                                                                    assessment.created_at
                                                                )}

                                                            </div>


                                                            <details className="small mt-2">

                                                                <summary>
                                                                    View assessment details
                                                                </summary>


                                                                {assessment.reasons.length > 0 ? (

                                                                    <ul className="mt-2 ps-3">

                                                                        {assessment.reasons.map(
                                                                            (reason, index) => (

                                                                                <li key={index}>
                                                                                    {reason}
                                                                                </li>

                                                                            )
                                                                        )}

                                                                    </ul>

                                                                ) : (

                                                                    <p className="mt-2 text-muted">
                                                                        No risk indicators were detected.
                                                                    </p>

                                                                )}


                                                                <div className="mt-2">

                                                                    <strong>
                                                                        Recommendation:
                                                                    </strong>

                                                                    <p className="mb-0">
                                                                        {assessment.recommendation}
                                                                    </p>

                                                                </div>

                                                            </details>

                                                        </div>

                                                    )}

                                                </td>

                                            </tr>

                                        );

                                    })}

                                </tbody>

                            </table>

                        </div>


                        {/* Table footer */}
                        <div className="card-footer bg-white">

                            <small className="text-muted">
                                Showing {orders.length} order(s).
                            </small>

                        </div>

                    </div>

                )}

            </section>

        </div>

    );

}
