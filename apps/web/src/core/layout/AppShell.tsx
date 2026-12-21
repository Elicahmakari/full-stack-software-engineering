
import { Link, Outlet, useNavigate } from "react-router-dom";
import { enabledModules } from "../modules";
import { useAuth } from "../auth/AuthContext";

function AppShell() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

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
