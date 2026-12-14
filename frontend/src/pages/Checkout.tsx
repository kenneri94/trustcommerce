
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { formatKES } from "../utils/currency";

import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { createOrder } from "../services/orderService";

import type { CreateOrderPayload } from "../types/order";


export default function Checkout() {
    const { cartItems, totalPrice, clearCart } = useCart();
    const { isAuthenticated } = useAuth();
    const navigate = useNavigate();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [formData, setFormData] = useState({
        full_name: "",
        phone_number: "",
        county: "",
        town: "",
        delivery_address: "",
    });

    const handleChange = (
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
        const { name, value } = event.target;

        setFormData((current) => ({
            ...current,
            [name]: value,
        }));
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError("");

        if (cartItems.length === 0) {
            setError("Your shopping cart is empty.");
            return;
        }

        const orderData: CreateOrderPayload = {
            ...formData,
            items: cartItems.map((item) => ({
                product_id: item.product.id,
                quantity: item.quantity,
            })),
        };

        try {
            setLoading(true);

            const order = await createOrder(orderData);

            clearCart();

            navigate("/order-success", {
                state: { order },
            });

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to create your order."
            );
        } finally {
            setLoading(false);
        }
    };

    if (!isAuthenticated) {
        return (
            <div className="container py-5 text-center">
                <h3>Please log in to continue</h3>
                <p>You need an account to place an order.</p>

                <Link to="/login" className="btn btn-primary">
                    Login
                </Link>
            </div>
        );
    }

    if (cartItems.length === 0) {
        return (
            <div className="container py-5 text-center">
                <h3>Your cart is empty</h3>

                <Link to="/" className="btn btn-primary mt-3">
                    Continue Shopping
                </Link>
            </div>
        );
    }

    return (
        <div className="container py-5">
            <div className="row g-4">

                <div className="col-lg-7">
                    <div className="card shadow-sm border-0">
                        <div className="card-body p-4">

                            <h3 className="mb-4">
                                Delivery Information
                            </h3>

                            {error && (
                                <div className="alert alert-danger">
                                    {error}
                                </div>
                            )}

                            <form onSubmit={handleSubmit}>

                                <div className="mb-3">
                                    <label className="form-label">
                                        Full Name
                                    </label>

                                    <input
                                        type="text"
                                        name="full_name"
                                        className="form-control"
                                        value={formData.full_name}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="mb-3">
                                    <label className="form-label">
                                        Phone Number
                                    </label>

                                    <input
                                        type="tel"
                                        name="phone_number"
                                        className="form-control"
                                        placeholder="e.g. 0712345678"
                                        value={formData.phone_number}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="row">
                                    <div className="col-md-6 mb-3">
                                        <label className="form-label">
                                            County
                                        </label>

                                        <input
                                            type="text"
                                            name="county"
                                            className="form-control"
                                            value={formData.county}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>

                                    <div className="col-md-6 mb-3">
                                        <label className="form-label">
                                            Town
                                        </label>

                                        <input
                                            type="text"
                                            name="town"
                                            className="form-control"
                                            value={formData.town}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="mb-4">
                                    <label className="form-label">
                                        Delivery Address
                                    </label>

                                    <textarea
                                        name="delivery_address"
                                        className="form-control"
                                        rows={3}
                                        value={formData.delivery_address}
                                        onChange={handleChange}
                                        placeholder="Enter your estate, building, street or other delivery directions"
                                        required
                                    />
                                </div>

                                <button
                                    type="submit"
                                    className="btn btn-primary btn-lg w-100"
                                    disabled={loading}
                                >
                                    {loading
                                        ? "Processing..."
                                        : "Place Order"}
                                </button>

                            </form>
                        </div>
                    </div>
                </div>

                <div className="col-lg-5">
                    <div className="card shadow-sm border-0">
                        <div className="card-body p-4">

                            <h4 className="mb-4">
                                Order Summary
                            </h4>

                            {cartItems.map((item) => (
                                <div
                                    key={item.product.id}
                                    className="d-flex justify-content-between mb-3"
                                >
                                    <div>
                                        <strong>
                                            {item.product.name}
                                        </strong>

                                        <div className="text-muted small">
                                            Quantity: {item.quantity}
                                        </div>
                                    </div>

                                    <span>
                                        {formatKES(Number(item.product.price) * item.quantity)}
                                    </span>
                                </div>
                            ))}

                            <hr />

                            <div className="d-flex justify-content-between">
                                <span>Subtotal</span>

                                <strong>
                                    {formatKES(totalPrice)}
                                </strong>
                            </div>

                            <div className="d-flex justify-content-between mt-2">
                                <span>Delivery fee</span>
                                <span>Calculated by server</span>
                            </div>

                            <hr />

                            <p className="text-muted small mb-0">
                                Your final total will be calculated by
                                the server when your order is created.
                            </p>

                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}
