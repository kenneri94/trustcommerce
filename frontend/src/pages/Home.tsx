import { useEffect, useState } from "react";

import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import ProductCard from "../components/ProductCard";

import {
    getProducts,
    getCategories,
    searchProducts,
} from "../services/productService";

import type { Product, Category } from "../types/product";

function Home() {
    const [products, setProducts] = useState<Product[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [selectedCategory, setSelectedCategory] = useState<number | null>(
        null
    );

    const loadProducts = async (query = "") => {
        setLoading(true);
        setError("");

        try {
            const data = query
                ? await searchProducts(query)
                : await getProducts();

            setProducts(data);
            setSelectedCategory(null);
        } catch (err) {
            console.error(err);
            setError("Unable to load products. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const loadHomeData = async () => {
            try {
                const [productData, categoryData] = await Promise.all([
                    getProducts(),
                    getCategories(),
                ]);

                setProducts(productData);
                setCategories(categoryData);
            } catch (err) {
                console.error(err);
                setError("Unable to load storefront data.");
            } finally {
                setLoading(false);
            }
        };

        loadHomeData();
    }, []);

    const displayedProducts = selectedCategory
        ? products.filter(
              (product) => product.category.id === selectedCategory
          )
        : products;

    const selectedCategoryName = categories.find(
        (category) => category.id === selectedCategory
    )?.name;

    return (
        <>
            <Navbar onSearch={loadProducts} />

            {/* HERO */}
            <section className="tc-hero">
                <div className="container">
                    <div className="row align-items-center g-5">
                        <div className="col-lg-7">
                            <span className="tc-hero-label">
                                <i className="bi bi-stars me-2"></i>
                                YOUR EVERYDAY SHOPPING DESTINATION
                            </span>

                            <h1 className="tc-hero-title">
                                Find what you need.
                                <span> Love what you get.</span>
                            </h1>

                            <p className="tc-hero-description">
                                Discover quality products, explore great
                                finds and enjoy a convenient shopping
                                experience with TrustCommerce.
                            </p>

                            <div className="d-flex flex-wrap gap-3 mt-4">
                                <a
                                    href="#products"
                                    className="btn tc-btn-primary btn-lg"
                                >
                                    Shop Now
                                    <i className="bi bi-arrow-right ms-2"></i>
                                </a>

                                <a
                                    href="#categories"
                                    className="btn tc-btn-outline btn-lg"
                                >
                                    Explore Categories
                                </a>
                            </div>

                            <div className="tc-hero-note mt-4">
                                <i className="bi bi-shield-check me-2"></i>
                                A simpler way to shop online.
                            </div>
                        </div>

                        <div className="col-lg-5">
                            <div className="tc-hero-art">
                                <div className="tc-hero-circle"></div>

                                <div className="tc-hero-bag">
                                    <i className="bi bi-bag-heart"></i>
                                </div>

                                <div className="tc-floating-card tc-floating-top">
                                    <i className="bi bi-box-seam"></i>
                                    <span>
                                        <strong>Great finds</strong>
                                        <small>Explore our collection</small>
                                    </span>
                                </div>

                                <div className="tc-floating-card tc-floating-bottom">
                                    <i className="bi bi-cart-check"></i>
                                    <span>
                                        <strong>Easy shopping</strong>
                                        <small>Shop at your convenience</small>
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* BENEFITS */}
            <section className="tc-benefits">
                <div className="container">
                    <div className="row g-4">
                        <div className="col-12 col-md-4">
                            <div className="tc-benefit">
                                <i className="bi bi-grid"></i>
                                <div>
                                    <h6>Great Selection</h6>
                                    <p>Explore products across categories.</p>
                                </div>
                            </div>
                        </div>

                        <div className="col-12 col-md-4">
                            <div className="tc-benefit">
                                <i className="bi bi-shield-check"></i>
                                <div>
                                    <h6>Convenient Shopping</h6>
                                    <p>A simple and straightforward experience.</p>
                                </div>
                            </div>
                        </div>

                        <div className="col-12 col-md-4">
                            <div className="tc-benefit">
                                <i className="bi bi-truck"></i>
                                <div>
                                    <h6>Delivery Information</h6>
                                    <p>Clear delivery details at checkout.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* CATEGORIES */}
            <section id="categories" className="tc-section">
                <div className="container">
                    <div className="tc-section-heading">
                        <div>
                            <span className="tc-eyebrow">EXPLORE OUR STORE</span>
                            <h2>Shop by Category</h2>
                            <p>Find products that match what you are looking for.</p>
                        </div>

                        <button
                            type="button"
                            className="btn tc-text-button"
                            onClick={() => loadProducts()}
                        >
                            View all products
                            <i className="bi bi-arrow-right ms-2"></i>
                        </button>
                    </div>

                    <div className="tc-category-list">
                        <button
                            type="button"
                            className={`tc-category-chip ${
                                selectedCategory === null ? "active" : ""
                            }`}
                            onClick={() => setSelectedCategory(null)}
                        >
                            <i className="bi bi-grid-fill"></i>
                            All Products
                        </button>

                        {categories.map((category) => (
                            <button
                                type="button"
                                key={category.id}
                                className={`tc-category-chip ${
                                    selectedCategory === category.id
                                        ? "active"
                                        : ""
                                }`}
                                onClick={() =>
                                    setSelectedCategory(category.id)
                                }
                            >
                                {category.name}
                            </button>
                        ))}
                    </div>
                </div>
            </section>

            {/* PRODUCTS */}
            <section id="products" className="tc-products-section">
                <div className="container">
                    <div className="tc-section-heading">
                        <div>
                            <span className="tc-eyebrow">OUR COLLECTION</span>
                            <h2>
                                {selectedCategoryName || "Explore Our Products"}
                            </h2>
                            <p>
                                Discover products available in our store.
                            </p>
                        </div>

                        {!loading && !error && (
                            <span className="tc-product-count">
                                {displayedProducts.length} products
                            </span>
                        )}
                    </div>

                    {loading && (
                        <div className="text-center py-5">
                            <div
                                className="spinner-border text-primary"
                                role="status"
                            >
                                <span className="visually-hidden">
                                    Loading...
                                </span>
                            </div>
                            <p className="text-muted mt-3">
                                Loading our products...
                            </p>
                        </div>
                    )}

                    {!loading && error && (
                        <div className="alert alert-danger">
                            <i className="bi bi-exclamation-circle me-2"></i>
                            {error}
                            <button
                                type="button"
                                className="btn btn-sm btn-outline-danger ms-3"
                                onClick={() => loadProducts()}
                            >
                                Try again
                            </button>
                        </div>
                    )}

                    {!loading && !error && displayedProducts.length === 0 && (
                        <div className="tc-empty-state">
                            <i className="bi bi-search"></i>
                            <h5>No products found</h5>
                            <p>Try another category or search term.</p>
                            <button
                                type="button"
                                className="btn tc-btn-primary"
                                onClick={() => loadProducts()}
                            >
                                View all products
                            </button>
                        </div>
                    )}

                    {!loading && !error && displayedProducts.length > 0 && (
                        <div className="row g-4">
                            {displayedProducts.map((product) => (
                                <div
                                    className="col-12 col-sm-6 col-lg-4 col-xl-3"
                                    key={product.id}
                                >
                                    <ProductCard product={product} />
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* SHOPPING CTA */}
            <section className="tc-cta-section">
                <div className="container">
                    <div className="tc-cta">
                        <div>
                            <span>READY TO EXPLORE?</span>
                            <h2>Your next great find is waiting.</h2>
                            <p>
                                Browse our collection and discover something
                                useful today.
                            </p>
                        </div>

                        <a href="#products" className="btn tc-cta-button">
                            Start Shopping
                            <i className="bi bi-arrow-right ms-2"></i>
                        </a>
                    </div>
                </div>
            </section>

            {/* FOOTER */}
            <footer className="tc-footer">
                <div className="container">
                    <div className="row g-4 py-5">
                        <div className="col-lg-5">
                            <Link to="/" className="tc-footer-brand">
                                <i className="bi bi-shop me-2"></i>
                                TrustCommerce
                            </Link>

                            <p className="tc-footer-description">
                                Making everyday online shopping simpler.
                                Discover products and shop with convenience.
                            </p>
                        </div>

                        <div className="col-6 col-lg-2">
                            <h6>Explore</h6>
                            <a href="#products">Products</a>
                            <a href="#categories">Categories</a>
                        </div>

                        <div className="col-6 col-lg-2">
                            <h6>Your Account</h6>
                            <a href="/login">Login</a>
                            <a href="/register">Create account</a>
                            <Link to="/my-orders">My Orders</Link>
                        </div>

                        <div className="col-lg-3">
                            <h6>Shopping</h6>
                            <Link to="/cart">Shopping Cart</Link>
                            <p className="tc-footer-note">
                                Shop conveniently with TrustCommerce.
                            </p>
                        </div>
                    </div>

                    <div className="tc-footer-bottom">
                        <span>
                            © {new Date().getFullYear()} TrustCommerce.
                            All rights reserved.
                        </span>

                        <span>Built for convenient online shopping.</span>
                    </div>
                </div>
            </footer>
        </>
    );
}

export default Home;