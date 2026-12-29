import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Navbar from "./Navbar";
import Footer from "./Footer";

function ProtectedRoute({ children, adminOnly = false }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <>
        <Navbar />
        <section className="status-page">
          <div className="spinner" />
          <p>Checking your account...</p>
        </section>
        <Footer />
      </>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (adminOnly && !isAdmin) {
    return (
      <>
        <Navbar />
        <section className="status-page">
          <h1>Access Denied</h1>
          <p>You need an administrator account to view this page.</p>
          <Link to="/" className="btn-primary">
            Back to Home
          </Link>
        </section>
        <Footer />
      </>
    );
  }

  return children;
}

export default ProtectedRoute;
