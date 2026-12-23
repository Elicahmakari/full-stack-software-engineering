import { Navigate, Route, Routes } from "react-router-dom";

import AppShell from "./core/layout/AppShell";
import CommunitiesPage from "./core/pages/CommunitiesPage";
import CommunityPage from "./core/pages/CommunityPage";
import NotFoundPage from "./core/pages/NotFoundPage";
import LoginPage from "./core/pages/LoginPage";
import RegisterPage from "./core/pages/RegisterPage";
import ProfilePage from "./core/pages/ProfilePage";
import NotificationsPage from "./core/pages/NotificationsPage";
import RequireAuth from "./core/auth/RequireAuth";

import { enabledModules } from "./core/modules";

import EventsPage from "./modules/events/EventsPage";
import EventDetailPage from "./modules/events/EventDetailPage";
import MarketplacePage from "./modules/marketplace/MarketplacePage";

function App() {
  const eventsEnabled = enabledModules.some(
    (module) => module.id === "events",
  );

  const marketplaceEnabled = enabledModules.some(
    (module) => module.id === "marketplace",
  );

  return (
    <Routes>
      <Route path="/" element={<AppShell />}>
        <Route index element={<Navigate to="/communities" replace />} />

        <Route path="communities" element={<CommunitiesPage />} />
        <Route path="communities/:id" element={<CommunityPage />} />

        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />

        <Route element={<RequireAuth />}>
          <Route path="profile" element={<ProfilePage />} />
          <Route path="notifications" element={<NotificationsPage />} />

          {eventsEnabled && (
            <>
              <Route path="events" element={<EventsPage />} />
              <Route path="events/:id" element={<EventDetailPage />} />
            </>
          )}

          {marketplaceEnabled && (
            <Route
              path="marketplace"
              element={<MarketplacePage />}
            />
          )}
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

export default App;