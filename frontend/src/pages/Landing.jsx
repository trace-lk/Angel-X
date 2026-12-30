import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Award, Building2, CalendarDays, CheckCircle2, ChevronDown, LineChart, MapPin, Rocket, ShieldCheck, UserCheck, Users, } from "lucide-react";
import { Card } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { PageLoader } from "@/components/Spinner";
import { getPublicEvents } from "@/api/events";
import { formatDate } from "@/lib/format";
import { PublicEventPhotos } from "@/components/PublicEventPhotos";

const steps = [
    { icon: UserCheck, title: "Register", text: "Startups and Angels submit their application through TRACE Angel X." },
    { icon: ShieldCheck, title: "Get Verified", text: "TRACE reviews every application to keep the ecosystem trusted and curated." },
    { icon: Users, title: "Connect", text: "Approved members access the network, events and introduction requests." },
    { icon: LineChart, title: "Grow", text: "Startups build investment readiness while Angels track real opportunities." },
];

const paths = [
    {
        id: "startups",
        title: "For Startups",
        image: "/Angel-startups.jpeg",
        alt: "Startup founders gathered at TRACE",
        benefits: ["Build investment readiness", "Access expert sessions", "Prepare for Angel pitches", "Connect with potential Angels"],
        to: "/signup/startup",
        action: "Join as a Startup",
    },
    {
        id: "investors",
        title: "For Investors",
        image: "/Investor.jpeg",
        alt: "Investors and founders meeting at TRACE events",
        benefits: ["Discover promising startups", "Explore startup profiles", "Connect through TRACE", "Track investment opportunities"],
        to: "/signup/investor",
        action: "Join Investors",
    },
];

const signupLink = "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary-700 px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-primary-800 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-400";

const SectionHeading = ({ title, children }) => (
  <div className="mx-auto mb-10 max-w-3xl text-center sm:mb-12">
    <h2 className="text-balance text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
      {title}
    </h2>
    <p className="mt-4 text-pretty text-base leading-relaxed text-slate-600 sm:text-lg">{children}</p>
  </div>
);

export const Landing = () => {
    const [events, setEvents] = useState(null);
    const [reduceMotion] = useState(() =>
        typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    );

    useEffect(() => {
        getPublicEvents()
            .then((res) => {
              setEvents(res.data || []);
            })
            .catch(() => setEvents([]));
    }, []);

    return (
      <div>
        {/* Hero (Centered, Full Viewport Height with Generated TRACE Expert City Background spanning behind header) */}
        <section
          id="home"
          className="relative flex min-h-screen scroll-mt-0 flex-col justify-between overflow-hidden px-4 pb-10 pt-28 sm:px-6 sm:pb-16 sm:pt-32 lg:px-8"
        >
          {/* Background video - Real TRACE Expert City */}
          <div className="absolute inset-0 z-0 overflow-hidden bg-slate-950">
            {reduceMotion ? (
              <img
                src="/trace-hero.jpg"
                alt=""
                aria-hidden="true"
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <video
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                poster="/trace-hero.jpg"
                aria-hidden="true"
                className="h-full w-full object-cover object-center"
              >
                <source src="/hero.mp4" type="video/mp4" />
              </video>
            )}
            {/* Subtle multi-layer cinematic overlay so text is 100% readable while the photo remains vibrant */}
            <div className="absolute inset-0 bg-slate-950/45" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-slate-950/60" />
          </div>

          <div /> {/* Top spacer for vertical balance */}

          {/* Hero Content */}
          <div className="relative z-10 mx-auto w-full max-w-4xl text-center">
            <div className="flex flex-col items-center">
              {/* Main Heading */}
              <h1 className="text-5xl font-extrabold tracking-tight drop-shadow-md sm:text-6xl lg:text-7xl">
                <span className="text-white drop-shadow">TRACE </span>
                <span className="bg-gradient-to-r from-accent-400 via-pink-400 to-primary-300 bg-clip-text text-transparent">Angel X</span>
              </h1>

              {/* Sub-heading */}
              <p className="mt-4 text-2xl font-bold text-white drop-shadow sm:text-3xl lg:text-4xl">
                Where Investment Meets Innovation
              </p>

              {/* Description */}
              <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-100 drop-shadow sm:text-lg">
                Connecting investment-ready startups with Angels, industry expertise and growth opportunities.
              </p>

              {/* CTA Buttons */}
              <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                {paths.map(({ id, to, action }) => (
                  <Link key={id} to={to} className={`${signupLink} shadow-lg shadow-primary-950/40`}>
                    {action} <ArrowRight className="size-4.5" />
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Scroll indicator pointing to About section */}
          <div className="relative z-10 flex justify-center pb-2 pt-6">
            <a
              href="#about"
              className="group flex flex-col items-center gap-1 text-xs font-medium text-slate-200 transition-colors hover:text-white"
            >
              <span>Explore Angel X</span>
              <ChevronDown className="size-4 animate-bounce text-slate-200 group-hover:text-white" />
            </a>
          </div>
        </section>

        {/* Content sections below Hero */}
        <div className="bg-white">

      {/* About */}
      <section id="about" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <SectionHeading title="About Angel X">
          TRACE Sri Lanka connects technology startups with experienced angel investors. Each year,
          founders work with experts to refine their pitches, review their finances and prepare for private investor meetings.
        </SectionHeading>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Building2,
                label: "Curated Startups",
                text: "Thoroughly evaluated for market viability, business model strength, and scalable growth before cohort entry.",
              },
              {
                icon: Award,
                label: "Vetted Angels",
                text: "A trusted network of verified Angels, syndicates, and institutional venture partners.",
              },
              {
                icon: LineChart,
                label: "Structured Readiness",
                text: "Hands-on pitch coaching, financial model auditing, and Angel-readiness masterclasses by industry leaders.",
              },
              {
                icon: Rocket,
                label: "Annual Cohorts & Scale",
                text: "Recurring cohort programs running 2026, 2027 and beyond, with continuous post-deal tracking and scaling support.",
              },
            ].map((item) => (
              <Card key={item.label} className="p-6 text-center">
                <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-primary-50 text-primary-700">
                  <item.icon className="size-6"/>
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{item.label}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.text}</p>
              </Card>
            ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-20 border-y border-primary-200/70 bg-primary-100/70 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading title="How It Works">
            Follow four steps from your first application to meeting founders and investors through TRACE.
          </SectionHeading>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (<div key={step.title} className="relative">
                <Card className="h-full p-6 text-center">
                  <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary-800 text-white">
                    <step.icon className="size-6"/>
                  </div>
                  <p className="mt-4 text-sm font-semibold text-primary-700">Step {i + 1}</p>
                  <h3 className="mt-1 text-lg font-bold text-slate-900">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.text}</p>
                </Card>
              </div>))}
          </div>
        </div>
      </section>

      {/* Startup and investor paths */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <SectionHeading title="Two Paths, One Vision">
          Choose your path to raise funding for your startup or invest in Sri Lankan founders.
        </SectionHeading>
        <div className="grid gap-8 md:grid-cols-2">
          {paths.map((path) => (
            <Card key={path.id} id={path.id} className="flex scroll-mt-24 flex-col overflow-hidden rounded-2xl">
              <img
                src={path.image}
                alt={path.alt}
                loading="lazy"
                decoding="async"
                className="aspect-[16/9] w-full object-cover brightness-125"
              />
              <div className="flex flex-1 flex-col p-6 sm:p-8">
                <h3 className="text-2xl font-bold tracking-tight text-slate-900">{path.title}</h3>
                <ul className="mt-4 flex-1 space-y-3 text-slate-600">
                  {path.benefits.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary-600"/>
                      {benefit}
                    </li>
                  ))}
                </ul>
                <Link to={path.to} className={`${signupLink} mt-7`}>
                  {path.action} <ArrowRight className="size-4.5" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Events preview */}
      <section id="events" className="scroll-mt-20 border-y border-primary-200/70 bg-primary-100/70 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading title="TRACE Angel X Events">
            Explore upcoming and past pitch sessions, founder-investor roundtables and cohort events.
          </SectionHeading>

          <div>
            {events === null && <PageLoader />}
            {events && events.length === 0 && (
              <EmptyState icon={<CalendarDays className="size-6"/>} title="No events listed yet" description="TRACE Angel X events will be listed here as they are scheduled."/>
            )}
            {events && events.length > 0 && (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((event, index) => (
                  <Link
                    key={event._id}
                    to={`/events/${event._id}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-primary-400 hover:shadow-xl cursor-pointer"
                  >
                    {/* Event Photo with Floating Badges */}
                    <div className="relative h-48 w-full overflow-hidden bg-slate-100 sm:h-52">
                      <PublicEventPhotos event={event} previewIndex={index} />
                      <div className="absolute inset-x-3 top-3 flex flex-wrap items-start justify-between gap-2 text-xs font-semibold text-white">
                        <span className="rounded-full bg-slate-950/85 px-2.5 py-1">
                          {event.event_type && event.event_type !== "OTHER" ? event.event_type.replace(/_/g, " ") : "TRACE Angel X"}
                        </span>
                        <span className="rounded-full bg-primary-700 px-2.5 py-1">
                          {event.status || "EVENT"}
                        </span>
                      </div>
                      {event.event_date && (
                        <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-bold text-slate-900 shadow-sm">
                          <CalendarDays className="size-3.5 text-primary-600" />
                          <span>{formatDate(event.event_date, "d MMMM yyyy")}</span>
                        </div>
                      )}
                    </div>

                    {/* Event Content */}
                    <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                      <div>
                        <h3 className="text-lg font-bold tracking-tight text-slate-900 transition-colors group-hover:text-primary-700">
                          {event.event_name}
                        </h3>
                        {event.description && (
                          <p className="mt-2 text-sm leading-relaxed text-slate-600 line-clamp-3">
                            {event.description}
                          </p>
                        )}
                        {event.agenda?.length > 0 && (
                          <div className="mt-4 rounded-lg bg-primary-50/70 p-3">
                            <p className="text-xs font-bold uppercase tracking-wide text-primary-800">Program</p>
                            <ul className="mt-2 space-y-1.5">
                              {event.agenda.slice(0, 3).map((item, index) => (
                                <li key={`${event._id}-agenda-${index}`} className="flex gap-2 text-xs leading-relaxed text-slate-700">
                                  {item.time && <span className="shrink-0 font-semibold text-primary-700">{item.time}</span>}
                                  <span>{item.title}</span>
                                </li>
                              ))}
                            </ul>
                            {event.agenda.length > 3 && (
                              <p className="mt-2 text-xs font-medium text-primary-700">
                                +{event.agenda.length - 3} more program items
                              </p>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-3.5 text-sm">
                        {event.venue ? (
                          <p className="flex min-w-0 items-center gap-1.5 font-medium text-slate-600">
                            <MapPin className="size-4 shrink-0 text-primary-600" />
                            <span className="max-w-[180px] truncate">{event.venue}</span>
                          </p>
                        ) : <div />}

                        <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary-700 transition-transform group-hover:translate-x-1">
                          View Details <ArrowRight className="size-3.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="relative flex flex-col items-center gap-4 overflow-hidden rounded-2xl border border-primary-800 bg-gradient-to-br from-primary-700 via-primary-800 to-primary-900 p-10 text-center text-white shadow-lg sm:p-14">
          <div className="pointer-events-none absolute -right-20 -top-20 size-56 rounded-full bg-white/15 blur-3xl"/>
          <div className="pointer-events-none absolute -bottom-20 -left-20 size-56 rounded-full bg-primary-400/20 blur-3xl"/>
          <h2 className="relative text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">Ready to be part of Angel X?</h2>
          <p className="relative max-w-xl text-base text-primary-100 sm:text-lg">
            Whether you're building the next great startup or looking for your next investment, TRACE Angel X is
            where it starts.
          </p>
          <div className="relative mt-4 flex flex-wrap justify-center gap-3.5">
            {paths.map(({ id, to, action }, index) => (
              <Link
                key={id}
                to={to}
                className={
                  index === 0
                    ? "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-base font-semibold text-primary-900 shadow-sm transition-colors hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                    : "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-base font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                }
              >
                {action}
              </Link>
            ))}
          </div>
        </div>
      </section>
      </div>
    </div>);
};
