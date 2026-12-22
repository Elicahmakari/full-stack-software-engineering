
import { useEffect, useState } from "react";
import CommunityCard from "../components/CommunityCard";
import type { Community } from "../components/CommunityCard";
import useDebounce from "../hooks/useDebounce";
import { apiFetch } from "../api";

function CommunitiesPage() {
  const [communities, setCommunities] = useState<Community[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebounce(searchInput, 400);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchCommunities() {
      setLoading(true);
      setError("");

      try {
        const query = debouncedSearch.trim();
        const url = query
          ? `/api/communities?search=${encodeURIComponent(query)}`
          : "/api/communities";

        const response = await apiFetch(url, {
          signal: controller.signal,
        });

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
    }

    void fetchCommunities();

    return () => controller.abort();
  }, [debouncedSearch]);

  return (
    <section className="communities-page">
      <h1>Discover Communities</h1>
      <p>Find and connect with communities that interest you.</p>

      <form
        className="search-form"
        onSubmit={(event) => event.preventDefault()}
      >
        <input
          type="text"
          placeholder="Search communities..."
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          aria-label="Search communities"
        />

        <button type="submit">Search</button>
      </form>

      {loading && <p>Loading communities...</p>}

      {error && <p role="alert">{error}</p>}

      {!loading && !error && communities.length === 0 && (
        <p>No communities found.</p>
      )}

      {!loading && !error && communities.length > 0 && (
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
