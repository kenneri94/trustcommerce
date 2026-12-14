
import { Link, useLocation } from "react-router-dom";
import type { Order } from "../types/order";

import { formatKES } from "../utils/currency";

interface LocationState {
    order?: Order;
}

export default function OrderSuccess() {
    const location = useLocation();
    const state = location.state as LocationState | null;

    const order = state?.order;

    if (!order) {
        return (
            <div className="container py-5 text-center">
                <h3>Order information unavailable</h3>

                <Link to="/" className="btn btn-primary mt-3">
                    Return Home
                </Link>
            </div>
        );
    }

    return (
        <div className="container py-5">
            <div className="card shadow-sm border-0 mx-auto"
                style={{ maxWidth: "650px" }}>

                <div className="card-body text-center p-5">

                    <i className="bi bi-check-circle-fill text-success display-1"></i>

                    <h2 className="mt-3">
                        Order Placed Successfully!
                    </h2>

                    <p className="text-muted">
                        Thank you for shopping with TrustCommerce.
                    </p>

                    <hr />

                    <p>
                        Order Number:
                    </p>

                    <h5 className="text-primary">
                        {order.order_number}
                    </h5>

                    <p className="mt-3">
                        Payment Status:{" "}
                        <strong>{order.payment_status}</strong>
                    </p>

                    <h4 className="mt-3">
                        {formatKES(order.total_amount)}
                    </h4>

                    <Link to="/" className="btn btn-primary mt-4">
                        Continue Shopping
                    </Link>

                </div>
            </div>
        </div>
    );
}
