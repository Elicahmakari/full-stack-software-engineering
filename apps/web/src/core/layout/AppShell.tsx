
import { Link, Outlet } from "react-router-dom";
import { enabledModules } from "../modules";

function AppShell() {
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
        </nav>
      </header>

      <main className="main-content">
        <Outlet />
      </main>

      <footer className="app-footer">
        <p>Community Platform © 2026</p>
      </footer>
    </div>
  );
}

export default AppShell;
