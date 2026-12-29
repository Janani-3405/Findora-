import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { claimsAPI, commentsAPI, itemsAPI } from "../services/api";
import {
  formatDate,
  getItemDisplayEmoji,
  getOwnerId,
  getOwnerName,
  isImageUrl,
} from "../utils/itemHelpers";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import "./ItemDetails.css";

function ItemDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, isAdmin, toggleSavedItem } = useAuth();
  const { showToast } = useToast();

  const [item, setItem] = useState(null);
  const [matches, setMatches] = useState([]);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionBusy, setActionBusy] = useState(false);

  // Claim form state
  const [showClaimForm, setShowClaimForm] = useState(false);
  const [claimForm, setClaimForm] = useState({
    message: "",
    proofDetails: "",
    contact: "",
  });
  const [submittingClaim, setSubmittingClaim] = useState(false);

  // Comment input state
  const [commentText, setCommentText] = useState("");
  const [postingComment, setPostingComment] = useState(false);

  useEffect(() => {
    let active = true;

    const loadAll = async () => {
      setLoading(true);
      setError("");
      try {
        const [itemData, matchesData, commentsData] = await Promise.all([
          itemsAPI.getById(id),
          itemsAPI.getMatches(id).catch(() => []),
          commentsAPI.getForItem(id).catch(() => []),
        ]);
        if (active) {
          setItem(itemData);
          setMatches(Array.isArray(matchesData) ? matchesData : []);
          setComments(Array.isArray(commentsData) ? commentsData : []);
          setShowClaimForm(false);
        }
      } catch (err) {
        if (active) setError(err.message || "Item not found.");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadAll();
    return () => {
      active = false;
    };
  }, [id]);

  const isOwner = Boolean(user && item) && getOwnerId(item) === user.id;
  const canManage = Boolean(user && item) && (isAdmin || isOwner);
  const isSaved = Boolean(user?.savedItems?.includes(item?._id));

  const handleToggleSave = async () => {
    if (!isAuthenticated) {
      showToast("Please login to save items.", "info");
      navigate("/login");
      return;
    }
    try {
      const data = await toggleSavedItem(item._id);
      showToast(data.message, data.saved ? "success" : "info");
    } catch (err) {
      showToast(err.message || "Could not update saved items.", "error");
    }
  };

  const handleCopyContact = async () => {
    if (!item?.contact) return;
    try {
      await navigator.clipboard.writeText(item.contact);
      showToast("Contact number copied!", "success");
    } catch {
      showToast("Could not copy contact number.", "error");
    }
  };

  const handleShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Item link copied! Share it anywhere.", "success");
    } catch {
      showToast("Could not copy link.", "error");
    }
  };

  const handlePrintPoster = () => {
    window.print();
  };

  const handleToggleResolved = async () => {
    if (!item) return;
    setActionBusy(true);
    try {
      const data = await itemsAPI.update(item._id, {
        resolved: !item.resolved,
      });
      setItem(data.item);
      showToast(
        data.item.resolved ? "Item marked as resolved!" : "Item reopened!",
        "success"
      );
    } catch (err) {
      showToast(err.message || "Failed to update item status.", "error");
    } finally {
      setActionBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!item) return;
    const confirmed = window.confirm(
      "Are you sure you want to delete this item report?"
    );
    if (!confirmed) return;

    setActionBusy(true);
    try {
      await itemsAPI.remove(item._id);
      showToast("Item deleted successfully!", "success");
      navigate("/browse", { replace: true });
    } catch (err) {
      showToast(err.message || "Failed to delete item.", "error");
      setActionBusy(false);
    }
  };

  const handleEdit = () => {
    navigate(`/report?edit=${item._id}`, { state: { editItem: item } });
  };

  const handleClaimSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate("/login");
      return;
    }

    setSubmittingClaim(true);
    try {
      await claimsAPI.create({
        itemId: item._id,
        message: claimForm.message.trim(),
        proofDetails: claimForm.proofDetails.trim(),
        contact: claimForm.contact.trim(),
      });
      setClaimForm({ message: "", proofDetails: "", contact: "" });
      setShowClaimForm(false);
      showToast("Claim submitted! The reporter has been notified.", "success");
    } catch (err) {
      showToast(err.message || "Failed to submit claim.", "error");
    } finally {
      setSubmittingClaim(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast("Please login to post a comment.", "info");
      navigate("/login");
      return;
    }

    const text = commentText.trim();
    if (!text) return;

    setPostingComment(true);
    try {
      const data = await commentsAPI.add(item._id, text);
      setComments((prev) => [...prev, data.comment]);
      setCommentText("");
      showToast("Comment posted!", "success");
    } catch (err) {
      showToast(err.message || "Failed to post comment.", "error");
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await commentsAPI.remove(item._id, commentId);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
      showToast("Comment deleted.", "info");
    } catch (err) {
      showToast(err.message || "Failed to delete comment.", "error");
    }
  };

  return (
    <>
      <Navbar />

      {loading ? (
        <section className="status-page">
          <div className="spinner" />
          <p>Loading item details...</p>
        </section>
      ) : !item ? (
        <section className="status-page">
          <div className="status-emoji">😕</div>
          <h1>Item Not Found</h1>
          <p>{error || "This item may have been removed or the link is invalid."}</p>
          <Link to="/browse" className="btn-primary">
            Back to Browse Items
          </Link>
        </section>
      ) : (
        <section className="item-details-wrapper">
          <div className="details-top-bar no-print">
            <Link to="/browse" className="back-link">
              ← Back to Browse Items
            </Link>

            <div className="details-utility-btns">
              <button
                type="button"
                className="utility-btn"
                onClick={handleToggleSave}
              >
                {isSaved ? "❤️ Saved" : "🤍 Save"}
              </button>
              <button
                type="button"
                className="utility-btn"
                onClick={handleShareLink}
              >
                🔗 Share
              </button>
              <button
                type="button"
                className="utility-btn"
                onClick={handlePrintPoster}
              >
                🖨️ Print Poster
              </button>
            </div>
          </div>

          <div className="print-header print-only">
            <h1>
              {item.status.toUpperCase()} ITEM — {item.name}
            </h1>
            <p>Posted on Findora Lost &amp; Found Platform</p>
          </div>

          <div className="item-details">
            <div className="details-image">
              {isImageUrl(item.image) ? (
                <img src={item.image} alt={item.name} />
              ) : (
                <span>{getItemDisplayEmoji(item)}</span>
              )}
            </div>

            <div className="details-content">
              <div className="badge-row">
                <span className={`badge ${item.status.toLowerCase()}`}>
                  {item.status}
                </span>
                <span className="badge category">{item.category}</span>
                {item.resolved && (
                  <span className="badge resolved">Resolved / Returned</span>
                )}
              </div>

              <h1>{item.name}</h1>

              <p className="details-description">{item.description}</p>

              <div className="details-info-grid">
                <div className="info-tile">
                  <span className="info-label">Category</span>
                  <span className="info-value">{item.category}</span>
                </div>

                <div className="info-tile">
                  <span className="info-label">Location</span>
                  <span className="info-value">{item.location}</span>
                </div>

                <div className="info-tile">
                  <span className="info-label">Date {item.status}</span>
                  <span className="info-value">{formatDate(item.date)}</span>
                </div>

                <div className="info-tile">
                  <span className="info-label">Reported By</span>
                  <span className="info-value">{getOwnerName(item)}</span>
                </div>

                <div className="info-tile info-tile-full">
                  <span className="info-label">Contact Number</span>
                  <span className="info-value">{item.contact}</span>
                </div>
              </div>

              <div className="details-actions no-print">
                <a href={`tel:${item.contact}`} className="contact-btn">
                  📞 Call Reporter
                </a>

                <button
                  type="button"
                  className="secondary-btn"
                  onClick={handleCopyContact}
                >
                  Copy Number
                </button>

                {!isOwner && !item.resolved && (
                  <button
                    type="button"
                    className="claim-trigger-btn"
                    onClick={() => {
                      if (!isAuthenticated) {
                        showToast("Please login to submit a claim.", "info");
                        navigate("/login");
                        return;
                      }
                      setShowClaimForm((prev) => !prev);
                    }}
                  >
                    {showClaimForm
                      ? "Close Claim Form"
                      : item.status === "Found"
                      ? "Claim This Item"
                      : "I Found This Item"}
                  </button>
                )}
              </div>

              {showClaimForm && (
                <form className="claim-form no-print" onSubmit={handleClaimSubmit}>
                  <h3>
                    {item.status === "Found"
                      ? "Submit Ownership Claim"
                      : "Let the Owner Know You Found It"}
                  </h3>
                  <p>
                    Share proof or identifying details so the reporter can verify
                    safely.
                  </p>

                  <label htmlFor="claim-message">Message</label>
                  <textarea
                    id="claim-message"
                    placeholder="Explain how you recognize this item or where/when it was lost/found..."
                    value={claimForm.message}
                    onChange={(e) =>
                      setClaimForm((prev) => ({
                        ...prev,
                        message: e.target.value,
                      }))
                    }
                    required
                  />

                  <label htmlFor="claim-proof">
                    Proof / Unique Identifying Details (Optional)
                  </label>
                  <input
                    id="claim-proof"
                    type="text"
                    placeholder="e.g., wallpaper description, scratch mark, serial digits"
                    value={claimForm.proofDetails}
                    onChange={(e) =>
                      setClaimForm((prev) => ({
                        ...prev,
                        proofDetails: e.target.value,
                      }))
                    }
                  />

                  <label htmlFor="claim-contact">Your Contact Number</label>
                  <input
                    id="claim-contact"
                    type="tel"
                    placeholder="Enter phone number for callback"
                    value={claimForm.contact}
                    onChange={(e) =>
                      setClaimForm((prev) => ({
                        ...prev,
                        contact: e.target.value,
                      }))
                    }
                    required
                  />

                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={submittingClaim}
                  >
                    {submittingClaim ? "Submitting..." : "Submit Claim Request"}
                  </button>
                </form>
              )}

              {canManage && (
                <div className="owner-actions no-print">
                  <h3>Manage This Report</h3>
                  <div className="owner-buttons">
                    <button
                      type="button"
                      className="btn-primary"
                      disabled={actionBusy}
                      onClick={handleEdit}
                    >
                      Edit Report
                    </button>

                    <button
                      type="button"
                      className="resolve-btn"
                      disabled={actionBusy}
                      onClick={handleToggleResolved}
                    >
                      {item.resolved ? "Reopen Report" : "Mark as Resolved"}
                    </button>

                    <button
                      type="button"
                      className="danger-btn"
                      disabled={actionBusy}
                      onClick={handleDelete}
                    >
                      Delete Report
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Smart Possible Matches */}
          {matches.length > 0 && (
            <section className="extra-section no-print">
              <div className="extra-section-head">
                <h2>✨ Possible Matches</h2>
                <p>
                  Opposite-status reports that might match this{" "}
                  {item.status.toLowerCase()} item
                </p>
              </div>

              <div className="matches-grid">
                {matches.map(({ item: match, score, reasons }) => (
                  <Link
                    to={`/item/${match._id}`}
                    className="match-card"
                    key={match._id}
                  >
                    <div className="match-thumb">
                      {isImageUrl(match.image) ? (
                        <img src={match.image} alt={match.name} />
                      ) : (
                        <span>{getItemDisplayEmoji(match)}</span>
                      )}
                    </div>
                    <div className="match-body">
                      <div className="badge-row">
                        <span className={`badge ${match.status.toLowerCase()}`}>
                          {match.status}
                        </span>
                        <span className="badge match-score">
                          {score}% match
                        </span>
                      </div>
                      <h3>{match.name}</h3>
                      <p className="match-loc">📍 {match.location}</p>
                      {reasons?.length > 0 && (
                        <p className="match-reasons">{reasons.join(" · ")}</p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Comments / Q&A Thread */}
          <section className="extra-section comments-section no-print">
            <div className="extra-section-head">
              <h2>💬 Questions &amp; Updates ({comments.length})</h2>
              <p>Ask clarifying questions or share helpful sightings publicly</p>
            </div>

            {comments.length === 0 ? (
              <p className="no-comments-msg">
                No comments yet. Start the conversation below.
              </p>
            ) : (
              <div className="comments-list">
                {comments.map((comment) => {
                  const authorId =
                    typeof comment.user === "object"
                      ? comment.user?._id || comment.user?.id
                      : comment.user;
                  const canDeleteComment =
                    Boolean(user) &&
                    (isAdmin || isOwner || authorId === user.id);

                  return (
                    <div className="comment-card" key={comment._id}>
                      <div className="comment-avatar">
                        {comment.user?.name?.charAt(0).toUpperCase() || "U"}
                      </div>
                      <div className="comment-content">
                        <div className="comment-meta">
                          <strong>{comment.user?.name || "User"}</strong>
                          <span>{formatDate(comment.createdAt)}</span>
                          {canDeleteComment && (
                            <button
                              type="button"
                              className="comment-del-btn"
                              onClick={() => handleDeleteComment(comment._id)}
                            >
                              Delete
                            </button>
                          )}
                        </div>
                        <p>{comment.text}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <form className="comment-form" onSubmit={handleAddComment}>
              <input
                type="text"
                placeholder={
                  isAuthenticated
                    ? "Write a question or helpful update..."
                    : "Login to post a comment..."
                }
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                maxLength={600}
              />
              <button
                type="submit"
                className="btn-primary"
                disabled={postingComment || !commentText.trim()}
              >
                {postingComment ? "Posting..." : "Post"}
              </button>
            </form>
          </section>
        </section>
      )}

      <Footer />
    </>
  );
}

export default ItemDetails;
