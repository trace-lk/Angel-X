import { Link } from "react-router-dom";
import { ArrowRight, Building2 } from "lucide-react";
import { MemberHome } from "@/components/MemberHome";
import { EmptyState } from "@/components/EmptyState";
import { Spinner } from "@/components/Spinner";
import { StartupCard } from "@/components/StartupCard";
import { getStartupDirectory } from "@/api/startups";
import { useFetch } from "@/hooks/useFetch";

export const InvestorDashboard = () => {
  const directory = useFetch(() => getStartupDirectory({ category: "ANGEL_X_CURATED", limit: 6 }));
  const startups = directory.data?.data || [];
  const total = directory.data?.pagination?.total ?? startups.length;
  return <MemberHome>
    <section id="startups" tabIndex={-1} className="w-full border-b border-slate-200/70 bg-gradient-to-b from-slate-100 to-white py-12 sm:py-16 lg:flex lg:min-h-[calc(100svh-4.5rem)] lg:flex-col lg:justify-center">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">Meet the startups shaping what’s next</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">Explore selected founders from Angel X cohorts, learn what they’re building, and find teams that match your investment interests.</p>
          </div>
          <Link to="/investor/startups" className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl bg-primary-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-primary-800">
            Explore more startups <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-slate-600"><Building2 className="size-4 text-primary-600" />{total} Angel X curated startups</div>
        {directory.loading ? <Spinner /> : directory.error ? <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">{directory.error}</p> : startups.length === 0 ? <EmptyState icon={<Building2 className="size-6" />} title="No startups available yet" description="Curated Angel X startup profiles will appear here." /> : <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {startups.slice(0, 3).map((startup) => <StartupCard key={startup._id} startup={startup} viewPath={`/investor/startups/${startup._id}?category=ANGEL_X_CURATED`} />)}
          </div>
        </>}
      </div>
    </section>
  </MemberHome>;
};
