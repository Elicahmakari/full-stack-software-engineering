
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import CommunityCard from "../components/CommunityCard";
import type { Community } from "../components/CommunityCard";

function CommunitiesPage() {
  const [communities, setCommunities] = useState<Community[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const fetchCommunities = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `/api/communities?search=${encodeURIComponent(search)}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error("Failed to load communities.");
        }

        const data: Community[] = await response.json();
        setCommunities(data);
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          setError("Unable to load communities. Please try again.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchCommunities();

    return () => controller.abort();
  }, [search]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearch(searchInput.trim());
  };

  return (
    <section className="communities-page">
      <h1>Discover Communities</h1>
      <p>Find and connect with communities that interest you.</p>

      <form onSubmit={handleSearch} className="search-form">
        <input
          type="text"
          placeholder="Search communities..."
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <button type="submit">Search</button>
      </form>

      {loading && <p>Loading communities...</p>}

      {error && <p role="alert">{error}</p>}

      {!loading && !error && communities.length === 0 && (
        <p>No communities found.</p>
      )}

      {!loading && !error && (
        <div className="communities-grid">
          {communities.map((community) => (
            <CommunityCard
              key={community._id}
              community={community}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default CommunitiesPage;
