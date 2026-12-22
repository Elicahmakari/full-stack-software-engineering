
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { EventDto } from "@platform/shared";
import { apiFetch } from "../../core/api";

function EventDetailPage() {
  const { id } = useParams<{ id: string }>();

  const [event, setEvent] = useState<EventDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadEvent() {
      try {
        if (!id) {
          throw new Error("Event ID is missing.");
        }

        const response = await apiFetch(`/api/events/${id}`);

        if (!response.ok) {
          throw new Error("Could not load event details.");
        }

        const data: EventDto = await response.json();

        if (active) {
          setEvent(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadEvent();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <section className="page">
        <p>Loading event details...</p>
      </section>
    );
  }

  if (error || !event) {
    return (
      <section className="page">
        <h2>Event Details</h2>
        <p role="alert">{error || "Event not found."}</p>
        <Link to="/events">Back to Events</Link>
      </section>
    );
  }

  const seatsLeft = Math.max(
    0,
    event.capacity - event.rsvpCount,
  );

  return (
    <section className="page event-detail-page">
      <Link to="/events">← Back to Events</Link>

      <h1>{event.title}</h1>

      {event.cancelled && (
        <p role="alert">This event has been cancelled.</p>
      )}

      <section className="event-detail-card">
        <h2>Event Description</h2>
        <p>{event.description}</p>

        <h2>Event Information</h2>

        <p>
          <strong>Venue:</strong> {event.venue}
        </p>

        <p>
          <strong>Starts:</strong>{" "}
          {new Date(event.startsAt).toLocaleString()}
        </p>

        <p>
          <strong>Ends:</strong>{" "}
          {new Date(event.endsAt).toLocaleString()}
        </p>

        <p>
          <strong>Available seats:</strong> {seatsLeft}
        </p>

        <p>
          <strong>RSVPs:</strong>{" "}
          {event.rsvpCount} / {event.capacity}
        </p>

        <p>
          <strong>Status:</strong>{" "}
          {event.cancelled ? "Cancelled" : "Active"}
        </p>
      </section>
    </section>
  );
}

export default EventDetailPage;
