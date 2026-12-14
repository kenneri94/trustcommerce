
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useCart } from "../context/CartContext";

import { formatKES } from "../utils/currency";

import { getProduct } from "../services/productService";
import type { Product } from "../types/product";

function ProductDetails() {
    const { slug } = useParams<{ slug: string }>();

    const [product, setProduct] = useState<Product | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const { addToCart } = useCart();
    const [cartMessage, setCartMessage] = useState("");

    useEffect(() => {
        const loadProduct = async () => {
            if (!slug) return;

            try {
                const data = await getProduct(slug);
                setProduct(data);
            } catch (err) {
                console.error(err);
                setError("Unable to load this product.");
            } finally {
                setLoading(false);
            }
        };

        loadProduct();
    }, [slug]);

    if (loading) {
        return <div className="container py-5">Loading product...</div>;
    }

    if (error || !product) {
        return (
            <div className="container py-5">
                <div className="alert alert-danger">
                    {error || "Product not found."}
                </div>
                <Link to="/" className="btn btn-primary">
                    Back to products
                </Link>
            </div>
        );
    }

    const primaryImage =
        product.images.find((image) => image.is_primary) ??
        product.images[0];

    return (
        <div className="container py-5">
            <Link to="/" className="btn btn-outline-secondary mb-4">
                <i className="bi bi-arrow-left me-2"></i>
                Back to products
            </Link>

            <div className="row g-5">
                <div className="col-md-6">
                    {primaryImage ? (
                        <img
                            src={primaryImage.image}
                            alt={primaryImage.alt_text || product.name}
                            className="img-fluid rounded shadow-sm w-100"
                        />
                    ) : (
                        <div className="product-image-placeholder rounded">
                            <i className="bi bi-image fs-1"></i>
                        </div>
                    )}
                </div>

                <div className="col-md-6">
                    <span className="text-muted">
                        {product.category.name}
                    </span>

                    <h1 className="fw-bold mt-2">{product.name}</h1>

                    {product.brand && (
                        <p className="text-muted">
                            Brand: {product.brand}
                        </p>
                    )}

                    <h3 className="text-primary fw-bold my-4">
                        {formatKES(product.price)}
                    </h3>

                    <p>{product.description}</p>

                    <p>
                        Availability:{" "}
                        <span className={`badge ${
                            product.is_available
                                ? "bg-success"
                                : "bg-secondary"
                        }`}>
                            {product.is_available ? "In Stock" : "Unavailable"}
                        </span>
                    </p>

                    <button
    className="btn btn-primary btn-lg mt-3"
    disabled={!product.is_available}
    onClick={() => {
        const added = addToCart(product);

        setCartMessage(
            added
                ? "Product added to your cart!"
                : "Unable to add more of this product."
        );
    }}
>
    <i className="bi bi-cart-plus me-2"></i>
    Add to Cart
</button>

{cartMessage && (
    <div className="alert alert-info mt-3">
        {cartMessage}
    </div>
)}

                    <p className="text-muted small">
                        SKU: {product.sku}
                    </p>
                </div>
            </div>
        </div>
    );
}

export default ProductDetails;
