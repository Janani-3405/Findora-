import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { notificationsAPI } from "../services/api";
import "./Navbar.css";

const TYPE_ICON = {
  claim_received: "📩",
  claim_approved: "✅",
  claim_rejected: "❌",
  item_match: "✨",
  comment_added: "💬",
  system: "🔔",
};

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const notifRef = useRef(null);
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const closeMenu = () => setMenuOpen(false);

  // Close notification dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Load notifications when logged in (on route change + every 60s)
  useEffect(() => {
    if (!isAuthenticated) return;

    let active = true;
    const fetchNotifications = async () => {
      try {
        const data = await notificationsAPI.getAll();
        if (active) {
          setNotifications(data.notifications || []);
          setUnreadCount(data.unreadCount || 0);
        }
      } catch {
        // Silent background refresh
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [isAuthenticated, location.pathname]);

  const handleLogout = () => {
    logout();
    setNotifications([]);
    setUnreadCount(0);
    setNotifOpen(false);
    closeMenu();
    showToast("Logged out successfully.", "info");
    navigate("/login");
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.read) {
      try {
        await notificationsAPI.markRead(notif._id);
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, read: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch {
        // Ignore
      }
    }
    setNotifOpen(false);
    closeMenu();
    if (notif.link) {
      navigate(notif.link);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsAPI.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch (err) {
      showToast(err.message || "Could not update notifications.", "error");
    }
  };

  const handleDeleteNotification = async (e, id) => {
    e.stopPropagation();
    try {
      await notificationsAPI.remove(id);
      setNotifications((prev) => {
        const removed = prev.find((n) => n._id === id);
        if (removed && !removed.read) {
          setUnreadCount((c) => Math.max(0, c - 1));
        }
        return prev.filter((n) => n._id !== id);
      });
    } catch {
      // Ignore
    }
  };

  return (
    <nav className="navbar">
      <Link to="/" className="logo" onClick={closeMenu}>
        <span className="logo-mark">F</span>
        FINDORA
      </Link>

      <div className="nav-right">
        <div className={`nav-links ${menuOpen ? "active" : ""}`}>
          <NavLink to="/" end onClick={closeMenu}>
            Home
          </NavLink>

          <NavLink to="/browse" onClick={closeMenu}>
            Browse Items
          </NavLink>

          <NavLink to="/report" onClick={closeMenu}>
            Report Item
          </NavLink>

          {isAuthenticated ? (
            <>
              {isAdmin && (
                <NavLink to="/admin" onClick={closeMenu}>
                  Admin
                </NavLink>
              )}

              <NavLink
                to="/profile"
                className="nav-profile-link"
                onClick={closeMenu}
              >
                <span className="nav-avatar">
                  {user?.name?.charAt(0).toUpperCase() || "U"}
                </span>
                <span>{user?.name?.split(" ")[0] || "Profile"}</span>
              </NavLink>

              <button
                type="button"
                className="nav-logout-btn"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" onClick={closeMenu}>
                Login
              </NavLink>

              <Link to="/register" onClick={closeMenu}>
                <button type="button" className="nav-cta-btn">
                  Get Started
                </button>
              </Link>
            </>
          )}
        </div>

        {isAuthenticated && (
          <div className="notif-wrapper" ref={notifRef}>
            <button
              type="button"
              className="notif-bell-btn"
              aria-label="Notifications"
              aria-expanded={notifOpen}
              onClick={() => setNotifOpen((prev) => !prev)}
            >
              <span aria-hidden="true">🔔</span>
              {unreadCount > 0 && (
                <span className="notif-badge">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="notif-dropdown">
                <div className="notif-head">
                  <strong>Notifications</strong>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="notif-mark-all"
                      onClick={handleMarkAllRead}
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <p className="notif-empty">No notifications yet.</p>
                ) : (
                  <div className="notif-list">
                    {notifications.map((n) => (
                      <div
                        key={n._id}
                        className={`notif-item ${n.read ? "" : "unread"}`}
                        onClick={() => handleNotificationClick(n)}
                      >
                        <span className="notif-icon">
                          {TYPE_ICON[n.type] || "🔔"}
                        </span>
                        <div className="notif-content">
                          <p className="notif-title">{n.title}</p>
                          <p className="notif-msg">{n.message}</p>
                        </div>
                        <button
                          type="button"
                          className="notif-del"
                          aria-label="Remove notification"
                          onClick={(e) => handleDeleteNotification(e, n._id)}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          className="menu-icon"
          aria-label="Toggle navigation menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? "✕" : "☰"}
        </button>
      </div>
    </nav>
  );
}

export default Navbar;
