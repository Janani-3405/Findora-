
import { Link } from "react-router-dom";
import "./Hero.css";

function Hero() {
  return (
    <section className="hero">
      <div className="hero-content">
        <h1>
          Lost Something?
          <br />
          Let's Find It Together.
        </h1>

        <p>
          Findora helps you reconnect with your lost belongings.
          Search reported items or help someone find theirs.
        </p>

        <div className="hero-buttons">
          <Link to="/browse" className="hero-btn">
            Find Lost Items
          </Link>

          <Link to="/report" className="hero-btn">
            Report Found Item
          </Link>
        </div>
      </div>
    </section>
  );
}

export default Hero;
