import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useToast } from "../context/ToastContext";
import { claimsAPI, itemsAPI } from "../services/api";
import { formatDate, getOwnerName } from "../utils/itemHelpers";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import "./Admin.css";

const CLAIM_BADGE_CLASS = {
  Pending: "claim-pending",
  Approved: "found",
  Rejected: "lost",
};

function Admin() {
  const { showToast } = useToast();

  const [dashboard, setDashboard] = useState({
    stats: {
      totalItems: 0,
      lostItems: 0,
      foundItems: 0,
      resolvedItems: 0,
      totalUsers: 0,
      totalClaims: 0,
      pendingClaims: 0,
    },
    items: [],
    users: [],
    claims: [],
  });
  const [activeTab, setActiveTab] = useState("items");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const recomputeStats = (items, users, claims) => ({
    totalItems: items.length,
    lostItems: items.filter((i) => i.status === "Lost").length,
    foundItems: items.filter((i) => i.status === "Found").length,
    resolvedItems: items.filter((i) => i.resolved).length,
    totalUsers: users.length,
    totalClaims: claims.length,
    pendingClaims: claims.filter((c) => c.status === "Pending").length,
  });

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await itemsAPI.getAdminDashboard();
      setDashboard({
        stats: data.stats,
        items: data.items || [],
        users: data.users || [],
        claims: data.claims || [],
      });
    } catch (err) {
      setError(err.message || "Failed to load admin dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    const fetchInitial = async () => {
      try {
        const data = await itemsAPI.getAdminDashboard();
        if (active) {
          setDashboard({
            stats: data.stats,
            items: data.items || [],
            users: data.users || [],
            claims: data.claims || [],
          });
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Failed to load admin dashboard.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchInitial();
    return () => {
      active = false;
    };
  }, []);

  const handleToggleResolved = async (item) => {
    setBusyId(item._id);
    try {
      const data = await itemsAPI.update(item._id, {
        resolved: !item.resolved,
      });
      setDashboard((prev) => {
        const nextItems = prev.items.map((existing) =>
          existing._id === item._id ? data.item : existing
        );
        return {
          ...prev,
          items: nextItems,
          stats: recomputeStats(nextItems, prev.users, prev.claims),
        };
      });
      showToast(
        data.item.resolved ? "Item marked resolved." : "Item reopened.",
        "success"
      );
    } catch (err) {
      showToast(err.message || "Failed to update item.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteItem = async (itemId) => {
    const confirmed = window.confirm("Delete this reported item permanently?");
    if (!confirmed) return;

    setBusyId(itemId);
    try {
      await itemsAPI.remove(itemId);
      setDashboard((prev) => {
        const nextItems = prev.items.filter((i) => i._id !== itemId);
        const nextClaims = prev.claims.filter((c) => c.item?._id !== itemId);
        return {
          ...prev,
          items: nextItems,
          claims: nextClaims,
          stats: recomputeStats(nextItems, prev.users, nextClaims),
        };
      });
      showToast("Item deleted successfully.", "success");
    } catch (err) {
      showToast(err.message || "Failed to delete item.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleRespondClaim = async (claimId, status) => {
    setBusyId(claimId);
    try {
      const data = await claimsAPI.respond(claimId, { status });
      setDashboard((prev) => {
        const nextClaims = prev.claims.map((c) => {
          if (c._id === claimId) return data.claim;
          if (
            status === "Approved" &&
            c.item?._id === data.claim.item?._id &&
            c.status === "Pending"
          ) {
            return { ...c, status: "Rejected" };
          }
          return c;
        });
        const nextItems =
          status === "Approved" && data.claim.item?._id
            ? prev.items.map((item) =>
                item._id === data.claim.item._id
                  ? { ...item, resolved: true }
                  : item
              )
            : prev.items;

        return {
          ...prev,
          items: nextItems,
          claims: nextClaims,
          stats: recomputeStats(nextItems, prev.users, nextClaims),
        };
      });
      showToast(data.message, "success");
    } catch (err) {
      showToast(err.message || "Failed to update claim.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const normalizedQuery = query.trim().toLowerCase();

  const filteredItems = dashboard.items.filter((item) => {
    if (!normalizedQuery) return true;
    return (
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.location.toLowerCase().includes(normalizedQuery) ||
      item.category.toLowerCase().includes(normalizedQuery) ||
      getOwnerName(item).toLowerCase().includes(normalizedQuery)
    );
  });

  const filteredClaims = dashboard.claims.filter((claim) => {
    if (!normalizedQuery) return true;
    return (
      (claim.item?.name || "").toLowerCase().includes(normalizedQuery) ||
      (claim.claimant?.name || "").toLowerCase().includes(normalizedQuery) ||
      (claim.itemOwner?.name || "").toLowerCase().includes(normalizedQuery) ||
      claim.status.toLowerCase().includes(normalizedQuery)
    );
  });

  const filteredUsers = dashboard.users.filter((u) => {
    if (!normalizedQuery) return true;
    return (
      u.name.toLowerCase().includes(normalizedQuery) ||
      u.email.toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <>
      <Navbar />

      <section className="admin-page">
        <div className="admin-header">
          <div>
            <h1>Admin Dashboard</h1>
            <p>
              Manage all reported items, claim requests, and registered users.
            </p>
          </div>
          <button
            type="button"
            className="secondary-btn"
            onClick={loadDashboard}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        {error && <div className="alert alert-error admin-alert">{error}</div>}

        <div className="admin-stats">
          <div className="stat-card">
            <h2>{dashboard.stats.totalItems}</h2>
            <p>Total Reports</p>
          </div>
          <div className="stat-card lost-accent">
            <h2>{dashboard.stats.lostItems}</h2>
            <p>Lost Items</p>
          </div>
          <div className="stat-card found-accent">
            <h2>{dashboard.stats.foundItems}</h2>
            <p>Found Items</p>
          </div>
          <div className="stat-card resolved-accent">
            <h2>{dashboard.stats.resolvedItems}</h2>
            <p>Resolved</p>
          </div>
          <div className="stat-card claims-accent">
            <h2>{dashboard.stats.pendingClaims}</h2>
            <p>Pending Claims</p>
          </div>
          <div className="stat-card users-accent">
            <h2>{dashboard.stats.totalUsers}</h2>
            <p>Total Users</p>
          </div>
        </div>

        <div className="admin-controls">
          <div className="admin-tabs">
            <button
              type="button"
              className={activeTab === "items" ? "tab-active" : ""}
              onClick={() => setActiveTab("items")}
            >
              Items ({dashboard.items.length})
            </button>
            <button
              type="button"
              className={activeTab === "claims" ? "tab-active" : ""}
              onClick={() => setActiveTab("claims")}
            >
              Claims ({dashboard.claims.length})
            </button>
            <button
              type="button"
              className={activeTab === "users" ? "tab-active" : ""}
              onClick={() => setActiveTab("users")}
            >
              Users ({dashboard.users.length})
            </button>
          </div>

          <input
            type="text"
            className="admin-search"
            placeholder={
              activeTab === "items"
                ? "Search items, locations, users..."
                : activeTab === "claims"
                ? "Search claims by item, user, status..."
                : "Search users by name or email..."
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="admin-table-container">
          {loading ? (
            <div className="inline-state">
              <div className="spinner" />
              <p>Loading dashboard data...</p>
            </div>
          ) : activeTab === "items" ? (
            <>
              <h2>Reported Items</h2>
              {filteredItems.length === 0 ? (
                <p className="empty-table-msg">No matching items found.</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Item Name</th>
                      <th>Category</th>
                      <th>Reported By</th>
                      <th>Status</th>
                      <th>Location</th>
                      <th>Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItems.map((item) => (
                      <tr key={item._id}>
                        <td>
                          <Link
                            to={`/item/${item._id}`}
                            className="table-item-link"
                          >
                            {item.name}
                          </Link>
                        </td>
                        <td>{item.category}</td>
                        <td>{getOwnerName(item)}</td>
                        <td>
                          <div className="badge-row">
                            <span
                              className={`badge ${item.status.toLowerCase()}`}
                            >
                              {item.status}
                            </span>
                            {item.resolved && (
                              <span className="badge resolved">Resolved</span>
                            )}
                          </div>
                        </td>
                        <td>{item.location}</td>
                        <td>{formatDate(item.date)}</td>
                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              className="table-btn resolve"
                              disabled={busyId === item._id}
                              onClick={() => handleToggleResolved(item)}
                            >
                              {item.resolved ? "Reopen" : "Resolve"}
                            </button>
                            <button
                              type="button"
                              className="table-btn delete"
                              disabled={busyId === item._id}
                              onClick={() => handleDeleteItem(item._id)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          ) : activeTab === "claims" ? (
            <>
              <h2>Claim Requests</h2>
              {filteredClaims.length === 0 ? (
                <p className="empty-table-msg">No matching claims found.</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Claimant</th>
                      <th>Owner</th>
                      <th>Contact</th>
                      <th>Status</th>
                      <th>Submitted</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredClaims.map((claim) => (
                      <tr key={claim._id}>
                        <td>
                          <Link
                            to={`/item/${claim.item?._id}`}
                            className="table-item-link"
                          >
                            {claim.item?.name || "Deleted Item"}
                          </Link>
                        </td>
                        <td>{claim.claimant?.name || "Unknown"}</td>
                        <td>{claim.itemOwner?.name || "Unknown"}</td>
                        <td>{claim.contact}</td>
                        <td>
                          <span
                            className={`badge ${
                              CLAIM_BADGE_CLASS[claim.status] || "category"
                            }`}
                          >
                            {claim.status}
                          </span>
                        </td>
                        <td>{formatDate(claim.createdAt)}</td>
                        <td>
                          {claim.status === "Pending" ? (
                            <div className="table-actions">
                              <button
                                type="button"
                                className="table-btn resolve"
                                disabled={busyId === claim._id}
                                onClick={() =>
                                  handleRespondClaim(claim._id, "Approved")
                                }
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                className="table-btn delete"
                                disabled={busyId === claim._id}
                                onClick={() =>
                                  handleRespondClaim(claim._id, "Rejected")
                                }
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="muted-dash">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          ) : (
            <>
              <h2>Registered Users</h2>
              {filteredUsers.length === 0 ? (
                <p className="empty-table-msg">No matching users found.</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => (
                      <tr key={u.id}>
                        <td>{u.name}</td>
                        <td>{u.email}</td>
                        <td>
                          <span
                            className={`badge ${
                              u.role === "admin" ? "admin-badge" : "category"
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td>{formatDate(u.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>
      </section>

      <Footer />
    </>
  );
}

export default Admin;
