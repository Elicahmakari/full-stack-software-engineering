
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { Community } from "../components/CommunityCard";

function CommunityPage() {
  const { id } = useParams<{ id: string }>();

  const [community, setCommunity] = useState<Community | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchCommunity = async () => {
      try {
        const response = await fetch(`/api/communities/${id}`);

        if (response.status === 404) {
          throw new Error("Community not found.");
        }

        if (!response.ok) {
          throw new Error("Unable to load community details.");
        }

        const data = await response.json();
        setCommunity(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchCommunity();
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

      <Link to="/communities">Back to Communities</Link>
    </section>
  );
}

export default CommunityPage;
