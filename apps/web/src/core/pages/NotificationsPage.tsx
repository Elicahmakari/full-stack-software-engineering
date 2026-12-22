
import { useEffect, useState } from "react";
import { apiFetch } from "../api";

interface Notification {
  _id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadNotifications() {
    try {
      const response = await apiFetch("/api/notifications");

      if (!response.ok) {
        throw new Error("Could not load notifications");
      }

      const data = await response.json();
      setNotifications(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong",
      );
    } finally {
      setLoading(false);
    }
  }

  async function markAsRead(id: string) {
    try {
      const response = await apiFetch(`/api/notifications/${id}/read`, {
        method: "PATCH",
      });

      if (!response.ok) {
        throw new Error("Could not mark notification as read");
      }

      setNotifications((previous) =>
        previous.map((notification) =>
          notification._id === id
            ? { ...notification, isRead: true }
            : notification,
        ),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong",
      );
    }
  }

  async function markAllAsRead() {
    try {
      const response = await apiFetch("/api/notifications/read-all", {
        method: "PATCH",
      });

      if (!response.ok) {
        throw new Error("Could not mark all notifications as read");
      }

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          isRead: true,
        })),
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong",
      );
    }
  }

  useEffect(() => {
    void loadNotifications();
  }, []);

  if (loading) {
    return <p>Loading notifications...</p>;
  }

  return (
    <section className="page">
      <h2>Notifications</h2>
      <p>Stay updated with activity in your communities.</p>

      {error && <p role="alert">{error}</p>}

      {notifications.some((notification) => !notification.isRead) && (
        <button type="button" onClick={markAllAsRead}>
          Mark all as read
        </button>
      )}

      {notifications.length === 0 ? (
        <p>You have no notifications yet.</p>
      ) : (
        <div className="notifications-list">
          {notifications.map((notification) => (
            <article
              key={notification._id}
              className={`notification-item ${
                notification.isRead ? "read" : "unread"
              }`}
            >
              <h3>{notification.title}</h3>
              <p>{notification.message}</p>

              <small>
                {new Date(notification.createdAt).toLocaleString()}
              </small>

              {!notification.isRead && (
                <button
                  type="button"
                  onClick={() => markAsRead(notification._id)}
                >
                  Mark as read
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default NotificationsPage;
