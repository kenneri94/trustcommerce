
import { useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";

import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

interface NavbarProps {
    onSearch: (query: string) => void;
}

function Navbar({ onSearch }: NavbarProps) {
    const { user, isAuthenticated, logout } = useAuth();
    const { totalItems } = useCart();
    const location = useLocation();

    const [search, setSearch] = useState("");
    const [menuOpen, setMenuOpen] = useState(false);

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        onSearch(search.trim());
        setMenuOpen(false);
    };

    const closeMenu = () => {
        setMenuOpen(false);
    };

    const isActive = (path: string) => location.pathname === path;

    return (
        <header className="tc-navbar-wrapper">
            <nav className="navbar navbar-expand-xl tc-navbar">
                <div className="container">
                    {/* BRAND */}
                    <Link
                        className="navbar-brand tc-navbar-brand"
                        to="/"
                        onClick={closeMenu}
                    >
                        <span className="tc-brand-icon">
                            <i className="bi bi-shop"></i>
                        </span>

                        <span>
                            TrustCommerce
                            <small>SHOP SMART. SHOP SIMPLE.</small>
                        </span>
                    </Link>

                    {/* MOBILE TOGGLE */}
                    <button
                        className="navbar-toggler tc-navbar-toggler"
                        type="button"
                        aria-controls="mainNavbar"
                        aria-expanded={menuOpen}
                        aria-label="Toggle navigation"
                        onClick={() => setMenuOpen(!menuOpen)}
                    >
                        <i
                            className={`bi ${
                                menuOpen ? "bi-x-lg" : "bi-list"
                            }`}
                        ></i>
                    </button>

                    {/* NAVIGATION */}
                    <div
                        className={`collapse navbar-collapse ${
                            menuOpen ? "show" : ""
                        }`}
                        id="mainNavbar"
                    >
                        {/* MAIN LINKS */}
                        <ul className="navbar-nav tc-nav-links mx-xl-auto">
                            <li className="nav-item">
                                <Link
                                    className={`nav-link ${
                                        isActive("/") ? "active" : ""
                                    }`}
                                    to="/"
                                    onClick={closeMenu}
                                >
                                    Home
                                </Link>
                            </li>

                            <li className="nav-item">
                                <a
                                    className="nav-link"
                                    href="/#categories"
                                    onClick={closeMenu}
                                >
                                    Categories
                                </a>
                            </li>

                            <li className="nav-item">
                                <a
                                    className="nav-link"
                                    href="/#products"
                                    onClick={closeMenu}
                                >
                                    Products
                                </a>
                            </li>

                            {isAuthenticated && (
                                <li className="nav-item">
                                    <Link
                                        className={`nav-link ${
                                            isActive("/my-orders")
                                                ? "active"
                                                : ""
                                        }`}
                                        to="/my-orders"
                                        onClick={closeMenu}
                                    >
                                        My Orders
                                    </Link>
                                </li>
                            )}

                            {user?.is_staff && (
                                <li className="nav-item">
                                    <Link
                                        className="nav-link tc-admin-link"
                                        to="/admin/dashboard"
                                        onClick={closeMenu}
                                    >
                                        <i className="bi bi-speedometer2 me-1"></i>
                                        Admin
                                    </Link>
                                </li>
                            )}
                        </ul>

                        <form
                            className="tc-navbar-search"
                            onSubmit={handleSubmit}
                            role="search"
                        >
                            <i className="bi bi-search"></i>

                            <input
                                type="search"
                                placeholder="Search products..."
                                aria-label="Search products"
                                value={search}
                                onChange={(event) =>
                                    setSearch(event.target.value)
                                }
                            />

                            <button type="submit" aria-label="Submit search">
                                Search
                            </button>
                        </form>

                        <div className="tc-navbar-actions">
                            <Link
                                to="/cart"
                                className="tc-cart-button"
                                onClick={closeMenu}
                                aria-label={`Shopping cart, ${totalItems} items`}
                            >
                                <span className="tc-cart-icon">
                                    <i className="bi bi-bag"></i>

                                    {totalItems > 0 && (
                                        <span className="tc-cart-count">
                                            {totalItems > 99 ? "99+" : totalItems}
                                        </span>
                                    )}
                                </span>

                                <span className="tc-cart-label">Cart</span>
                            </Link>

                            {isAuthenticated ? (
                                <button
                                    type="button"
                                    className="tc-account-button"
                                    onClick={() => {
                                        closeMenu();
                                        void logout();
                                    }}
                                >
                                    <i className="bi bi-box-arrow-right"></i>
                                    <span>Logout</span>
                                </button>
                            ) : (
                                <div className="tc-auth-actions">
                                    <Link
                                        to="/login"
                                        className="tc-login-button"
                                        onClick={closeMenu}
                                    >
                                        Login
                                    </Link>

                                    <Link
                                        to="/register"
                                        className="tc-register-button"
                                        onClick={closeMenu}
                                    >
                                        Create Account
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </nav>
        </header>
    );
}

export default Navbar;
