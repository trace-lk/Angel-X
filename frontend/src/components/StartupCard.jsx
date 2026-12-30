import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Building2, MapPin } from "lucide-react";
import { Card } from "@/components/Card";
import { StageBadge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { ProtectedImage } from "@/components/ProtectedImage";
import { getCuratedStartupLogo } from "@/data/curatedStartupLogos";

const CuratedLogo = ({ src, alt, className }) => {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;
  return <img src={src} alt={alt} className={className} onError={() => setFailed(true)}/>;
};

export const StartupCard = ({ startup, viewPath }) => {
  const curatedLogo = getCuratedStartupLogo(startup.startup_name);
  const logoUrl = startup.logo_url || curatedLogo;
  const isStaticLogo = startup.logo_url?.startsWith("/startup-logos/") || (!startup.logo_url && Boolean(curatedLogo));
  const industryLabel = startup.industry === "Other" && startup.industry_other
    ? `Other: ${startup.industry_other}`
    : startup.industry;
  const selectionStages = startup.selection_stages || [];
  const selectionStageLabel = selectionStages.includes("ANGEL_X_FINALIST")
    ? "Final Angel Pitch"
    : selectionStages.includes("MINI_PITCH")
      ? "Third Round · Mini Pitch"
      : selectionStages.includes("ROUND_2")
        ? "Second Round Selection"
        : selectionStages.includes("ROUND_1")
          ? "First Round Selection"
          : startup.evaluation_status === "PITCHING_SELECTED" ? "Final Angel Pitch" : "Angel X Application";
  const isFinalist = selectionStages.includes("ANGEL_X_FINALIST") || startup.evaluation_status === "PITCHING_SELECTED";

  if (startup.directory_category === "ANGEL_X_CURATED") {
    return (<Link
    to={viewPath}
    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:border-primary-400 hover:shadow-xl"
  >
    <div className="relative h-48 w-full overflow-hidden bg-gradient-to-br from-primary-50 via-primary-100 to-primary-200 sm:h-52">
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="absolute -left-12 -top-20 size-56 rounded-full bg-primary-500/10 blur-3xl"/>
        <div className="absolute -bottom-24 -right-10 size-56 rounded-full bg-accent-500/10 blur-3xl"/>
        <Building2 className="size-16 text-primary-700/25"/>
      </div>
      {isStaticLogo ? (
        <CuratedLogo
          src={logoUrl}
          alt={`${startup.startup_name} logo`}
          className="absolute inset-0 h-full w-full bg-white/90 object-contain p-8"
        />
      ) : startup.logo_url ? (
        <ProtectedImage
          src={startup.logo_url}
          alt={`${startup.startup_name} logo`}
          className="absolute inset-0 h-full w-full bg-white/90 object-contain p-8"
        />
      ) : null}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/15 via-transparent to-transparent"/>
      <span className="absolute left-3 top-3 rounded-full border border-primary-200 bg-white/95 px-2.5 py-1 text-xs font-semibold text-primary-900 shadow-sm">
        {isFinalist ? "Angel X Curated" : "Angel X Application"}
      </span>
      {startup.cohort_year && (
        <span className="absolute right-3 top-3 rounded-full bg-primary-700 px-2.5 py-1 text-xs font-semibold text-white shadow-sm">
          Cohort {startup.cohort_year}
        </span>
      )}
      <span className="absolute bottom-3 left-3 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-bold text-slate-900 shadow-sm">
        {selectionStageLabel}
      </span>
    </div>

    <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-primary-700">
          {industryLabel || "Industry not specified"}
        </p>
        <div className="mt-1 flex items-start justify-between gap-3">
          <h3 className="text-lg font-bold tracking-tight text-slate-900 transition-colors group-hover:text-primary-700">
            {startup.startup_name}
          </h3>
          {startup.startup_stage && <StageBadge stage={startup.startup_stage}/>}
        </div>

        {(startup.product_service_name || startup.product_service) && (
          <p className="mt-2 text-sm font-medium text-slate-600">{startup.product_service_name || startup.product_service}</p>
        )}
        {startup.location && (
          <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <MapPin className="size-4 shrink-0 text-primary-600"/> {startup.location}
          </p>
        )}
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600">
          {startup.description || "No description provided yet."}
        </p>
        {startup.investment_seeking && (
          <p className="mt-3 text-xs font-medium text-primary-700">
            Seeking investment{startup.funding_stage ? ` · ${startup.funding_stage}` : ""}
          </p>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs">
        {startup.startup_stage ? (
          <p className="font-medium text-slate-500">{startup.startup_stage.replace(/_/g, " ")}</p>
        ) : <span/>}
        <span className="inline-flex items-center gap-1 font-semibold text-primary-700 transition-transform group-hover:translate-x-1">
          View Details <ArrowRight className="size-3.5"/>
        </span>
      </div>
    </div>
  </Link>);
  }
  return (<Card hoverable className="flex flex-col p-5">
    <div className="flex items-start justify-between gap-3">
      <div>
        <h3 className="text-base font-semibold text-slate-900">{startup.startup_name}</h3>
        <p className="mt-0.5 text-sm text-slate-500">{industryLabel || "Industry not specified"}</p>
      </div>
      <StageBadge stage={startup.startup_stage}/>
    </div>

    {startup.directory_category && (
      <span className="mt-3 inline-flex w-fit rounded-full bg-primary-50 px-2.5 py-1 text-[11px] font-semibold text-primary-800">
        {startup.directory_category === "ANGEL_X_CURATED"
          ? `Angel X Curated${startup.cohort_year ? ` · Cohort ${startup.cohort_year}` : ""}`
          : "TRACE Network Startup — Not Angel X Curated"}
      </span>
    )}

    {(startup.product_service_name || startup.product_service) && (
      <p className="mt-3 text-xs font-medium text-slate-600">{startup.product_service_name || startup.product_service}</p>
    )}

    {startup.location && (<p className="mt-3 flex items-center gap-1.5 text-xs text-slate-400">
        <MapPin className="size-3.5"/> {startup.location}
      </p>)}

    <p className="mt-3 line-clamp-3 text-sm text-slate-600">
      {startup.description || "No description provided yet."}
    </p>

    {startup.investment_seeking && (<p className="mt-3 text-xs font-medium text-primary-700">
        Seeking investment{startup.funding_stage ? ` · ${startup.funding_stage}` : ""}
      </p>)}

    <div className="mt-4 border-t border-slate-100 pt-4">
      <Link to={viewPath}>
        <Button variant="secondary" size="sm" fullWidth>
          View Details
        </Button>
      </Link>
    </div>
  </Card>);
};
