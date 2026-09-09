import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

interface ProtectedRouteProps {
	children: ReactNode;
	requireAdminRole?: boolean;
}

export default function ProtectedRoute({ children, requireAdminRole = false }: ProtectedRouteProps) {
	const { user, isLoading } = useAuth();

	if (isLoading) {
		return (
			<div className="fullscreen-loader">
				<span className="loading-dot" />
				<span className="loading-dot" />
				<span className="loading-dot" />
			</div>
		);
	}

	if (!user) return <Navigate to="/login" replace />;
	if (requireAdminRole && user.role !== "admin") return <Navigate to="/" replace />;

	return <>{children}</>;
}
