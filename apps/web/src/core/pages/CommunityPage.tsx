
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { Community } from "../components/CommunityCard";
import JoinButton from "../components/JoinButton";
import { apiFetch } from "../api";

function CommunityPage() {
  const { id } = useParams<{ id: string }>();

  const [community, setCommunity] = useState<Community | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const fetchCommunity = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await apiFetch(`/api/communities/${id}`, {
          signal: controller.signal,
        });

        if (response.status === 404) {
          throw new Error("Community not found.");
        }

        if (!response.ok) {
          throw new Error("Unable to load community details.");
        }

        const data: Community = await response.json();
        setCommunity(data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    if (id) {
      void fetchCommunity();
    }

    return () => controller.abort();
  }, [id]);

  if (loading) {
    return <p>Loading community details...</p>;
  }

  if (error || !community) {
    return (
      <section>
        <h1>{error || "Community not found."}</h1>
        <Link to="/communities">Back to Communities</Link>
      </section>
    );
  }

  return (
    <section className="community-detail">
      <h1>{community.name}</h1>
      <p>{community.description}</p>

      <p>
        <strong>Community type:</strong> {community.type}
      </p>

      {id && <JoinButton communityId={id} />}

      <Link to="/communities">Back to Communities</Link>
    </section>
  );
}

export default CommunityPage;
