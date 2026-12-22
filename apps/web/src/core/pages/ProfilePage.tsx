
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthContext";
import { apiFetch } from "../api";

export default function ProfilePage() {
  const { user, accessToken, refreshMe } = useAuth();

  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [location, setLocation] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [skills, setSkills] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setBio(user.profile?.bio || "");
      setLocation(user.profile?.location || "");
      setAvatarUrl(user.profile?.avatarUrl || "");
      setSkills((user.skills || []).join(", "));
    }
  }, [user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!accessToken) {
      setError("Your session has expired. Please sign in again.");
      return;
    }

    setSaving(true);

    try {
      const response = await apiFetch("/api/users/me", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          bio,
          location,
          avatarUrl: avatarUrl || undefined,
          skills: skills
            .split(",")
            .map((skill) => skill.trim())
            .filter(Boolean),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          Array.isArray(data.message)
            ? data.message.join(", ")
            : data.message || "Could not update profile",
        );
      }

      await refreshMe();
      setMessage("Your profile was updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not update profile",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!user) {
    return <p className="page-message">Loading profile...</p>;
  }

  return (
    <section className="profile-page">
      <div className="profile-card">
        <h1>My Profile</h1>
        <p>Manage your personal information.</p>

        {message && <p className="form-success">{message}</p>}
        {error && <p className="form-error">{error}</p>}

        <form onSubmit={handleSubmit}>
          <label htmlFor="profile-name">Full name</label>
          <input
            id="profile-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />

          <label htmlFor="profile-email">Email address</label>
          <input id="profile-email" value={user.email} disabled />

          <label htmlFor="profile-bio">Biography</label>
          <textarea
            id="profile-bio"
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            rows={4}
            maxLength={500}
          />

          <label htmlFor="profile-location">Location</label>
          <input
            id="profile-location"
            value={location}
            onChange={(event) => setLocation(event.target.value)}
          />

          <label htmlFor="profile-avatar">Avatar URL</label>
          <input
            id="profile-avatar"
            type="url"
            value={avatarUrl}
            onChange={(event) => setAvatarUrl(event.target.value)}
          />

          <label htmlFor="profile-skills">
            Skills (separated by commas)
          </label>
          <input
            id="profile-skills"
            value={skills}
            onChange={(event) => setSkills(event.target.value)}
            placeholder="React, TypeScript, Node.js"
          />

          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save profile"}
          </button>
        </form>
      </div>
    </section>
  );
}
