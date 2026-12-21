
import { Link } from "react-router-dom";

export interface Community {
  _id: string;
  name: string;
  description: string;
  type: string;
}

interface CommunityCardProps {
  community: Community;
}

function CommunityCard({ community }: CommunityCardProps) {
  return (
    <article className="community-card">
      <h2>{community.name}</h2>

      <p>{community.description}</p>

      <span className="community-type">
        {community.type}
      </span>

      <Link to={`/communities/${community._id}`}>
        View Community
      </Link>
    </article>
  );
}

export default CommunityCard;
