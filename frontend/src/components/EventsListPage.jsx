import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { CalendarDays, ChevronRight, LockKeyhole, MapPin, ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Tabs } from "@/components/Tabs";
import { EmptyState } from "@/components/EmptyState";
import { PageLoader } from "@/components/Spinner";
import { EventDetailModal } from "@/components/EventDetailModal";
import { ProtectedImage } from "@/components/ProtectedImage";
import { getEvents, getMyEvents } from "@/api/events";
import { getErrorMessage } from "@/lib/api";
import { formatDate, formatLabel } from "@/lib/format";
import { getEventImage } from "@/lib/eventImage";

const EventListItem = ({ event, onRegistered }) => {
    const [detailsOpen, setDetailsOpen] = useState(false);
    const venue = event.meeting_link || event.is_online ? "Virtual" : event.venue;
    return (<div className="min-w-0">
      <button type="button" onClick={() => setDetailsOpen(true)}
        className="group flex w-full min-w-0 items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-card transition hover:border-primary-300 hover:shadow-card-hover">
        <span className="flex w-14 shrink-0 flex-col items-center rounded-xl bg-primary-50 py-2 text-primary-700">
          <span className="text-[11px] font-bold uppercase tracking-widest">{formatDate(event.event_date, "MMM")}</span>
          <span className="text-xl font-bold leading-tight">{formatDate(event.event_date, "dd")}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-slate-900 transition-colors group-hover:text-primary-700">{event.event_name}</span>
          <span className="mt-1 block truncate text-sm text-slate-500">
            {[event.start_time, venue || "Venue to be announced", event.attendece_status && formatLabel(event.attendece_status)].filter(Boolean).join(" Â· ")}
          </span>
        </span>
        {event.has_access === false && <LockKeyhole className="size-4 shrink-0 text-amber-700" aria-label="No access to join" />}
        <ChevronRight className="size-5 shrink-0 text-slate-400 transition group-hover:text-primary-700" />
      </button>
      <EventDetailModal event={event} open={detailsOpen} onClose={() => setDetailsOpen(false)} onRegistered={onRegistered}/>
    </div>);
};

const StartupEventCard = ({ event, onRegistered }) => {
    const [detailsOpen, setDetailsOpen] = useState(false);
    const imageUrl = getEventImage(event);
    return (<>
      <article className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-lg">
        <button type="button" onClick={() => setDetailsOpen(true)} className="relative block h-48 w-full overflow-hidden bg-slate-900 text-left">
          <ProtectedImage src={imageUrl} fallback="/event.jpeg" alt={event.event_name} className="h-full w-full object-cover transition duration-300 group-hover:scale-105"/>
          <span className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/10 to-slate-950/20"/>
          <span className="absolute left-3 top-3 rounded-full bg-slate-950/75 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white">{event.event_type ? formatLabel(event.event_type) : "TRACE Session"}</span>
          <span className="absolute right-3 top-3 rounded-full bg-orange-500 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white">{formatLabel(event.status)}</span>
          {event.has_access === false && <span className="absolute right-3 bottom-3 grid size-9 place-items-center rounded-full bg-slate-950/75 text-white shadow" title="No access to join" aria-label="No access to join"><LockKeyhole className="size-4" /></span>}
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-lg bg-white/95 px-3 py-1.5 text-xs font-bold text-slate-900 shadow-sm"><CalendarDays className="size-3.5 text-violet-700"/>{formatDate(event.event_date, "d MMMM yyyy")}</span>
        </button>
        <div className="flex flex-1 flex-col p-5">
          <button type="button" onClick={() => setDetailsOpen(true)} className="text-left text-lg font-bold leading-snug text-slate-950 transition-colors hover:text-violet-700">{event.event_name}</button>
          {event.description && <p className="mt-2 line-clamp-2 min-h-10 text-sm leading-relaxed text-slate-600">{event.description}</p>}
          <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm">
            <span className="flex min-w-0 items-center gap-1.5 truncate text-slate-500"><MapPin className="size-4 shrink-0 text-violet-600"/>{event.venue || (event.is_online || event.meeting_link ? "Virtual" : "Venue to be announced")}</span>
            <button type="button" onClick={() => setDetailsOpen(true)} className="inline-flex shrink-0 items-center gap-1 font-semibold text-violet-700 hover:text-violet-900">View Details <ArrowRight className="size-4"/></button>
          </div>
        </div>
      </article>
      <EventDetailModal event={event} open={detailsOpen} onClose={() => setDetailsOpen(false)} onRegistered={onRegistered}/>
    </>);
};

export const EventsListPage = ({ showcase = false }) => {
    const [tab, setTab] = useState(showcase ? "all" : "upcoming");
    const [upcoming, setUpcoming] = useState([]);
    const [past, setPast] = useState([]);
    const [mine, setMine] = useState([]);
    const [loading, setLoading] = useState(true);
    const loadAll = () => {
        Promise.all([getEvents(), getMyEvents()])
            .then(([eventsRes, mineRes]) => {
            const events = eventsRes.data || [];
            setUpcoming(events.filter((event) => ["UPCOMING", "ONGOING"].includes(event.status)));
            setPast(events.filter((event) => ["COMPLETED", "CANCELLED"].includes(event.status)).sort((a, b) => new Date(b.event_date) - new Date(a.event_date)));
            setMine(mineRes.data);
        })
            .catch(error => toast.error(getErrorMessage(error, "Failed to load events")))
            .finally(() => setLoading(false));
    };
    useEffect(() => {
        loadAll();
    }, []);
    const lists = { upcoming, past, mine };
    const allEvents = [...upcoming, ...past].sort((a, b) => new Date(a.event_date) - new Date(b.event_date));
    const activeList = showcase ? (tab === "all" ? allEvents : lists[tab]) : lists[tab];
    return (<div>
      {showcase ? <header className="mb-8 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-800"><CalendarDays className="size-3.5"/>Networking &amp; Investment</span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">TRACE Angel X Events</h1>
        <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">Explore upcoming and past pitch sessions, founder-Angel roundtables, and cohort events.</p>
      </header> : <PageHeader title="Events & Sessions" subtitle="TRACE Angel X sessions, pitches and networking events."/>}

      {showcase ? (
        <div className="mb-6 flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Filter events">
          {[
            { label: "All Events", value: "all", count: allEvents.length },
            { label: "Upcoming Events", value: "upcoming", count: upcoming.length },
            { label: "Previous Events", value: "past", count: past.length },
          ].map((filter) => (
            <button
              key={filter.value}
              type="button"
              aria-pressed={tab === filter.value}
              onClick={() => setTab(filter.value)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${tab === filter.value ? "border-primary-700 bg-primary-700 text-white shadow-sm" : "border-slate-200 bg-white text-slate-700 hover:border-primary-300 hover:bg-primary-50 hover:text-primary-800"}`}
            >
              {filter.label}<span className={`ml-1.5 ${tab === filter.value ? "text-white/80" : "text-slate-400"}`}>{filter.count}</span>
            </button>
          ))}
        </div>
      ) : <Tabs value={tab} onChange={(v) => setTab(v)} tabs={[
            { label: "Upcoming", value: "upcoming", count: upcoming.length },
            { label: "Past Events", value: "past", count: past.length },
            { label: "My Events", value: "mine", count: mine.length },
        ]}/>}

      <div className="mt-6">
        {loading ? (<PageLoader />) : activeList.length === 0 ? (<EmptyState icon={<CalendarDays className="size-6"/>} title="No events here yet"/>) : (<div className={showcase ? "grid gap-5 sm:grid-cols-2 xl:grid-cols-3" : "grid gap-3 md:grid-cols-2 xl:grid-cols-3"}>
            {activeList.map((event) => showcase ? <StartupEventCard key={event._id} event={event} onRegistered={loadAll}/> : <EventListItem key={event._id} event={event} onRegistered={loadAll}/>)}
          </div>)}
      </div>
    </div>);
};
