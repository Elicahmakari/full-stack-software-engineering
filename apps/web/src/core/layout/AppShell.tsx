
import { useEffect, useState } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { enabledModules } from "../modules";
import { useAuth } from "../auth/AuthContext";
import { apiFetch } from "../api";

function AppShell() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnreadCount(0);
      return;
    }

    async function loadUnreadCount() {
      try {
        const response = await apiFetch("/api/notifications/unread-count");

        if (response.ok) {
          const count = await response.json();
          setUnreadCount(typeof count === "number" ? count : 0);
        }
      } catch (error) {
        console.error("Could not load notification count:", error);
      }
    }

    loadUnreadCount();
  }, [user]);

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <h1>Community Platform</h1>
          <p>Connect. Share. Grow.</p>
        </div>

        <nav className="main-navigation">
          <Link to="/">Home</Link>

          {enabledModules.map((module) => (
            <Link key={module.id} to={module.path}>
              {module.name}
            </Link>
          ))}

          {!loading && user && (
            <Link to="/profile">My Profile</Link>
          )}
        </nav>

        <div className="auth-navigation">
          {loading ? (
            <span>Checking session...</span>
          ) : user ? (
            <>
              <Link
                to="/notifications"
                aria-label={`Notifications, ${unreadCount} unread`}
                title="Notifications"
              >
                🔔 Notifications
                {unreadCount > 0 && (
                  <span className="notification-count">
                    {unreadCount}
                  </span>
                )}
              </Link>

              <span>Welcome, {user.name}</span>

              <button type="button" onClick={handleLogout}>
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Sign in</Link>
              <Link to="/register">Register</Link>
            </>
          )}
        </div>
      </header>

      <main className="main-content">
        <Outlet />
      </main>

      <footer className="app-footer">
        <p>Community Platform &copy; 2026</p>
      </footer>
    </div>
  );
}

export default AppShell;
