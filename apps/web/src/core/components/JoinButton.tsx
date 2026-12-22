
import { useState } from "react";
import { useAuth } from "../auth/AuthContext";
import { Link } from "react-router-dom";
import { apiFetch } from "../api";

interface JoinButtonProps {
  communityId: string;
}

export default function JoinButton({
  communityId,
}: JoinButtonProps) {
  const { user, accessToken } = useAuth();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleJoin() {
    if (!user || !accessToken) {
      setError("Please sign in before joining this community.");
      return;
    }

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await apiFetch(
        `/api/communities/${communityId}/members`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId: user.id,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          Array.isArray(data.message)
            ? data.message.join(", ")
            : data.message || "Could not join community",
        );
      }

      setMessage("You have successfully joined this community!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not join community",
      );
    } finally {
      setLoading(false);
    }
  }

  if (!user) {
    return (
      <div>
        <p>Sign in to join this community.</p>
        <Link to="/login">Sign in</Link>
      </div>
    );
  }

  return (
    <div className="join-community">
      <button
        type="button"
        onClick={handleJoin}
        disabled={loading}
      >
        {loading ? "Joining..." : "Join Community"}
      </button>

      {message && <p className="form-success">{message}</p>}
      {error && <p className="form-error">{error}</p>}
    </div>
  );
}
