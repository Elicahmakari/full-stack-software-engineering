
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import type { EventDto, CreateEventDto } from "@platform/shared";

import { apiFetch } from "../../core/api";
import { useAuth } from "../../core/auth/AuthContext";

interface Community {
  _id: string;
  name: string;
  description: string;
  type: string;
}

type EventForm = CreateEventDto;

const initialForm: EventForm = {
  title: "",
  description: "",
  venue: "",
  communityId: "",
  startsAt: "",
  endsAt: "",
  capacity: 20,
};

function EventsPage() {
  const { user } = useAuth();

  const [events, setEvents] = useState<EventDto[]>([]);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [form, setForm] = useState<EventForm>(initialForm);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyEventId, setBusyEventId] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiFetch("/api/events");

      if (!response.ok) {
        throw new Error("Could not load events.");
      }

      const data: EventDto[] = await response.json();
      setEvents(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();

    async function loadCommunities() {
      try {
        const response = await apiFetch("/api/communities");

        if (!response.ok) {
          throw new Error("Could not load communities.");
        }

        const data: Community[] = await response.json();
        setCommunities(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not load communities.",
        );
      }
    }

    void loadCommunities();
  }, [loadEvents]);

  function updateForm(
    field: keyof EventForm,
    value: string | number,
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function handleCreateEvent(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (new Date(form.startsAt) >= new Date(form.endsAt)) {
      setError("The event end time must be after its start time.");
      return;
    }

    try {
      setSubmitting(true);

      const payload: CreateEventDto = {
        ...form,
        startsAt: new Date(form.startsAt).toISOString(),
        endsAt: new Date(form.endsAt).toISOString(),
        capacity: Number(form.capacity),
      };

      const response = await apiFetch("/api/events", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        const errorMessage = Array.isArray(result?.message)
          ? result.message.join(", ")
          : result?.message || "Unable to create event.";

        throw new Error(errorMessage);
      }

      setMessage("Event created successfully!");
      setForm(initialForm);

      await loadEvents();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create event.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRsvp(
    eventId: string,
    alreadyJoined: boolean,
  ) {
    try {
      setBusyEventId(eventId);
      setMessage("");
      setError("");

      const response = await apiFetch(
        `/api/events/${eventId}/rsvp`,
        {
          method: alreadyJoined ? "DELETE" : "POST",
        },
      );

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          result?.message || "Unable to update your RSVP.",
        );
      }

      setMessage(
        alreadyJoined
          ? "Your RSVP has been cancelled."
          : "You have successfully RSVP'd!",
      );

      await loadEvents();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update your RSVP.",
      );
    } finally {
      setBusyEventId(null);
    }
  }

  return (
    <section className="events-page">
      <h1>Community Events</h1>
      <p>Discover events, create activities and reserve your place.</p>

      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}

      <section className="create-event-section">
        <h2>Create a New Event</h2>

        <form onSubmit={handleCreateEvent}>
          <div>
            <label htmlFor="event-title">Event title</label>
            <input
              id="event-title"
              type="text"
              required
              maxLength={120}
              value={form.title}
              onChange={(event) =>
                updateForm("title", event.target.value)
              }
              placeholder="e.g. Community Technology Meetup"
            />
          </div>

          <div>
            <label htmlFor="event-description">Description</label>
            <textarea
              id="event-description"
              required
              maxLength={2000}
              value={form.description}
              onChange={(event) =>
                updateForm("description", event.target.value)
              }
              placeholder="Describe your event..."
            />
          </div>

          <div>
            <label htmlFor="event-community">Community</label>
            <select
              id="event-community"
              required
              value={form.communityId}
              onChange={(event) =>
                updateForm("communityId", event.target.value)
              }
            >
              <option value="">Select a community</option>

              {communities.map((community) => (
                <option key={community._id} value={community._id}>
                  {community.name}
                </option>
              ))}
            </select>

            {communities.length === 0 && (
              <p>No communities are currently available.</p>
            )}
          </div>

          <div>
            <label htmlFor="event-venue">Venue</label>
            <input
              id="event-venue"
              type="text"
              required
              maxLength={200}
              value={form.venue}
              onChange={(event) =>
                updateForm("venue", event.target.value)
              }
              placeholder="Enter event venue"
            />
          </div>

          <div>
            <label htmlFor="event-start">Start date and time</label>
            <input
              id="event-start"
              type="datetime-local"
              required
              value={form.startsAt}
              onChange={(event) =>
                updateForm("startsAt", event.target.value)
              }
            />
          </div>

          <div>
            <label htmlFor="event-end">End date and time</label>
            <input
              id="event-end"
              type="datetime-local"
              required
              value={form.endsAt}
              onChange={(event) =>
                updateForm("endsAt", event.target.value)
              }
            />
          </div>

          <div>
            <label htmlFor="event-capacity">Maximum attendees</label>
            <input
              id="event-capacity"
              type="number"
              min={1}
              required
              value={form.capacity}
              onChange={(event) =>
                updateForm("capacity", Number(event.target.value))
              }
            />
          </div>

          <button
            type="submit"
            disabled={submitting || communities.length === 0}
          >
            {submitting ? "Creating event..." : "Create Event"}
          </button>
        </form>
      </section>

      <hr />

      <section>
        <h2>Available Events</h2>

        {loading && <p>Loading events...</p>}

        {!loading && events.length === 0 && (
          <p>No events are available yet.</p>
        )}

        <div className="events-list">
          {events.map((event) => {
            const alreadyJoined =
              event.attendees?.some(
                (attendee) => attendee === user?.id,
              ) ?? false;

            const seatsLeft = Math.max(
              0,
              event.capacity - event.rsvpCount,
            );

            return (
              <article className="event-card" key={event._id}>
                <h3>{event.title}</h3>

                <p>
                  <Link to={`/events/${event._id}`}>
                    View Event Details
                  </Link>
                </p>

                <p>{event.description}</p>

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

                <button
                  type="button"
                  disabled={
                    busyEventId === event._id ||
                    (!alreadyJoined && seatsLeft === 0)
                  }
                  onClick={() =>
                    void handleRsvp(event._id, alreadyJoined)
                  }
                >
                  {busyEventId === event._id
                    ? "Please wait..."
                    : alreadyJoined
                      ? "Cancel RSVP"
                      : seatsLeft === 0
                        ? "Event Full"
                        : "RSVP"}
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </section>
  );
}

export default EventsPage;
