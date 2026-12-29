import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

function NotFound() {
  return (
    <>
      <Navbar />
      <section className="status-page">
        <div className="status-emoji">🔍</div>
        <h1>404 — Page Not Found</h1>
        <p>The page you are looking for doesn't exist or has been moved.</p>
        <Link to="/" className="btn-primary">
          Back to Home
        </Link>
      </section>
      <Footer />
    </>
  );
}

export default NotFound;
