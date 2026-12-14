
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function StaffRoute() {
    const { user, isLoading, isAuthenticated } = useAuth();

    // Wait until authentication has been checked.
    if (isLoading) {
        return (
            <div className="container py-5 text-center">
                <div className="spinner-border" role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
                <p className="mt-3">Checking permissions...</p>
            </div>
        );
    }

    // Redirect visitors who are not logged in.
    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    // Redirect customers who are not staff.
    if (!user?.is_staff) {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
}

export default StaffRoute;
