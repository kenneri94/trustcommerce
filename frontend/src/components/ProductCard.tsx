
import type { Product } from "../types/product";
import { Link } from "react-router-dom";
import { formatKES } from "../utils/currency";

interface ProductCardProps {
    product: Product;
}

function ProductCard({ product }: ProductCardProps) {
    const primaryImage =
        product.images.find((image) => image.is_primary) ??
        product.images[0];

    return (
        <div className="card product-card h-100">
            <Link
                to={`/products/${product.slug}`}
                className="product-card-image-link"
            >
                <div className="product-card-image-wrapper">
                    {primaryImage ? (
                        <img
                            src={primaryImage.image}
                            className="product-image"
                            alt={primaryImage.alt_text || product.name}
                            loading="lazy"
                        />
                    ) : (
                        <div className="product-image-placeholder">
                            <i className="bi bi-image"></i>
                        </div>
                    )}
                </div>
            </Link>

            <div className="card-body product-card-body">
                <small className="product-category">
                    {product.category.name}
                </small>

                <h5 className="product-title">
                    {product.name}
                </h5>

                <p className="product-description">
                    {product.description}
                </p>

                <div className="product-card-bottom">
                    <h5 className="product-price">
                        {formatKES(product.price)}
                    </h5>

                    <span
                        className={`badge product-stock ${
                            product.is_available
                                ? "bg-success"
                                : "bg-secondary"
                        }`}
                    >
                        {product.is_available
                            ? "In Stock"
                            : "Unavailable"}
                    </span>

                    <Link
                        to={`/products/${product.slug}`}
                        className="btn btn-outline-primary product-view-button"
                    >
                        View Product
                        <i className="bi bi-arrow-right ms-2"></i>
                    </Link>
                </div>
            </div>
        </div>
    );
}

export default ProductCard;
