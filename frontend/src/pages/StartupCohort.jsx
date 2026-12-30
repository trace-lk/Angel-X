import { ArrowRight, CalendarRange, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { StatusBadge } from "@/components/Badge";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { useFetch } from "@/hooks/useFetch";
import { formatDate } from "@/lib/format";
import { getMyCohortById, getMyCohorts } from "@/api/cohorts";
import { ApplicantGrid } from "./StartupApplicantDirectory";
import { StartupDirectory } from "./StartupDirectory";
import { StartupEvaluationStatus } from "./StartupEvaluationStatus";

const loadCohort = async () => {
  const { data } = await getMyCohorts();
  if (!data.length) return null;
  return (await getMyCohortById(data[0]._id)).data;
};

export const StartupCohort = () => {
  const { data: cohort, loading, error } = useFetch(loadCohort);
  return <div className="space-y-6 pb-8">
    <section className="relative overflow-hidden rounded-[1.75rem] border border-primary-800 bg-gradient-to-br from-primary-700 via-primary-800 to-primary-900 p-5 text-white shadow-lg sm:p-8">
      <div aria-hidden="true" className="absolute -right-12 -top-20 size-72 rounded-full bg-white/10 blur-3xl" />
      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="border-l-4 border-primary-300 pl-4">
            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">Angel X Cohort</h1>
            <p className="mt-1 text-sm text-primary-100">Your programme, application review, and cohort details in one place.</p>
          </div>
          <Link to="/startup/investments#introductions" className="inline-flex items-center gap-2 rounded-full border border-primary-200 bg-gradient-to-br from-primary-50 via-primary-100 to-primary-200 px-5 py-2.5 text-sm font-semibold text-primary-900 shadow-sm transition hover:from-white hover:to-primary-100">
            <span>Explore Angel introductions</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>

        <div className="mt-6 grid items-start gap-5 border-t border-white/20 pt-5 lg:grid-cols-2">
          <section id="evaluation" tabIndex={-1} className="scroll-mt-24">
            <StartupEvaluationStatus className="rounded-2xl border-primary-200 bg-primary-50 text-slate-950 shadow-xs" headerClassName="border-primary-200/80 bg-primary-100/80" />
          </section>

            <Card className="overflow-hidden rounded-2xl border-primary-200 bg-primary-50 text-slate-950 shadow-xs">
              <CardHeader
                className="relative overflow-hidden border-primary-200/80 bg-primary-100/80"
                title={<span className="relative z-10 flex items-center gap-3 text-lg font-extrabold text-primary-950"><span className="grid size-10 place-items-center rounded-2xl bg-white text-primary-700 ring-1 ring-primary-200"><Users className="size-5" /></span>Your cohort</span>}
                subtitle={loading ? "Loading cohort details…" : cohort?.cohort_name || "Cohort assignment"}
                action={cohort?.status && <StatusBadge status={cohort.status} />}
              />
              <CardBody className="space-y-4">
                {error ? <p role="alert" className="text-sm text-danger-600">{error}</p> : cohort ? <>
                  {cohort.description && <p className="text-sm leading-relaxed text-slate-600">{cohort.description}</p>}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="relative flex items-center gap-3.5 overflow-hidden rounded-2xl border border-primary-100/90 bg-white p-4 shadow-xs transition hover:border-primary-200 hover:shadow-sm">
                      <span className="relative z-10 grid size-11 shrink-0 place-items-center rounded-2xl bg-primary-50 text-primary-700 ring-1 ring-primary-100">
                        <CalendarRange className="size-5" />
                      </span>
                      <div className="relative z-10 min-w-0">
                        <p className="text-xs font-medium text-slate-600">Programme dates</p>
                        <p className="mt-0.5 text-sm font-extrabold tracking-tight text-primary-800">{formatDate(cohort.start_date)} – {formatDate(cohort.end_date)}</p>
                      </div>
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 180 72"
                        preserveAspectRatio="none"
                        className="pointer-events-none absolute bottom-0 right-0 h-14 w-32 text-primary-100/70"
                      >
                        <path
                          fill="currentColor"
                          d="M0,72 C45,62 95,28 140,22 C160,19 172,21 180,24 L180,72 Z"
                        />
                      </svg>
                    </div>
                    <div className="relative flex items-center gap-3.5 overflow-hidden rounded-2xl border border-primary-100/90 bg-white p-4 shadow-xs transition hover:border-primary-200 hover:shadow-sm">
                      <span className="relative z-10 grid size-11 shrink-0 place-items-center rounded-2xl bg-primary-50 text-primary-700 ring-1 ring-primary-100">
                        <Users className="size-5" />
                      </span>
                      <div className="relative z-10 min-w-0">
                        <p className="text-xs font-medium text-slate-600">Angel network</p>
                        <p className="mt-0.5 text-sm font-extrabold tracking-tight text-primary-800">{cohort.investor_count ?? cohort.investors?.length ?? 0} participating Angels</p>
                      </div>
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 180 72"
                        preserveAspectRatio="none"
                        className="pointer-events-none absolute bottom-0 right-0 h-14 w-32 text-primary-100/70"
                      >
                        <path
                          fill="currentColor"
                          d="M0,72 C45,62 95,28 140,22 C160,19 172,21 180,24 L180,72 Z"
                        />
                      </svg>
                    </div>
                  </div>
                </> : !loading && <p className="text-sm text-slate-600">TRACE has not assigned a cohort yet. Your evaluation and startup directory are still available.</p>}
              </CardBody>
            </Card>
        </div>
      </div>
    </section>

    {!!cohort?.startups?.length && <section><h2 className="mb-1 text-xl font-bold tracking-tight">Founder community</h2><p className="mb-4 text-sm text-slate-500">Meet the other startups in your cohort ({cohort.startups.length}).</p><ApplicantGrid startups={cohort.startups} /></section>}
    <section className="mt-8 rounded-2xl border border-primary-100/90 bg-white p-5 shadow-xs sm:p-7"><StartupDirectory basePath="/startup" /></section>
  </div>;
};
