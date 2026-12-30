import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, Clock, ExternalLink, MapPin, Share2, Users } from "lucide-react";
import { getPublicEvent } from "@/api/events";
import { StatusBadge } from "@/components/Badge";
import { PublicEventPhotos } from "@/components/PublicEventPhotos";
import { PageLoader } from "@/components/Spinner";
import { buildGoogleCalendarUrl } from "@/lib/calendar";
import { formatDate, formatLabel } from "@/lib/format";
import { useAuthStore } from "@/store/authStore";

const EventFact = ({ icon: Icon, label, children }) => (
  <div className="flex items-start gap-3">
    <dt className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-700">
      <Icon className="size-5" />
      <span className="sr-only">{label}</span>
    </dt>
    <dd className="min-w-0 self-center text-base font-semibold text-slate-900">{children}</dd>
  </div>
);

const shareEvent = async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    toast.success("Event link copied");
  } catch {
    toast.error("Couldn’t copy the link. Copy the address from your browser.");
  }
};

const Participation = () => {
  const user = useAuthStore((state) => state.user);
  const member = user?.account_status === "APPROVED";
  const eventsPath = user?.role === "INVESTOR" ? "/investor/events" : user?.role === "TRACE ADMIN" ? "/admin/events" : "/startup/events";

  return (
    <aside className="rounded-2xl bg-gradient-to-br from-primary-900 to-primary-950 p-6 text-white sm:p-8">
      <h2 className="text-xl font-bold">Participate in Angel X events</h2>
      <p className="mt-3 text-sm leading-relaxed text-primary-100">
        Approved members can register for events open to their role and cohort.
      </p>
      <Link
        to={member ? eventsPath : "/login"}
        className="mt-5 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-4 font-semibold text-primary-800 hover:bg-primary-50"
      >
        {member ? "View Member Events" : "Member Sign In"} <ArrowRight className="size-4" />
      </Link>
      {!user && (
        <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm font-semibold">
          <Link className="py-2 underline underline-offset-4" to="/signup/startup">Join as a Startup</Link>
          <Link className="py-2 underline underline-offset-4" to="/signup/investor">Join Investors</Link>
        </div>
      )}
      <p className="mt-5 border-t border-white/20 pt-4 text-sm text-primary-100">
        Questions? <a className="font-medium text-white hover:underline" href="mailto:innovation@trace.lk">innovation@trace.lk</a>
      </p>
    </aside>
  );
};

export const PublicEventDetail = () => {
  const { id } = useParams();
  return <EventDetails key={id} id={id} />;
};

const EventDetails = ({ id }) => {
  const [event, setEvent] = useState(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    window.scrollTo({ top: 0, behavior: "instant" });
    getPublicEvent(id)
      .then(({ data }) => {
        if (active) setEvent(data);
      })
      .catch((err) => {
        if (active) setError([400, 404].includes(err.response?.status) ? "missing" : "unavailable");
      });
    return () => { active = false; };
  }, [id, retry]);

  if (!event) {
    return (
      <div className="grid min-h-[65vh] place-items-center bg-primary-50 px-4 text-center">
        {error ? (
          <div role="alert">
            <h1 className="text-3xl font-bold text-slate-900">
              {error === "missing" ? "Event not found" : "We couldn’t load this event"}
            </h1>
            <div className="mt-6 flex items-center justify-center gap-6 font-semibold text-primary-700">
              <Link to="/#events" className="underline">Back to Events</Link>
              {error === "unavailable" && (
                <button onClick={() => { setError(""); setRetry((n) => n + 1); }}>Try again</button>
              )}
            </div>
          </div>
        ) : <PageLoader />}
      </div>
    );
  }

  const description = event.full_description || event.description;
  const hasInfo = description || event.highlights?.length || event.agenda?.length;
  const canAddToCalendar = event.event_date && event.start_time && ["UPCOMING", "ONGOING"].includes(event.status);

  return (
    <article className="min-h-screen bg-gradient-to-b from-primary-100 via-primary-50 to-white pb-16 text-slate-900 [overflow-wrap:anywhere]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-3 py-5 sm:py-7">
          <Link to="/#events" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary-800 hover:underline">
            <ArrowLeft className="size-4" /> Back to Events
          </Link>
          <button
            type="button"
            onClick={shareEvent}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-primary-200 bg-white px-4 text-sm font-semibold text-primary-800 hover:bg-primary-50"
          >
            <Share2 className="size-4" /> Share
          </button>
        </div>

        <div className="grid items-center gap-6 rounded-3xl border border-primary-100 bg-white p-4 shadow-sm sm:p-6 lg:grid-cols-[1.4fr_1fr] lg:gap-10 lg:p-8">
          <PublicEventPhotos event={event} />
          <div className="min-w-0 px-1 pb-2 lg:px-0 lg:pb-0">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold uppercase tracking-widest text-primary-700">
                {event.event_type && event.event_type !== "OTHER" ? formatLabel(event.event_type) : "TRACE Angel X"}
              </span>
              {event.status && <StatusBadge status={event.status} />}
            </div>
            <h1 className="mt-4 text-balance text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-[2.5rem] lg:leading-tight">
              {event.event_name}
            </h1>
            <dl className="mt-6 space-y-4 border-t border-slate-200 pt-6">
              <EventFact icon={CalendarDays} label="Date">
                {event.event_date ? formatDate(event.event_date, "EEEE, d MMMM yyyy") : "Date to be confirmed"}
              </EventFact>
              <EventFact icon={Clock} label="Time">
                {event.start_time ? (
                  <>{event.start_time}{event.end_time && ` – ${event.end_time}`} <span className="text-sm font-normal text-slate-600">Sri Lanka time</span></>
                ) : "Time to be confirmed"}
              </EventFact>
              {(event.venue || event.address) && (
                <EventFact icon={MapPin} label="Location">
                  {event.venue || event.address}
                  {event.venue && event.address && <span className="block text-sm font-normal text-slate-600">{event.address}</span>}
                </EventFact>
              )}
              {event.speaker && (
                <EventFact icon={Users} label="Host or speaker">
                  <span className="block text-xs font-medium text-slate-600">Host / Speaker</span>
                  {event.speaker}
                </EventFact>
              )}
            </dl>
            {canAddToCalendar && (
              <a href={buildGoogleCalendarUrl(event)} target="_blank" rel="noreferrer" className="mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary-700 px-3 text-sm font-semibold text-white hover:bg-primary-800">
                Add to Google Calendar <ExternalLink className="size-4" />
              </a>
            )}
          </div>
        </div>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1.4fr_1fr]">
          {hasInfo ? (
            <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white px-6 shadow-sm sm:px-8">
              {description && (
                <section className="py-7">
                  <h2 className="text-2xl font-bold">About This Event</h2>
                  <p className="mt-3 whitespace-pre-line leading-7 text-slate-600">{description}</p>
                </section>
              )}
              {event.highlights?.length > 0 && (
                <section className="py-7">
                  <h2 className="text-2xl font-bold">Key Highlights</h2>
                  <ul className="mt-4 space-y-3">
                    {event.highlights.map((highlight, i) => (
                      <li key={i} className="flex gap-3 text-slate-700">
                        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary-700" /> {highlight}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {event.agenda?.length > 0 && (
                <section className="py-7">
                  <h2 className="text-2xl font-bold">Event Agenda</h2>
                  <ol className="mt-5 space-y-4 border-l-2 border-primary-200 pl-5">
                    {event.agenda.map((slot, i) => (
                      <li key={i} className="relative">
                        <span className="absolute top-1.5 -left-[27px] size-3 rounded-full bg-primary-600 ring-4 ring-white" />
                        {slot.time && <p className="text-sm font-semibold text-primary-700">{slot.time}</p>}
                        <p className="font-medium">{slot.title}</p>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </div>
          ) : null}
          <div className={hasInfo ? "" : "lg:col-span-2"}>
            <Participation />
          </div>
        </div>
      </div>
    </article>
  );
};

