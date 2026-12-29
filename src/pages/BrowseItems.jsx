import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { itemsAPI } from "../services/api";
import {
  CATEGORIES,
  formatDate,
  getItemDisplayEmoji,
  getOwnerId,
  isImageUrl,
} from "../utils/itemHelpers";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import "./BrowseItems.css";

function BrowseItems() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin, toggleSavedItem } = useAuth();
  const { showToast } = useToast();

  const search = searchParams.get("search") || "";
  const status = searchParams.get("status") || "All Items";
  const category = searchParams.get("category") || "All Categories";
  const sort = searchParams.get("sort") || "newest";

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [savingId, setSavingId] = useState(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const data = await itemsAPI.getAll({ search, status, category, sort });
        if (active) {
          setItems(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Failed to load items.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, status, category, sort]);

  const updateParams = (nextSearch, nextStatus, nextCategory, nextSort) => {
    const next = {};
    if (nextSearch) next.search = nextSearch;
    if (nextStatus !== "All Items") next.status = nextStatus;
    if (nextCategory !== "All Categories") next.category = nextCategory;
    if (nextSort && nextSort !== "newest") next.sort = nextSort;
    setSearchParams(next, { replace: true });
  };

  const handleResetFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const handleToggleSave = async (itemId) => {
    if (!isAuthenticated) {
      showToast("Please login to save items to your watchlist.", "info");
      navigate("/login");
      return;
    }

    setSavingId(itemId);
    try {
      const data = await toggleSavedItem(itemId);
      showToast(data.message, data.saved ? "success" : "info");
    } catch (err) {
      showToast(err.message || "Failed to update saved list.", "error");
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (itemId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this item report?"
    );
    if (!confirmed) return;

    setDeletingId(itemId);
    try {
      await itemsAPI.remove(itemId);
      setItems((prev) => prev.filter((item) => item._id !== itemId));
      showToast("Item deleted successfully!", "success");
    } catch (err) {
      showToast(err.message || "Failed to delete item.", "error");
    } finally {
      setDeletingId(null);
    }
  };

  const savedSet = new Set(user?.savedItems || []);

  const hasActiveFilters =
    search.trim() !== "" ||
    status !== "All Items" ||
    category !== "All Categories" ||
    sort !== "newest";

  return (
    <>
      <Navbar />

      <section className="browse-page">
        <div className="browse-header">
          <h1>Explore Lost &amp; Found Items</h1>
          <p>Search, sort, bookmark, and discover items reported by our community.</p>
        </div>

        <div className="browse-search">
          <input
            type="text"
            placeholder="Search by name, description, or location..."
            value={search}
            onChange={(e) =>
              updateParams(e.target.value, status, category, sort)
            }
          />
          {hasActiveFilters && (
            <button
              type="button"
              className="clear-filters-btn"
              onClick={handleResetFilters}
            >
              Clear
            </button>
          )}
        </div>

        <div className="browse-filters">
          <select
            value={status}
            onChange={(e) =>
              updateParams(search, e.target.value, category, sort)
            }
          >
            <option value="All Items">All Statuses</option>
            <option value="Active">Active Only</option>
            <option value="Lost">Lost</option>
            <option value="Found">Found</option>
            <option value="Resolved">Resolved</option>
          </select>

          <select
            value={category}
            onChange={(e) =>
              updateParams(search, status, e.target.value, sort)
            }
          >
            <option value="All Categories">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) =>
              updateParams(search, status, category, e.target.value)
            }
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
            <option value="name">Sort: Name (A–Z)</option>
          </select>
        </div>

        {error && <div className="alert alert-error browse-alert">{error}</div>}

        {loading ? (
          <div className="inline-state">
            <div className="spinner" />
            <p>Loading items...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="inline-state empty-box">
            <h3>No items found!</h3>
            <p>
              {hasActiveFilters
                ? "Try adjusting your search or filter criteria."
                : "No items have been reported yet."}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                className="btn-primary"
                onClick={handleResetFilters}
              >
                Reset Filters
              </button>
            ) : (
              <Link to="/report" className="btn-primary">
                Report an Item
              </Link>
            )}
          </div>
        ) : (
          <>
            <p className="results-count">
              Showing {items.length} {items.length === 1 ? "item" : "items"}
            </p>

            <div className="browse-items-container">
              {items.map((item) => {
                const canManage =
                  Boolean(user) &&
                  (isAdmin || getOwnerId(item) === user.id);
                const isSaved = savedSet.has(item._id);

                return (
                  <div className="browse-card" key={item._id}>
                    <div className="browse-image">
                      {isImageUrl(item.image) ? (
                        <img src={item.image} alt={item.name} />
                      ) : (
                        <span>{getItemDisplayEmoji(item)}</span>
                      )}
                      <button
                        type="button"
                        className={`save-icon-btn ${isSaved ? "saved" : ""}`}
                        aria-label={isSaved ? "Remove bookmark" : "Save item"}
                        title={isSaved ? "Saved" : "Save item"}
                        disabled={savingId === item._id}
                        onClick={() => handleToggleSave(item._id)}
                      >
                        {isSaved ? "❤️" : "🤍"}
                      </button>
                    </div>

                    <div className="badge-row">
                      <span className={`badge ${item.status.toLowerCase()}`}>
                        {item.status}
                      </span>
                      <span className="badge category">{item.category}</span>
                      {item.resolved && (
                        <span className="badge resolved">Resolved</span>
                      )}
                    </div>

                    <h3>{item.name}</h3>
                    <p className="browse-desc">{item.description}</p>
                    <p className="browse-meta">
                      📍 {item.location} · 📅 {formatDate(item.date)}
                    </p>

                    <div className="browse-card-actions">
                      <Link to={`/item/${item._id}`} className="view-btn">
                        View Details
                      </Link>

                      {canManage && (
                        <button
                          type="button"
                          className="browse-delete-btn"
                          disabled={deletingId === item._id}
                          onClick={() => handleDelete(item._id)}
                        >
                          {deletingId === item._id ? "Deleting..." : "Delete"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      <Footer />
    </>
  );
}

export default BrowseItems;
