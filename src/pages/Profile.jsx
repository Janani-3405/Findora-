import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { authAPI, claimsAPI, itemsAPI } from "../services/api";
import {
  formatDate,
  getItemDisplayEmoji,
  isImageUrl,
} from "../utils/itemHelpers";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import "./Profile.css";

const CLAIM_BADGE_CLASS = {
  Pending: "claim-pending",
  Approved: "found",
  Rejected: "lost",
};

function Profile() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, isAdmin, logout, updateUser, toggleSavedItem } = useAuth();
  const { showToast } = useToast();

  const activeTab = searchParams.get("tab") || "reports";
  const setActiveTab = (tab) => {
    setSearchParams(tab === "reports" ? {} : { tab }, { replace: true });
  };

  const [myItems, setMyItems] = useState([]);
  const [incomingClaims, setIncomingClaims] = useState([]);
  const [myClaims, setMyClaims] = useState([]);
  const [savedItems, setSavedItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [claimNotes, setClaimNotes] = useState({});

  const [profileForm, setProfileForm] = useState({
    name: user?.name || "",
    currentPassword: "",
    newPassword: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    let active = true;

    const loadProfileData = async () => {
      setLoading(true);
      try {
        const [itemsData, incomingData, myClaimsData, savedData] =
          await Promise.all([
            itemsAPI.getMyItems(),
            claimsAPI.getIncoming(),
            claimsAPI.getMy(),
            authAPI.getSavedItems(),
          ]);

        if (active) {
          setMyItems(Array.isArray(itemsData) ? itemsData : []);
          setIncomingClaims(Array.isArray(incomingData) ? incomingData : []);
          setMyClaims(Array.isArray(myClaimsData) ? myClaimsData : []);
          setSavedItems(Array.isArray(savedData) ? savedData : []);
          setError("");
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Failed to load your profile data.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProfileData();
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = () => {
    logout();
    showToast("Logged out successfully.", "info");
    navigate("/login");
  };

  const handleDelete = async (itemId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this report?"
    );
    if (!confirmed) return;

    setBusyId(itemId);
    try {
      await itemsAPI.remove(itemId);
      setMyItems((prev) => prev.filter((item) => item._id !== itemId));
      setIncomingClaims((prev) =>
        prev.filter((c) => c.item?._id !== itemId)
      );
      showToast("Report deleted successfully!", "success");
    } catch (err) {
      showToast(err.message || "Failed to delete report.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleResolved = async (item) => {
    setBusyId(item._id);
    try {
      const data = await itemsAPI.update(item._id, {
        resolved: !item.resolved,
      });
      setMyItems((prev) =>
        prev.map((existing) =>
          existing._id === item._id ? data.item : existing
        )
      );
      showToast(
        data.item.resolved ? "Item marked as resolved!" : "Item reopened!",
        "success"
      );
    } catch (err) {
      showToast(err.message || "Failed to update item status.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleRespondToClaim = async (claimId, status) => {
    setBusyId(claimId);
    try {
      const data = await claimsAPI.respond(claimId, {
        status,
        ownerNote: claimNotes[claimId] || "",
      });

      setIncomingClaims((prev) =>
        prev.map((c) => {
          if (c._id === claimId) return data.claim;
          if (
            status === "Approved" &&
            c.item?._id === data.claim.item?._id &&
            c.status === "Pending"
          ) {
            return {
              ...c,
              status: "Rejected",
              ownerNote: "Another claim was approved for this item.",
            };
          }
          return c;
        })
      );

      if (status === "Approved" && data.claim.item?._id) {
        setMyItems((prev) =>
          prev.map((item) =>
            item._id === data.claim.item._id
              ? { ...item, resolved: true }
              : item
          )
        );
      }

      showToast(data.message, "success");
    } catch (err) {
      showToast(err.message || "Failed to respond to claim.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleWithdrawClaim = async (claimId) => {
    const confirmed = window.confirm("Withdraw this claim request?");
    if (!confirmed) return;

    setBusyId(claimId);
    try {
      await claimsAPI.withdraw(claimId);
      setMyClaims((prev) => prev.filter((c) => c._id !== claimId));
      showToast("Claim withdrawn.", "info");
    } catch (err) {
      showToast(err.message || "Failed to withdraw claim.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveSaved = async (itemId) => {
    setBusyId(itemId);
    try {
      const data = await toggleSavedItem(itemId);
      setSavedItems((prev) => prev.filter((item) => item._id !== itemId));
      showToast(data.message, "info");
    } catch (err) {
      showToast(err.message || "Failed to update saved list.", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleEdit = (item) => {
    navigate(`/report?edit=${item._id}`, {
      state: { editItem: item },
    });
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const payload = { name: profileForm.name.trim() };
      if (profileForm.newPassword) {
        payload.currentPassword = profileForm.currentPassword;
        payload.newPassword = profileForm.newPassword;
      }

      const data = await authAPI.updateProfile(payload);
      updateUser(data.user);
      setProfileForm({
        name: data.user.name,
        currentPassword: "",
        newPassword: "",
      });
      showToast("Profile updated successfully!", "success");
    } catch (err) {
      showToast(err.message || "Failed to update profile.", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const lostCount = myItems.filter((i) => i.status === "Lost").length;
  const foundCount = myItems.filter((i) => i.status === "Found").length;
  const pendingIncomingCount = incomingClaims.filter(
    (c) => c.status === "Pending"
  ).length;

  return (
    <>
      <Navbar />

      <section className="profile-page">
        <div className="profile-header">
          <div className="profile-avatar">
            {user?.name?.charAt(0).toUpperCase() || "U"}
          </div>
          <h1>{user?.name}</h1>
          <p>{user?.email}</p>
          {isAdmin && <span className="badge admin-badge">Administrator</span>}

          <div className="profile-header-actions">
            <Link to="/report" className="btn-primary">
              + Report New Item
            </Link>
            {isAdmin && (
              <Link to="/admin" className="btn-outline">
                Admin Dashboard
              </Link>
            )}
            <button
              type="button"
              className="profile-logout-btn"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </div>

        {error && <div className="alert alert-error profile-alert">{error}</div>}

        <div className="profile-stats">
          <div className="stat-box">
            <h2>{myItems.length}</h2>
            <p>My Reports</p>
          </div>
          <div className="stat-box">
            <h2>{lostCount} / {foundCount}</h2>
            <p>Lost / Found</p>
          </div>
          <div className="stat-box">
            <h2>{pendingIncomingCount}</h2>
            <p>Pending Claims</p>
          </div>
          <div className="stat-box">
            <h2>{savedItems.length}</h2>
            <p>Saved Items</p>
          </div>
        </div>

        <div className="profile-tabs">
          <button
            type="button"
            className={activeTab === "reports" ? "tab-active" : ""}
            onClick={() => setActiveTab("reports")}
          >
            My Reports ({myItems.length})
          </button>
          <button
            type="button"
            className={activeTab === "incoming" ? "tab-active" : ""}
            onClick={() => setActiveTab("incoming")}
          >
            Incoming Claims
            {pendingIncomingCount > 0 && (
              <span className="tab-pill">{pendingIncomingCount}</span>
            )}
          </button>
          <button
            type="button"
            className={activeTab === "claims" ? "tab-active" : ""}
            onClick={() => setActiveTab("claims")}
          >
            My Claims ({myClaims.length})
          </button>
          <button
            type="button"
            className={activeTab === "saved" ? "tab-active" : ""}
            onClick={() => setActiveTab("saved")}
          >
            Saved ({savedItems.length})
          </button>
          <button
            type="button"
            className={activeTab === "settings" ? "tab-active" : ""}
            onClick={() => setActiveTab("settings")}
          >
            Settings
          </button>
        </div>

        <div className="profile-panel">
          {loading ? (
            <div className="inline-state">
              <div className="spinner" />
              <p>Loading your dashboard...</p>
            </div>
          ) : activeTab === "reports" ? (
            <>
              <h2>My Reported Items</h2>
              {myItems.length === 0 ? (
                <div className="inline-state empty-box">
                  <p>You haven't reported any items yet.</p>
                  <Link to="/report" className="btn-primary">
                    Report Your First Item
                  </Link>
                </div>
              ) : (
                <div className="profile-items-grid">
                  {myItems.map((item) => (
                    <div className="profile-card" key={item._id}>
                      <div className="profile-card-top">
                        <div className="profile-card-thumb">
                          {isImageUrl(item.image) ? (
                            <img src={item.image} alt={item.name} />
                          ) : (
                            <span>{getItemDisplayEmoji(item)}</span>
                          )}
                        </div>
                        <div className="profile-card-body">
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
                          <h3>{item.name}</h3>
                          <p>📍 {item.location}</p>
                          <p>📅 {formatDate(item.date)}</p>
                        </div>
                      </div>

                      <div className="profile-actions">
                        <Link
                          to={`/item/${item._id}`}
                          className="profile-view-btn"
                        >
                          View
                        </Link>
                        <button
                          type="button"
                          className="profile-edit-btn"
                          disabled={busyId === item._id}
                          onClick={() => handleEdit(item)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="profile-resolve-btn"
                          disabled={busyId === item._id}
                          onClick={() => handleToggleResolved(item)}
                        >
                          {item.resolved ? "Reopen" : "Resolve"}
                        </button>
                        <button
                          type="button"
                          className="profile-delete-btn"
                          disabled={busyId === item._id}
                          onClick={() => handleDelete(item._id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : activeTab === "incoming" ? (
            <>
              <h2>Incoming Claims on Your Items</h2>
              {incomingClaims.length === 0 ? (
                <div className="inline-state empty-box">
                  <p>No one has submitted a claim on your items yet.</p>
                </div>
              ) : (
                <div className="claims-list">
                  {incomingClaims.map((claim) => (
                    <div className="claim-card" key={claim._id}>
                      <div className="claim-card-head">
                        <div>
                          <Link
                            to={`/item/${claim.item?._id}`}
                            className="claim-item-link"
                          >
                            {claim.item?.name || "Deleted Item"}
                          </Link>
                          <p className="claim-sub">
                            From <strong>{claim.claimant?.name}</strong> (
                            {claim.contact}) · {formatDate(claim.createdAt)}
                          </p>
                        </div>
                        <span
                          className={`badge ${
                            CLAIM_BADGE_CLASS[claim.status] || "category"
                          }`}
                        >
                          {claim.status}
                        </span>
                      </div>

                      <p className="claim-msg">{claim.message}</p>
                      {claim.proofDetails && (
                        <p className="claim-proof">
                          <strong>Proof:</strong> {claim.proofDetails}
                        </p>
                      )}

                      {claim.status === "Pending" ? (
                        <div className="claim-respond-box">
                          <input
                            type="text"
                            placeholder="Optional note (e.g., handover location & time)"
                            value={claimNotes[claim._id] || ""}
                            onChange={(e) =>
                              setClaimNotes((prev) => ({
                                ...prev,
                                [claim._id]: e.target.value,
                              }))
                            }
                          />
                          <div className="claim-respond-btns">
                            <button
                              type="button"
                              className="resolve-btn"
                              disabled={busyId === claim._id}
                              onClick={() =>
                                handleRespondToClaim(claim._id, "Approved")
                              }
                            >
                              Approve &amp; Resolve Item
                            </button>
                            <button
                              type="button"
                              className="danger-btn"
                              disabled={busyId === claim._id}
                              onClick={() =>
                                handleRespondToClaim(claim._id, "Rejected")
                              }
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ) : (
                        claim.ownerNote && (
                          <p className="claim-note">
                            <strong>Your note:</strong> {claim.ownerNote}
                          </p>
                        )
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : activeTab === "claims" ? (
            <>
              <h2>Claims You Submitted</h2>
              {myClaims.length === 0 ? (
                <div className="inline-state empty-box">
                  <p>You haven't claimed any items yet.</p>
                  <Link to="/browse" className="btn-primary">
                    Browse Items
                  </Link>
                </div>
              ) : (
                <div className="claims-list">
                  {myClaims.map((claim) => (
                    <div className="claim-card" key={claim._id}>
                      <div className="claim-card-head">
                        <div>
                          <Link
                            to={`/item/${claim.item?._id}`}
                            className="claim-item-link"
                          >
                            {claim.item?.name || "Deleted Item"}
                          </Link>
                          <p className="claim-sub">
                            Submitted {formatDate(claim.createdAt)}
                          </p>
                        </div>
                        <span
                          className={`badge ${
                            CLAIM_BADGE_CLASS[claim.status] || "category"
                          }`}
                        >
                          {claim.status}
                        </span>
                      </div>

                      <p className="claim-msg">{claim.message}</p>
                      {claim.ownerNote && (
                        <p className="claim-note">
                          <strong>Owner's note:</strong> {claim.ownerNote}
                        </p>
                      )}

                      {claim.status === "Pending" && (
                        <div className="claim-footer">
                          <button
                            type="button"
                            className="danger-btn"
                            disabled={busyId === claim._id}
                            onClick={() => handleWithdrawClaim(claim._id)}
                          >
                            Withdraw Claim
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : activeTab === "saved" ? (
            <>
              <h2>Saved Items (Watchlist)</h2>
              {savedItems.length === 0 ? (
                <div className="inline-state empty-box">
                  <p>No bookmarked items yet. Tap the heart icon on any item!</p>
                  <Link to="/browse" className="btn-primary">
                    Explore Items
                  </Link>
                </div>
              ) : (
                <div className="profile-items-grid">
                  {savedItems.map((item) => (
                    <div className="profile-card" key={item._id}>
                      <div className="profile-card-top">
                        <div className="profile-card-thumb">
                          {isImageUrl(item.image) ? (
                            <img src={item.image} alt={item.name} />
                          ) : (
                            <span>{getItemDisplayEmoji(item)}</span>
                          )}
                        </div>
                        <div className="profile-card-body">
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
                          <h3>{item.name}</h3>
                          <p>📍 {item.location}</p>
                          <p>📅 {formatDate(item.date)}</p>
                        </div>
                      </div>

                      <div className="profile-actions two-col">
                        <Link
                          to={`/item/${item._id}`}
                          className="profile-edit-btn"
                        >
                          View Details
                        </Link>
                        <button
                          type="button"
                          className="profile-delete-btn"
                          disabled={busyId === item._id}
                          onClick={() => handleRemoveSaved(item._id)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <h2>Account Settings</h2>
              <form className="profile-edit-form" onSubmit={handleProfileSave}>
                <label htmlFor="prof-email">Email Address</label>
                <input
                  id="prof-email"
                  type="email"
                  value={user?.email || ""}
                  disabled
                />

                <label htmlFor="prof-name">Full Name</label>
                <input
                  id="prof-name"
                  type="text"
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm((prev) => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  required
                  minLength={2}
                />

                <label htmlFor="prof-cur-pw">
                  Current Password (only to change password)
                </label>
                <input
                  id="prof-cur-pw"
                  type="password"
                  value={profileForm.currentPassword}
                  onChange={(e) =>
                    setProfileForm((prev) => ({
                      ...prev,
                      currentPassword: e.target.value,
                    }))
                  }
                  placeholder="Enter current password"
                />

                <label htmlFor="prof-new-pw">
                  New Password (optional, min 6 characters)
                </label>
                <input
                  id="prof-new-pw"
                  type="password"
                  value={profileForm.newPassword}
                  onChange={(e) =>
                    setProfileForm((prev) => ({
                      ...prev,
                      newPassword: e.target.value,
                    }))
                  }
                  placeholder="Enter new password"
                  minLength={6}
                />

                <button
                  type="submit"
                  className="btn-primary"
                  disabled={savingProfile}
                >
                  {savingProfile ? "Saving..." : "Save Changes"}
                </button>
              </form>
            </>
          )}
        </div>
      </section>

      <Footer />
    </>
  );
}

export default Profile;
