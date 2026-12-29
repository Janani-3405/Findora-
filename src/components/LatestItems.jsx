import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { itemsAPI } from "../services/api";
import {
  formatDate,
  getItemDisplayEmoji,
  isImageUrl,
} from "../utils/itemHelpers";
import "./LatestItems.css";

function LatestItems() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadLatestItems = async () => {
      try {
        const data = await itemsAPI.getAll({ limit: 6 });
        if (active) {
          setItems(Array.isArray(data) ? data : []);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Unable to load recent items.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadLatestItems();
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="latest-items">
      <h2>Latest Lost &amp; Found Items</h2>
      <p>Recently reported items from our community</p>

      {loading ? (
        <div className="inline-state">
          <div className="spinner" />
          <p>Loading latest items...</p>
        </div>
      ) : error ? (
        <div className="inline-state error-box">
          <p>{error}</p>
        </div>
      ) : items.length === 0 ? (
        <div className="inline-state empty-box">
          <p>No items have been reported yet. Be the first to post!</p>
          <Link to="/report" className="btn-primary">
            Report an Item
          </Link>
        </div>
      ) : (
        <>
          <div className="items-container">
            {items.map((item) => (
              <div className="item-card" key={item._id}>
                <div className="item-image">
                  {isImageUrl(item.image) ? (
                    <img src={item.image} alt={item.name} />
                  ) : (
                    <span>{getItemDisplayEmoji(item)}</span>
                  )}
                </div>

                <div className="badge-row">
                  <span className={`badge ${item.status.toLowerCase()}`}>
                    {item.status}
                  </span>
                  {item.resolved && (
                    <span className="badge resolved">Resolved</span>
                  )}
                </div>

                <h3>{item.name}</h3>
                <p className="item-desc">{item.description}</p>
                <p className="item-meta">
                  📍 {item.location} · 📅 {formatDate(item.date)}
                </p>

                <Link to={`/item/${item._id}`} className="item-view-link">
                  View Details
                </Link>
              </div>
            ))}
          </div>

          <div className="latest-footer">
            <Link to="/browse" className="btn-outline">
              Browse All Items →
            </Link>
          </div>
        </>
      )}
    </section>
  );
}

export default LatestItems;
