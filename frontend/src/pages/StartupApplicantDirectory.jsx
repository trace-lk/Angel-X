import { useEffect, useState } from "react";
import { Building2, Users } from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardBody } from "@/components/Card";
import { EmptyState } from "@/components/EmptyState";
import { PageLoader } from "@/components/Spinner";
import { ProtectedImage } from "@/components/ProtectedImage";
import { Select } from "@/components/Select";
import { getStartupApplicantDirectory } from "@/api/startups";
import { getErrorMessage } from "@/lib/api";
import { getCuratedStartupLogo } from "@/data/curatedStartupLogos";
import { industryDomains } from "@/data/registrationOptions";

const ApplicantLogo = ({ startup }) => {
    const [failed, setFailed] = useState(false);
    const logoUrl = startup.logo_url || getCuratedStartupLogo(startup.startup_name);
    if (!logoUrl || failed) {
        return <Building2 className="size-10 text-primary-300"/>;
    }
    if (logoUrl.startsWith("/startup-logos/") || !startup.logo_url) {
        return <img
          src={logoUrl}
          alt={`${startup.startup_name} logo`}
          className="size-20 rounded-lg bg-white object-contain p-1"
          onError={() => setFailed(true)}
        />;
    }
    return <ProtectedImage
      src={logoUrl}
      alt={`${startup.startup_name} logo`}
      className="size-20 rounded-lg bg-white object-contain p-1"
    />;
};

export const ApplicantGrid = ({ startups }) => (
  <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,20rem),1fr))] gap-4">
    {startups.map((startup, index) => (
      <Card key={`${startup.cohort_year || "unknown"}-${startup.startup_name}-${index}`} className="overflow-hidden">
        <CardBody className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex size-20 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50">
              <ApplicantLogo startup={startup}/>
            </div>
            <div className="min-w-0">
              <h3 className="break-words text-base font-semibold text-slate-900">{startup.startup_name}</h3>
              <p className="mt-1 text-sm text-slate-500">Cohort {startup.cohort_year || "—"}</p>
              <p className="mt-1 text-sm font-medium text-primary-700">{startup.domain || "Domain not specified"}</p>
            </div>
          </div>
          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">About the Product</h3>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
              {startup.about_product || "Product information not provided."}
            </p>
          </div>
        </CardBody>
      </Card>
    ))}
  </div>
);

export const StartupApplicantDirectory = () => {
    const [applicants, setApplicants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [cohortYear, setCohortYear] = useState("");
    const [domain, setDomain] = useState("");

    useEffect(() => {
        getStartupApplicantDirectory()
            .then((response) => setApplicants(response.data || []))
            .catch((error) => toast.error(getErrorMessage(error, "Unable to load startup directory")))
            .finally(() => setLoading(false));
    }, []);

    const cohortYears = [...new Set(applicants.map((startup) => startup.cohort_year).filter(Boolean))]
        .sort((left, right) => Number(right) - Number(left));
    const filteredApplicants = applicants.filter((startup) => {
        const matchesYear = !cohortYear ||
            (cohortYear === "UNSPECIFIED"
                ? !startup.cohort_year
                : String(startup.cohort_year) === cohortYear);
        const matchesDomain = !domain ||
            (domain === "UNSPECIFIED" ? !startup.domain : startup.domain === domain);
        return matchesYear && matchesDomain;
    });

    return (
      <section className="mt-6">
        <div className="mb-4">
          <h2 className="text-xl font-bold tracking-tight text-slate-900">Startup Directory</h2>
          <p className="mt-1 text-sm text-slate-500">Browse approved startups assigned to your cohort.</p>
        </div>
        <div className="mb-5 grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:grid-cols-2">
          <Select
            label="Cohort Year"
            value={cohortYear}
            onChange={(event) => setCohortYear(event.target.value)}
            options={[
                { label: "All cohort years", value: "" },
                ...cohortYears.map((year) => ({ label: String(year), value: String(year) })),
                ...(applicants.some((startup) => !startup.cohort_year)
                    ? [{ label: "Year not specified", value: "UNSPECIFIED" }]
                    : []),
            ]}
          />
          <Select
            label="Domain"
            value={domain}
            onChange={(event) => setDomain(event.target.value)}
            options={[
                { label: "All domains", value: "" },
                ...industryDomains.map((value) => ({ label: value, value })),
                ...(applicants.some((startup) => !startup.domain)
                    ? [{ label: "Domain not specified", value: "UNSPECIFIED" }]
                    : []),
            ]}
          />
        </div>
        {loading ? <PageLoader/> : filteredApplicants.length === 0 ? (
          <EmptyState
            icon={<Users className="size-6"/>}
            title={applicants.length ? "No startups match these filters" : "No other startup applicants found"}
          />
        ) : (
          <ApplicantGrid startups={filteredApplicants} />
        )}
      </section>
    );
};
