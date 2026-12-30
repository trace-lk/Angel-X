import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight, Building2, CalendarDays, ChevronRight,
  LockKeyhole, MapPin, MessageCircleQuestion, Presentation, Rocket, Send,
} from "lucide-react";
import { getEvents } from "@/api/events";
import { getMyProfile } from "@/api/profile";
import { useFetch } from "@/hooks/useFetch";
import { formatDate, formatLabel } from "@/lib/format";
import { getEventImage } from "@/lib/eventImage";
import { EventDetailModal } from "./EventDetailModal";
import { ProtectedImage } from "./ProtectedImage";
import { InquiriesPage } from "./InquiriesPage";
import { Spinner } from "./Spinner";

const startupCards = [
  {
    id: "events",
    to: "#events",
    label: "Events & Sessions",
    desc: "Discover and register for upcoming events.",
    icon: CalendarDays,
    iconBg: "bg-blue-500/25 text-blue-200 ring-1 ring-blue-300/30",
  },
  {
    id: "pitches",
    to: "#pitches",
    label: "Pitch Decks & Videos",
    desc: "Upload, share, or review pitch materials.",
    icon: Presentation,
    iconBg: "bg-orange-500/25 text-orange-200 ring-1 ring-orange-300/30",
  },
  {
    id: "inquiries",
    to: "#inquiries",
    label: "Inquiries & Support",
    desc: "Ask questions and get support from TRACE.",
    icon: MessageCircleQuestion,
    iconBg: "bg-primary-500/30 text-primary-200 ring-1 ring-primary-300/30",
  },
];

const investorCards = [
  {
    id: "events",
    to: "#events",
    label: "Events & Sessions",
    desc: "Discover and register for upcoming events.",
    icon: CalendarDays,
    iconBg: "bg-blue-500/25 text-blue-200 ring-1 ring-blue-300/30",
  },
  {
    id: "startups",
    to: "#startups",
    label: "Featured Startups",
    desc: "Explore curated startups in the network.",
    icon: Building2,
    iconBg: "bg-orange-500/25 text-orange-200 ring-1 ring-orange-300/30",
  },
  {
    id: "inquiries",
    to: "#inquiries",
    label: "Inquiries & Support",
    desc: "Ask questions and get support from TRACE.",
    icon: MessageCircleQuestion,
    iconBg: "bg-primary-500/30 text-primary-200 ring-1 ring-primary-300/30",
  },
];

export const SectionHeading = ({ title, to, action, children }) => (
  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
    <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">{title}</h2>
    {to && <Link to={to} className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:underline">
      {action} <ArrowRight className="size-4" />
    </Link>}
    {children}
  </div>
);

const EventSchedule = ({ base, schedule }) => {
  const [selected, setSelected] = useState(null);
  const events = (schedule.data?.data || [])
    .filter((event) => event.status !== "CANCELLED")
    .sort((a, b) => {
      const aPast = new Date(a.event_date) < new Date();
      const bPast = new Date(b.event_date) < new Date();
      if (aPast !== bPast) return aPast ? 1 : -1;
      return aPast
        ? new Date(b.event_date) - new Date(a.event_date)
        : new Date(a.event_date) - new Date(b.event_date);
    });
  return (
    <section id="events" tabIndex={-1} className="w-full border-b border-slate-200/70 bg-white py-10 sm:py-14 lg:flex lg:min-h-[calc(100svh-4.5rem)] lg:flex-col lg:justify-center">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-800"><CalendarDays className="size-3.5"/>Networking &amp; Investment</span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">TRACE Angel X Events</h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">Explore upcoming and past pitch sessions, founder-Angel roundtables, and cohort events.</p>
          <Link to={base + "/events"} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 hover:underline">All events <ArrowRight className="size-4"/></Link>
        </div>
        {schedule.loading ? <Spinner /> : schedule.error ? <p role="alert">{schedule.error}</p> :
          !events.length ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-slate-300/80 bg-white/80 p-8 text-center sm:p-14">
              <span className="grid size-12 place-items-center rounded-2xl bg-primary-100 text-primary-600">
                <CalendarDays className="size-6" />
              </span>
              <div>
                <p className="text-base font-semibold text-slate-900">No upcoming events</p>
                <p className="mt-1 text-sm text-slate-500">You can still browse past events and your registrations.</p>
              </div>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {events.slice(0, 3).map(event => (
                <article key={event._id} className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-lg">
                  <button type="button" onClick={() => setSelected(event)} className="relative block h-48 w-full overflow-hidden bg-slate-900 text-left">
                    <ProtectedImage src={getEventImage(event)} fallback="/event.jpeg" alt={event.event_name} className="h-full w-full object-cover transition duration-300 group-hover:scale-105"/>
                    <span className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/10 to-slate-950/20"/>
                    <span className="absolute left-3 top-3 rounded-full bg-slate-950/75 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white">{event.event_type ? formatLabel(event.event_type) : "TRACE Session"}</span>
                    <span className="absolute right-3 top-3 rounded-full bg-orange-500 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white">{formatLabel(event.status)}</span>
                    {event.has_access === false && <span className="absolute right-3 bottom-3 grid size-9 place-items-center rounded-full bg-slate-950/75 text-white shadow" title="No access to join" aria-label="No access to join"><LockKeyhole className="size-4" /></span>}
                    <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-xs font-bold text-slate-900 shadow-sm"><CalendarDays className="size-3.5 text-violet-700"/>{formatDate(event.event_date, "d MMMM yyyy")}</span>
                  </button>
                  <div className="flex flex-1 flex-col p-5">
                    <button type="button" onClick={() => setSelected(event)} className="text-left text-lg font-bold leading-snug text-slate-950 transition-colors hover:text-violet-700">{event.event_name}</button>
                    {event.description && <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-relaxed text-slate-600">{event.description}</p>}
                    <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm">
                      <span className="flex min-w-0 items-center gap-1.5 truncate text-slate-500"><MapPin className="size-4 shrink-0 text-violet-600"/>{event.venue || (event.is_online || event.meeting_link ? "Virtual" : "Venue to be announced")}</span>
                      <button type="button" onClick={() => setSelected(event)} className="inline-flex shrink-0 items-center gap-1 font-semibold text-violet-700 hover:text-violet-900">View Details <ArrowRight className="size-4"/></button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
      </div>
      {selected && <EventDetailModal event={selected} open onClose={() => setSelected(null)} onRegistered={schedule.refetch} />}
    </section>
  );
};

export const MemberHome = ({ startup = false, children }) => {
  const base = startup ? "/startup" : "/investor";
  const profile = useFetch(getMyProfile);
  const schedule = useFetch(() => getEvents());
  const name = startup ? (profile.data?.data?.founder_name || profile.data?.data?.startup_name) : profile.data?.data?.full_name;
  const cards = startup ? startupCards : investorCards;
  const heroImage = startup ? "/Angel-startups.jpeg" : "/Angel-Investor.png";
  const heroAlt = startup ? "TRACE Angel X community" : "TRACE Angel X investor community";

  return (
    <div>
      <section
        aria-label="Welcome and shortcuts"
        className="relative flex min-h-svh w-full flex-col justify-between overflow-hidden bg-slate-950"
      >
        {/* Full-bleed background photo spanning the entire hero viewport */}
        <img
          src={heroImage}
          alt={heroAlt}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className={
            startup
              ? "absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/45 to-slate-950/80"
              : "absolute inset-0 bg-gradient-to-b from-slate-950/65 via-slate-950/50 to-slate-950/85"
          }
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-slate-950/70 via-slate-950/35 to-transparent"
        />

        {/* Top spacer for the overlapping header */}
        <div className="h-20 shrink-0" aria-hidden="true" />

        {/* Main Hero Content */}
        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 items-center px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="max-w-4xl">
            <div className="flex items-center gap-2.5">
              <span className="h-0.5 w-8 shrink-0 rounded-full bg-white/80" aria-hidden="true" />
              <p className="text-sm font-semibold tracking-wide text-white drop-shadow-sm sm:text-base lg:text-lg">
                {name ? `Welcome, ${name}` : "Welcome to TRACE Angel X"}
              </p>
            </div>

            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white drop-shadow-sm sm:text-5xl lg:whitespace-nowrap lg:text-[3.6rem] lg:leading-[1.12]">
              {startup ? (
                <>Connect | Pitch | <span className="text-primary-300">Collaborate</span></>
              ) : (
                <>Discover | Invest | <span className="text-primary-300">Collaborate</span></>
              )}
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-100/95 drop-shadow-xs sm:text-base lg:text-lg">
              {startup
                ? "A platform to explore events, share your pitch decks, and get in touch with the TRACE team."
                : "Discover curated startups, track your investments, and connect with founders at TRACE."}
            </p>

            {/* CTA Buttons */}
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to={startup ? "#events" : "#startups"}
                className="inline-flex items-center gap-2 rounded-xl bg-primary-600 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-slate-950/30 transition hover:bg-primary-500"
              >
                <Rocket className="size-4 shrink-0" />
                <span>{startup ? "Networking Events" : "Explore Startups"}</span>
                <ArrowRight className="size-4 shrink-0" />
              </Link>
              <Link
                to="#inquiries"
                className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-6 py-3.5 text-base font-semibold text-white backdrop-blur-md transition hover:border-white/60 hover:bg-white/20"
              >
                <Send className="size-4 shrink-0 text-primary-200" />
                <span>{startup ? "Find Investor / Mentor" : "Send an Inquiry"}</span>
              </Link>
              {startup && (
                <Link
                  to="/startup/profile?edit=1"
                  className="inline-flex items-center gap-2 rounded-xl border border-primary-300/45 bg-primary-950/45 px-6 py-3.5 text-base font-semibold text-primary-100 backdrop-blur-md transition hover:border-primary-200 hover:bg-primary-900/60 hover:text-white"
                >
                  <span>Update Status</span>
                  <ArrowRight className="size-4 shrink-0" />
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Glassmorphic Shortcut Cards overlaid at bottom of hero image */}
        <div className="relative z-10 w-full pb-5 pt-2 sm:pb-6 lg:pb-8">
          <nav
            aria-label="Jump to a section"
            className={`mx-auto grid w-full max-w-7xl grid-cols-1 gap-2.5 px-4 sm:grid-cols-2 sm:px-6 lg:gap-3 lg:px-8 ${
              startup ? "lg:grid-cols-4" : "lg:grid-cols-3"
            }`}
          >
            {cards.map(({ id, to, label, desc, icon: Icon, iconBg }) => (
              <Link
                key={id}
                to={to}
                className="group flex min-h-[5.5rem] items-center gap-4 rounded-2xl border border-white/20 bg-white/12 px-5 py-4 text-white shadow-md shadow-slate-950/20 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/20"
              >
                <span className={`grid size-12 shrink-0 place-items-center rounded-xl backdrop-blur-xs ${iconBg}`}>
                  <Icon className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold tracking-tight text-white sm:text-base">
                    {label}
                  </span>
                  <span className="mt-1 line-clamp-2 block text-xs leading-snug text-slate-200/90 sm:text-sm">
                    {desc}
                  </span>
                </div>
                <ChevronRight className="size-5 shrink-0 text-white/60 transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
              </Link>
            ))}
          </nav>
        </div>
      </section>

      <EventSchedule base={base} schedule={schedule} />
      {children}
      <InquiriesPage />
    </div>
  );
};
