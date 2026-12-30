import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";
import { roleHome } from "@/config/roleHome";
export const ProtectedRoute = ({ allowedRoles }) => {
    const { isAuthenticated, user } = useAuthStore();
    const location = useLocation();
    if (!isAuthenticated || !user) {
        return <Navigate to="/login" state={{ from: location }} replace/>;
    }
    if (user.account_status !== "APPROVED") {
        return <Navigate to="/application-status" replace/>;
    }
    if (allowedRoles && !allowedRoles.includes(user.role)) {
        return <Navigate to={roleHome[user.role]} replace/>;
    }
    return <Outlet />;
};
export const GuestRoute = () => {
    const { isAuthenticated, user } = useAuthStore();
    if (isAuthenticated && user) {
        if (user.account_status !== "APPROVED") {
            return <Navigate to="/application-status" replace/>;
        }
        return <Navigate to={roleHome[user.role]} replace/>;
    }
    return <Outlet />;
};
export const StatusRoute = () => {
    const { isAuthenticated, user } = useAuthStore();
    if (!isAuthenticated || !user) {
        return <Navigate to="/login" replace/>;
    }
    if (user.account_status === "APPROVED") {
        return <Navigate to={roleHome[user.role]} replace/>;
    }
    return <Outlet />;
};
