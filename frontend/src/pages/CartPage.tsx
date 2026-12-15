
import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";

import { formatKES } from "../utils/currency";

function CartPage() {
    const {
        cartItems,
        totalItems,
        totalPrice,
        removeFromCart,
        updateQuantity,
        clearCart,
    } = useCart();

    if (cartItems.length === 0) {
        return (
            <div className="container py-5 text-center">
                <i className="bi bi-cart3 display-1 text-muted"></i>
                <h2 className="mt-3">Your cart is empty</h2>
                <p className="text-muted">
                    You have not added any products yet.
                </p>
                <Link to="/" className="btn btn-primary mt-3">
                    Continue Shopping
                </Link>
            </div>
        );
    }

    return (
        <div className="container py-5">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2 className="fw-bold">Shopping Cart</h2>
                <button
                    className="btn btn-clear-cart"
                    onClick={clearCart}
                >
                    <i className="bi bi-trash3 me-2"></i>
                    Clear Cart
                </button>
            </div>

            <div className="row g-4">
                <div className="col-lg-8">
                    {cartItems.map((item) => {
                        const image =
                            item.product.images.find(
                                (img) => img.is_primary
                            ) ?? item.product.images[0];

                        return (
                            <div
                                className="card border-0 shadow-sm mb-3"
                                key={item.product.id}
                            >
                                <div className="card-body">
                                    <div className="row align-items-center g-3">
                                        <div className="col-4 col-md-3">
                                            {image ? (
                                                <img
                                                    src={image.image}
                                                    alt={image.alt_text || item.product.name}
                                                    className="img-fluid rounded"
                                                />
                                            ) : (
                                                <div className="product-image-placeholder rounded">
                                                    <i className="bi bi-image fs-2"></i>
                                                </div>
                                            )}
                                        </div>

                                        <div className="col-8 col-md-9">
                                            <h5>{item.product.name}</h5>

                                            <p className="text-primary fw-bold">
                                                {formatKES(item.product.price)}
                                            </p>

                                            <div className="d-flex flex-wrap align-items-center gap-2">
                                                <button
                                                    className="btn btn-outline-secondary btn-sm"
                                                    onClick={() =>
                                                        updateQuantity(
                                                            item.product.id,
                                                            item.quantity - 1
                                                        )
                                                    }
                                                >
                                                    -
                                                </button>

                                                <span>{item.quantity}</span>

                                                <button
                                                    className="btn btn-outline-secondary btn-sm"
                                                    disabled={
                                                        item.quantity >=
                                                        item.product.stock_quantity
                                                    }
                                                    onClick={() =>
                                                        updateQuantity(
                                                            item.product.id,
                                                            item.quantity + 1
                                                        )
                                                    }
                                                >
                                                    +
                                                </button>

                                                <button
                                                    className="btn btn-remove-item"
                                                    onClick={() =>
                                                        removeFromCart(item.product.id)
                                                    }
                                                >
                                                    <i className="bi bi-trash3 me-1"></i>
                                                    Remove
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="col-lg-4">
                    <div className="card border-0 shadow-sm">
                        <div className="card-body">
                            <h4 className="fw-bold mb-4">Order Summary</h4>

                            <div className="d-flex justify-content-between mb-3">
                                <span>Items ({totalItems})</span>
                                <span>
                                    {formatKES(totalPrice)}
                                </span>
                            </div>

                            <div className="d-flex justify-content-between border-top pt-3">
                                <strong>Total</strong>
                                <strong className="text-primary">
                                    KES {totalPrice.toLocaleString("en-KE")}
                                </strong>
                            </div>

                            <p className="text-muted small mt-3">
                                Delivery fees will be calculated at checkout.
                            </p>

                            <Link
    to="/checkout"
    className="btn btn-primary btn-lg w-100"
>
    Proceed to Checkout
    <i className="bi bi-arrow-right ms-2"></i>
</Link>

                            <Link
                                to="/"
                                className="btn btn-outline-secondary w-100 mt-2"
                            >
                                Continue Shopping
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default CartPage;
