import { useEffect, useState } from "react";
import {
    Building2,
    ChevronLeft,
    ChevronRight,
    Layers,
    Search,
    SlidersHorizontal,
    Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { SearchInput } from "@/components/SearchInput";
import { EmptyState } from "@/components/EmptyState";
import { PageLoader } from "@/components/Spinner";
import { StartupCard } from "@/components/StartupCard";
import { getStartupDirectory } from "@/api/startups";
import { Select } from "@/components/Select";
import { industryDomains } from "@/data/registrationOptions";
import { getCuratedStartupLogo } from "@/data/curatedStartupLogos";
import { ProtectedImage } from "@/components/ProtectedImage";

const investmentRanges = [
    { label: "Under LKR 3 million", value: "UNDER_3M" },
    { label: "LKR 3–5 million", value: "3_5M" },
    { label: "LKR 5–10 million", value: "5_10M" },
    { label: "LKR 10–30 million", value: "10_30M" },
    { label: "Above LKR 30 million", value: "ABOVE_30M" },
];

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

const DirectoryPagination = ({ pagination, setPagination }) => (
    <div className="flex flex-col gap-4 rounded-2xl border border-primary-100/90 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
      <span className="inline-flex items-center gap-2 text-base font-semibold text-primary-800">
        <Building2 className="size-4 text-primary-600" />
        {pagination.total || 0} {pagination.total === 1 ? "startup" : "startups"}
      </span>
      <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end sm:gap-3">
        <button
          type="button"
          disabled={pagination.page <= 1}
          onClick={() => setPagination((current) => ({ ...current, page: current.page - 1 }))}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-primary-200 bg-white px-4 py-2 text-sm font-semibold text-primary-800 transition hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="size-4"/> Previous
        </button>
        <span className="px-1 text-sm font-semibold text-slate-600 sm:px-2">
          Page {pagination.page} of {pagination.pages || 1}
        </span>
        <button
          type="button"
          disabled={pagination.page >= (pagination.pages || 1)}
          onClick={() => setPagination((current) => ({ ...current, page: current.page + 1 }))}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary-700 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next <ChevronRight className="size-4"/>
        </button>
      </div>
    </div>
);

const StartupPeerCard = ({ startup, viewPath }) => {
    const logo = startup.logo_url || getCuratedStartupLogo(startup.startup_name);
    const isStaticLogo = Boolean(logo) && (startup.logo_url?.startsWith("/startup-logos/") || !startup.logo_url);
    return (
      <article className="flex h-full flex-col rounded-2xl border border-primary-100/90 bg-white p-5 shadow-xs transition hover:border-primary-300 hover:shadow-md">
        <div className="flex items-center gap-4">
          <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-primary-100 bg-primary-50/40">
            {logo ? (isStaticLogo
              ? <img src={logo} alt={`${startup.startup_name} logo`} className="h-full w-full object-contain p-2"/>
              : <ProtectedImage src={logo} alt={`${startup.startup_name} logo`} className="h-full w-full object-contain p-2"/>)
              : <Building2 className="size-9 text-primary-300"/>}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="break-words text-base font-bold leading-tight text-slate-950 sm:text-lg">{startup.startup_name}</h3>
            <p className="mt-1.5 text-sm text-slate-500">{startup.industry || "Domain not specified"}</p>
            <p className="mt-1 text-sm text-slate-500">Cohort {startup.cohort_year || "—"}</p>
          </div>
        </div>
        <div className="mt-4 flex-1 border-t border-slate-100 pt-4">
          <p className="line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{startup.about_product || "Product description not provided."}</p>
        </div>
        <Link to={viewPath} className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-primary-50 px-4 py-2 text-xs font-semibold text-primary-800 ring-1 ring-primary-100 transition hover:bg-primary-100">
          View details <ChevronRight className="size-3.5" />
        </Link>
      </article>
    );
};

export const StartupDirectory = ({ basePath = "/investor" }) => {
    const isStartupViewer = basePath === "/startup";
    const [startups, setStartups] = useState([]);
    const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
    const [loadedQuery, setLoadedQuery] = useState("");
    const [search, setSearch] = useState("");
    const [industry, setIndustry] = useState("");
    const [cohortYear, setCohortYear] = useState("");
    const [cohortYears, setCohortYears] = useState([]);
    const [investmentRange, setInvestmentRange] = useState("");
    const [selectionStage, setSelectionStage] = useState("ALL_APPLICATIONS");

    const queryKey = JSON.stringify([search, industry, cohortYear, investmentRange, selectionStage, pagination.page]);
    const loading = loadedQuery !== queryKey;
    const activeFilters = [search, industry, isStartupViewer ? "" : cohortYear, isStartupViewer || selectionStage === "ALL_APPLICATIONS" ? "" : selectionStage, isStartupViewer ? "" : investmentRange].filter(Boolean).length;

    useEffect(() => {
        let cancelled = false;
        getStartupDirectory({
            category: "ANGEL_X_CURATED",
            selection_stage: isStartupViewer ? undefined : selectionStage,
            search: search || undefined,
            industry: industry || undefined,
            cohort_year: !isStartupViewer && cohortYear ? cohortYear : undefined,
            investment_range: isStartupViewer ? undefined : investmentRange || undefined,
            page: pagination.page,
            limit: 12,
        })
            .then((res) => {
                if (cancelled) return;
                setStartups(res.data || []);
                setCohortYears(res.cohort_years || []);
                setPagination((current) => ({ ...current, ...(res.pagination || {}) }));
            })
            .catch((error) => {
                if (!cancelled) toast.error(error.response?.data?.message || "Unable to load the startup directory");
            })
            .finally(() => {
                if (!cancelled) setLoadedQuery(queryKey);
            });
        return () => { cancelled = true; };
    }, [search, industry, cohortYear, investmentRange, selectionStage, pagination.page, queryKey, isStartupViewer]);

    return (
      <div className="pb-8">
        <section className="space-y-5 rounded-3xl border border-primary-100/90 bg-white p-4 shadow-sm sm:p-6">
        {/* Directory navigation and filters share one panel. */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="border-l-4 border-primary-600 pl-4">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              {isStartupViewer ? "Explore Angel X Startups" : "Angel X Cohort"}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {isStartupViewer
                ? "View other startups by cohort year, domain and product description."
                : "Explore Angel X finalists. Selection for the Angel pitch does not guarantee funding."}
            </p>
          </div>

          {!isStartupViewer && <a href="https://www.tracesrilanka.lk/community/startups" className="inline-flex items-center gap-2 rounded-xl bg-primary-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-800"><span>TRACE Startup Directory</span><ChevronRight className="size-4" /></a>}
        </div>

        {!isStartupViewer && (
          <div className="grid gap-3 sm:grid-cols-3">
            <StatTile icon={Building2} label="Curated Startups" value={pagination.total || 0} />
            <StatTile icon={Layers} label="Showing This Page" value={startups.length} />
            <StatTile icon={SlidersHorizontal} label="Active Filters" value={activeFilters} />
          </div>
        )}

        {/* Filter Bar */}
        <div className="rounded-2xl border border-primary-200 bg-primary-50 p-4 sm:p-5">
          <div className={`grid items-end gap-4 sm:grid-cols-2 ${isStartupViewer ? "xl:grid-cols-2" : "xl:grid-cols-[minmax(190px,1.2fr)_minmax(145px,.8fr)_minmax(205px,1.2fr)_minmax(170px,.9fr)_minmax(150px,.8fr)]"}`}>
            <div className="w-full">
              <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
                <Search className="size-3.5 text-primary-600" />
                Search
              </label>
              <SearchInput
                value={search}
                onChange={(value) => { setSearch(value); setPagination((current) => ({ ...current, page: 1 })); }}
                placeholder="Search name or product"
                className="w-full max-w-none"
              />
            </div>
            <Select
              label="Domain"
              value={industry}
              onChange={(event) => {
                setIndustry(event.target.value);
                setPagination((current) => ({ ...current, page: 1 }));
              }}
              options={[
                { label: "All domains", value: "" },
                ...industryDomains.map((domain) => ({ label: domain, value: domain })),
              ]}
            />
            {!isStartupViewer && <Select
              label="Angel X application stage"
              value={selectionStage}
              onChange={(event) => {
                setSelectionStage(event.target.value);
                setPagination((current) => ({ ...current, page: 1 }));
              }}
              options={[
                { label: "Angel X Applications", value: "ALL_APPLICATIONS" },
                { label: "First Round Selection", value: "ROUND_1" },
                { label: "Second Round Selection", value: "ROUND_2" },
                { label: "Third Round Selection (Mini Pitch)", value: "MINI_PITCH" },
                { label: "Curated Startups (Final List)", value: "ANGEL_X_FINALIST" },
              ]}
            />}
            {!isStartupViewer && (
              <div className="w-full">
                <label className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
                  <Wallet className="size-3.5 text-primary-600" />
                  Investment sought (LKR)
                </label>
                <Select
                  value={investmentRange}
                  onChange={(event) => {
                    setInvestmentRange(event.target.value);
                    setPagination((current) => ({ ...current, page: 1 }));
                  }}
                  options={[
                    { label: "Any amount", value: "" },
                    ...investmentRanges,
                  ]}
                />
              </div>
            )}
            {!isStartupViewer && <Select
              label="Cohort year"
              value={cohortYear}
              onChange={(event) => {
                setCohortYear(event.target.value);
                setPagination((current) => ({ ...current, page: 1 }));
              }}
              options={[
                { label: "All cohort years", value: "" },
                ...cohortYears.map((year) => ({ label: `Cohort ${year}`, value: String(year) })),
              ]}
            />}
            {!isStartupViewer && investmentRange && (
              <p className="col-span-full text-xs text-slate-500">
                Only startups that disclosed an investment amount are included.
              </p>
            )}
            {activeFilters > 0 && (
              <div className="col-span-full flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setIndustry("");
                    setCohortYear("");
                    setInvestmentRange("");
                    if (!isStartupViewer) setSelectionStage("ALL_APPLICATIONS");
                    setPagination((current) => ({ ...current, page: 1 }));
                  }}
                  className="text-xs font-semibold text-primary-700 hover:underline"
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>
        </div>

        {!loading && <DirectoryPagination pagination={pagination} setPagination={setPagination}/>}
        </section>

        {/* Startup Cards Grid */}
        {loading ? <PageLoader/> : startups.length === 0 ? (
          <EmptyState icon={<Building2 className="size-6"/>} title="No authorised startups found" description="Try another search or filter, or check back as TRACE authorises more profiles."/>
        ) : (
          <>
            <div id="directory-results" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {startups.map((startup) => (
                isStartupViewer
                  ? <StartupPeerCard key={startup._id} startup={startup} viewPath={`${basePath}/curated-startups/${startup._id}?category=ANGEL_X_CURATED`}/>
                  : <StartupCard key={startup._id} startup={startup} viewPath={`${basePath}/startups/${startup._id}?category=ANGEL_X_CURATED`}/>
              ))}
            </div>
          </>
        )}
      </div>
    );
};
