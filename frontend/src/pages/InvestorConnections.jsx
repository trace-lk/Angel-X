import { Link } from "react-router-dom";
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Handshake,
  Layers,
  MessageSquare,
  Rocket,
  Send,
} from "lucide-react";
import { useFetch } from "@/hooks/useFetch";
import { StatusBadge } from "@/components/Badge";
import { EmptyState } from "@/components/EmptyState";
import { PageLoader } from "@/components/Spinner";
import { formatDate } from "@/lib/format";
import { getMyConnections } from "@/api/connections";
import { useAuthStore } from "@/store/authStore";

const StatTile = ({ icon: Icon, label, value }) => (
  <div className="relative flex items-center gap-4 overflow-hidden rounded-2xl border border-primary-100/90 bg-white px-5 py-5 shadow-xs transition hover:border-primary-200 hover:shadow-sm">
    <span className="relative z-10 grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-50 text-primary-700 ring-1 ring-primary-100">
      <Icon className="size-5" />
    </span>
    <div className="relative z-10 min-w-0">
      <p className="text-xs font-medium text-slate-600 sm:text-sm">{label}</p>
      <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-primary-800 sm:text-3xl">
        {value}
      </p>
    </div>
    <svg
      aria-hidden="true"
      viewBox="0 0 180 72"
      preserveAspectRatio="none"
      className="pointer-events-none absolute bottom-0 right-0 h-16 w-40 text-primary-100/70"
    >
      <path
        fill="currentColor"
        d="M0,72 C45,62 95,28 140,22 C160,19 172,21 180,24 L180,72 Z"
      />
    </svg>
  </div>
);

export const InvestorConnections = () => {
  const userId = useAuthStore((s) => s.user?.id);
  const { data, loading, error } = useFetch(getMyConnections);
  if (loading) return <PageLoader />;
  if (error) return <p role="alert" className="rounded-xl bg-danger-50 p-4 text-sm text-danger-700">{error}</p>;

  const connections = data.data;
  const pending = connections.filter((c) =>
    ["PENDING", "UNDER_REVIEW", "STARTUP_CONSENT_PENDING"].includes(c.status)
  );
  const accepted = connections.filter((c) => c.status === "ACCEPTED");

  return (
    <div className="relative space-y-6 pb-8">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="border-l-4 border-primary-600 pl-4">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            Connection Requests
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Follow your introduction requests through TRACE.
          </p>
        </div>

        <Link
          to="/investor/startups"
          className="inline-flex items-center gap-2 rounded-full bg-primary-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-800"
        >
          <Rocket className="size-4" />
          <span>Browse Startups</span>
          <ChevronRight className="size-4" />
        </Link>
      </div>

      {/* Stat Tiles */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile icon={Send} label="Total Requests" value={connections.length} />
        <StatTile icon={Clock} label="Awaiting Review or Consent" value={pending.length} />
        <StatTile icon={CheckCircle2} label="Accepted" value={accepted.length} />
      </div>

      {/* Styled Table Card */}
      {connections.length === 0 ? (
        <EmptyState
          icon={<Handshake className="size-6" />}
          title="No connection requests yet"
          description="Open a startup in the network to request an introduction through TRACE."
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-primary-100/90 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead>
                <tr className="bg-primary-800 text-xs font-semibold tracking-wide text-white sm:text-sm">
                  <th className="px-5 py-3.5">
                    <span className="inline-flex items-center gap-2">
                      <Send className="size-3.5 text-primary-200" />
                      Direction
                    </span>
                  </th>
                  <th className="px-5 py-3.5">
                    <span className="inline-flex items-center gap-2">
                      <Building2 className="size-3.5 text-primary-200" />
                      With
                    </span>
                  </th>
                  <th className="px-5 py-3.5">
                    <span className="inline-flex items-center gap-2">
                      <MessageSquare className="size-3.5 text-primary-200" />
                      Reason
                    </span>
                  </th>
                  <th className="px-5 py-3.5">
                    <span className="inline-flex items-center gap-2">
                      <CalendarDays className="size-3.5 text-primary-200" />
                      Date
                    </span>
                  </th>
                  <th className="px-5 py-3.5">
                    <span className="inline-flex items-center gap-2">
                      <Layers className="size-3.5 text-primary-200" />
                      Status
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {connections.map((c) => {
                  const isRequester = c.requester?._id === userId;
                  const other = isRequester ? c.target : c.requester;
                  const cohortTarget = isRequester ? c.cohort_application : null;
                  return (
                    <tr
                      key={c._id}
                      className="transition-colors hover:bg-primary-50/40"
                    >
                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700 ring-1 ring-primary-100">
                          <Send className="size-3" />
                          {isRequester ? "Sent" : "Received"}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {cohortTarget ? (
                          <div>
                            <p className="font-semibold text-slate-900">
                              {cohortTarget.business_name}
                            </p>
                            <p className="text-xs text-slate-500">
                              (Angel X Cohort {cohortTarget.cohort_year})
                            </p>
                          </div>
                        ) : (
                          <p className="font-medium text-slate-900">
                            {other?.email || "TRACE startup"}
                          </p>
                        )}
                      </td>
                      <td className="max-w-[260px] truncate px-5 py-4 text-slate-700">
                        {c.reason}
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="size-3.5 text-primary-600" />
                          {formatDate(c.createdAt)}
                        </span>
                      </td>
                      <td className="px-5 py-4 whitespace-nowrap">
                        <StatusBadge status={c.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
