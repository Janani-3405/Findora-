import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Footer.css";

function Footer() {
  const { isAuthenticated, isAdmin } = useAuth();

  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-about">
          <h2>FINDORA</h2>
          <p>
            Helping people reconnect with their lost belongings. Together, we
            make lost and found simple, safe, and fast.
          </p>
        </div>

        <div className="footer-links">
          <h3>Quick Links</h3>
          <Link to="/">Home</Link>
          <Link to="/browse">Browse Items</Link>
          <Link to="/report">Report Item</Link>
          {isAuthenticated ? (
            <>
              <Link to="/profile">My Profile</Link>
              {isAdmin && <Link to="/admin">Admin Dashboard</Link>}
            </>
          ) : (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register">Register</Link>
            </>
          )}
        </div>

        <div className="footer-contact">
          <h3>Contact Us</h3>
          <p>Email: support@findora.com</p>
          <p>Location: Chennai, India</p>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© 2026 Findora. All Rights Reserved.</p>
      </div>
    </footer>
  );
}

export default Footer;
