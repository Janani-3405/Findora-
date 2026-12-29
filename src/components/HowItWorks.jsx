import "./HowItWorks.css";

function HowItWorks() {
  return (
    <section className="how-it-works">
      <h2>How Findora Works</h2>
      <p>Finding your lost belongings is simple with Findora.</p>

      <div className="steps-container">

        <div className="step-card">
          <div className="step-icon">📝</div>
          <h3>1. Report an Item</h3>
          <p>
            Report your lost or found item by providing its details.
          </p>
        </div>

        <div className="step-card">
          <div className="step-icon">🔍</div>
          <h3>2. Search & Connect</h3>
          <p>
            Search available listings and connect with the right person.
          </p>
        </div>

        <div className="step-card">
          <div className="step-icon">🤝</div>
          <h3>3. Get It Back</h3>
          <p>
            Verify the item details and safely reconnect with your belongings.
          </p>
        </div>

      </div>
    </section>
  );
}

export default HowItWorks;