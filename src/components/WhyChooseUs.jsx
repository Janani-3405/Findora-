import "./WhyChooseUs.css";

function WhyChooseUs() {
  return (
    <section className="why-choose">
      <h2>Why Choose Findora?</h2>
      <p>Making lost and found easier, safer and faster.</p>

      <div className="features-container">

        <div className="feature-card">
          <div className="feature-icon">🔒</div>
          <h3>Secure Platform</h3>
          <p>Your information is handled with care and security.</p>
        </div>

        <div className="feature-card">
          <div className="feature-icon">⚡</div>
          <h3>Quick Search</h3>
          <p>Find lost and found items easily with smart search.</p>
        </div>

        <div className="feature-card">
          <div className="feature-icon">🌍</div>
          <h3>Community Support</h3>
          <p>Connect with people who can help reunite lost items.</p>
        </div>

        <div className="feature-card">
          <div className="feature-icon">🤝</div>
          <h3>Easy Connection</h3>
          <p>Connect with item owners and finders through one platform.</p>
        </div>

      </div>
    </section>
  );
}

export default WhyChooseUs;