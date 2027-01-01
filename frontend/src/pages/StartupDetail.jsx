import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, Building2, CheckCircle2, ExternalLink, Globe, Handshake, Info, Layers, Mail, MapPin, Megaphone, Phone, Target } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Badge, StageBadge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Modal } from "@/components/Modal";
import { Textarea } from "@/components/Textarea";
import { Checkbox } from "@/components/Checkbox";
import { PageLoader } from "@/components/Spinner";
import { ProtectedImage } from "@/components/ProtectedImage";
import { getStartupById } from "@/api/startups";
import { createCohortContactRequest, createConnectionRequest } from "@/api/connections";
import { getErrorMessage, safeHref } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import { getCuratedStartupLogo } from "@/data/curatedStartupLogos";
import { useAuthStore } from "@/store/authStore";
import { getMyProfile } from "@/api/profile";

const StartupLogo = ({ startup, className = "size-20" }) => {
    const [failed, setFailed] = useState(false);
    const mappedLogo = getCuratedStartupLogo(startup.startup_name);
    const logoUrl = startup.logo_url || mappedLogo;
    const isStaticLogo = startup.logo_url?.startsWith("/startup-logos/") || (!startup.logo_url && Boolean(mappedLogo));

    return (
      <div className={`relative flex ${className} shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-primary-200 bg-gradient-to-br from-primary-50 via-primary-100 to-primary-200 p-2 shadow-sm`}>
        <Building2 className="size-12 text-primary-700/40"/>
        {logoUrl && !failed && (isStaticLogo ? (
          <img
            src={logoUrl}
            alt={`${startup.startup_name} logo`}
            className="absolute inset-0 h-full w-full bg-white object-contain p-3"
            onError={() => setFailed(true)}
          />
        ) : (
          <ProtectedImage
            src={logoUrl}
            alt={`${startup.startup_name} logo`}
            className="absolute inset-0 h-full w-full bg-white object-contain p-3"
          />
        ))}
      </div>
    );
};

const parseFundAllocation = (value) => String(value || "")
    .split(/[;,\n]+/)
    .map((entry) => {
        const match = entry.trim().match(/^(.+?)(?:\s*[:–-]\s*|\s+)(\d+(?:\.\d+)?)\s*%$/);
        return match ? { label: match[1].trim(), value: Number(match[2]) } : null;
    })
    .filter((item) => item && item.label && Number.isFinite(item.value) && item.value > 0);

const allocationColors = ["#6d28d9", "#8b5cf6", "#a78bfa", "#c4b5fd", "#7c3aed"];

const FundAllocationChart = ({ items, investmentAmount }) => {
    const total = items.reduce((sum, item) => sum + item.value, 0);
    const gradient = items.map((item, index) => {
        const start = items.slice(0, index).reduce((sum, previous) => sum + (previous.value / total) * 100, 0);
        const end = start + (item.value / total) * 100;
        return `${allocationColors[index % allocationColors.length]} ${start}% ${end}%`;
    }).join(", ");
    return <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-center">
      <div className="relative size-40 shrink-0 rounded-full" style={{ background: `conic-gradient(${gradient})` }}>
        <div className="absolute inset-5 grid place-content-center rounded-full bg-white text-center">
          <span className="text-xs font-semibold text-slate-500">LKR</span>
          <span className="text-sm font-bold text-slate-900">{investmentAmount || "—"}</span>
          <span className="text-[10px] text-slate-500">Total sought</span>
        </div>
      </div>
      <div className="space-y-2">
        {items.map((item, index) => <div key={`${item.label}-${index}`} className="flex items-start gap-2 text-xs text-slate-700">
          <span className="mt-0.5 size-2.5 shrink-0 rounded-full" style={{ backgroundColor: allocationColors[index % allocationColors.length] }} />
          <span>{item.label} <strong>{item.value}%</strong></span>
        </div>)}
      </div>
    </div>;
};

export const StartupDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const category = new URLSearchParams(location.search).get("category") || "TRACE_NETWORK";
    const isStartupViewer = useAuthStore((state) => state.user?.role === "STARTUP");
    const [viewerNdaStatus, setViewerNdaStatus] = useState(isStartupViewer ? null : "CHECKING");
    const [startup, setStartup] = useState(null);
    const [loading, setLoading] = useState(true);
    const [requestOpen, setRequestOpen] = useState(false);
    const [reason, setReason] = useState("");
    const [investorConsent, setInvestorConsent] = useState(false);
    const [sending, setSending] = useState(false);
    useEffect(() => {
        if (!id)
            return;
        getStartupById(id, category)
            .then((res) => setStartup(res.data))
            .finally(() => setLoading(false));
    }, [id, category]);
    useEffect(() => {
        if (isStartupViewer) return;
        getMyProfile()
            .then((res) => setViewerNdaStatus(res.data?.nda_status || "PENDING"))
            .catch(() => setViewerNdaStatus("UNAVAILABLE"));
    }, [isStartupViewer]);
    const handleSend = async () => {
        if (!startup)
            return;
        setSending(true);
        try {
            if (startup.record_type === "COHORT_APPLICATION") {
                await createCohortContactRequest(startup._id, reason, investorConsent);
                toast.success("Your contact request has been sent to TRACE for review");
            } else {
                await createConnectionRequest(
                    startup._id,
                    reason,
                    (startup.directory_category === "TRACE_NETWORK" || category === "TRACE_NETWORK") ? "TRACE_NETWORK" : "ANGEL_X",
                    investorConsent
                );
                toast.success(isStartupViewer ? "Your connection request has been sent to TRACE for review" : "Your interest has been sent to TRACE for review");
            }
            setRequestOpen(false);
            setReason("");
            setInvestorConsent(false);
            const refreshed = await getStartupById(startup._id, category);
            setStartup(refreshed.data);
        }
        catch (err) {
            toast.error(getErrorMessage(err, "Failed to send request"));
        }
        finally {
            setSending(false);
        }
    };
    if (loading)
        return <PageLoader />;
    if (!startup)
        return <p className="text-sm text-slate-500">Startup not found.</p>;
    const requestStatus = startup.contact_access_status;
    const requestPending = ["PENDING", "UNDER_REVIEW", "STARTUP_CONSENT_PENDING"].includes(requestStatus);
    const requestApproved = requestStatus === "ACCEPTED";
    if (isStartupViewer) {
        return (<div>
          <button onClick={() => navigate(-1)} className="mb-4 flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
            <ArrowLeft className="size-4"/> Back to Angel X startups
          </button>
          <Card>
            <CardBody className="flex flex-col gap-5 sm:flex-row">
              <StartupLogo startup={startup}/>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-primary-700">{startup.industry || "Domain not specified"}</p>
                <h1 className="mt-1 text-2xl font-bold text-slate-900">{startup.startup_name}</h1>
                <p className="mt-1 text-sm text-slate-500">Cohort {startup.cohort_year || "—"}</p>
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">About the product</h2>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{startup.about_product || "Product description not provided."}</p>
                </div>
              </div>
            </CardBody>
          </Card>
          {(requestApproved || startup.record_type !== "COHORT_APPLICATION") && (
            <Card className="mt-5 border-primary-100 bg-primary-50/50">
              <CardBody>
                {requestApproved ? (
                  <>
                    <h2 className="font-semibold text-primary-950">Connection approved by TRACE</h2>
                    <div className="mt-3 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
                      <p>Founder names and contact details are not displayed in the startup directory.</p>
                    </div>
                  </>
                ) : (
                  <>
                    <h2 className="font-semibold text-primary-950">{requestPending ? "Connection request under review" : "Want to connect with this startup?"}</h2>
                    <p className="mt-1 text-sm text-slate-600">TRACE admins review the request. Founder names and contact details are not displayed in the startup directory.</p>
                    <Button className="mt-4" disabled={requestPending} onClick={() => setRequestOpen(true)}>
                      {requestPending ? "Request sent for review" : "Request connection"}
                    </Button>
                  </>
                )}
              </CardBody>
            </Card>
          )}
          <Modal
            open={requestOpen}
            onClose={() => setRequestOpen(false)}
            title="Request startup connection"
            description="TRACE admins will review your request. Founder names and contact details are not displayed in the startup directory."
            footer={<>
              <Button variant="secondary" onClick={() => setRequestOpen(false)}>Cancel</Button>
              <Button onClick={handleSend} loading={sending} disabled={!investorConsent}>Send request</Button>
            </>}
          >
            <Textarea label={`Why would you like to connect with ${startup.startup_name}?`} value={reason} onChange={(event) => setReason(event.target.value)}/>
            <div className="mt-4">
              <Checkbox
                label="I consent to TRACE sharing my startup identity and this request with the selected startup if approved."
                checked={investorConsent}
                onChange={(event) => setInvestorConsent(event.target.checked)}
              />
            </div>
          </Modal>
        </div>);
    }
    if (startup.record_type === "COHORT_APPLICATION") {
        const fundAllocation = parseFundAllocation(startup.use_of_funds_and_vision);
        const isFinalist = startup.selection_stages?.includes("ANGEL_X_FINALIST");
        const selectionStageLabel = isFinalist
            ? "Final Angel pitch participant"
            : startup.selection_stages?.includes("MINI_PITCH")
                ? "Third Round · Mini Pitch participant"
                : startup.selection_stages?.includes("ROUND_2")
                    ? "Second Round selection"
                    : startup.selection_stages?.includes("ROUND_1")
                        ? "First Round selection"
                        : "Angel X application";
        return (<div>
          <button onClick={() => navigate(-1)} className="mb-4 flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
            <ArrowLeft className="size-4"/> Back
          </button>

          <section className="relative mb-5 overflow-hidden rounded-2xl border border-primary-200 bg-gradient-to-r from-white via-primary-50 to-primary-100 px-5 py-5 shadow-sm sm:px-8 sm:py-6">
            <div aria-hidden="true" className="absolute -bottom-20 -right-8 h-40 w-64 rotate-[-18deg] rounded-full bg-primary-300/25 blur-2xl" />
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
              <StartupLogo startup={startup} className="size-24 sm:size-28" />
              <span aria-hidden="true" className="hidden h-20 w-px shrink-0 bg-primary-200 sm:block" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="primary" className="border border-primary-200 bg-primary-100">{isFinalist ? "Angel X Curated" : "Angel X Application"}</Badge>
                  {startup.cohort_year && <Badge tone="primary" className="border border-primary-200 bg-white">Cohort {startup.cohort_year}</Badge>}
                </div>
                <h1 className="mt-2 text-2xl font-extrabold leading-tight tracking-tight text-primary-950 sm:text-3xl">{startup.startup_name}</h1>
                <p className="mt-1 text-sm text-slate-600">{selectionStageLabel}</p>
              </div>
            </div>
          </section>

          <div className="grid items-stretch gap-4 lg:grid-cols-[1.55fr_0.9fr]">
            <div className="space-y-4">
              <Card className="overflow-hidden border-primary-100 bg-white shadow-sm">
                <CardHeader title="Startup Pitch" className="bg-primary-100/70" action={<Megaphone className="size-5 text-primary-700" />} />
                <CardBody>
                  <p className="whitespace-pre-wrap text-sm leading-6 text-slate-800">{startup.description || "No pitch description provided."}</p>
                  <div className="mt-4 flex items-start gap-2 border-t border-primary-100 pt-3 text-sm leading-5 text-slate-600">
                    <Info className="mt-0.5 size-4 shrink-0 text-primary-700" />
                    <p>Pitch decks and videos are not displayed here. Contact TRACE to request pitch materials; videos are shared manually by email.</p>
                  </div>
                  {safeHref(startup.website_or_social) && <a href={safeHref(startup.website_or_social)} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-xl border border-primary-400 bg-white px-4 py-2.5 text-sm font-bold text-primary-800 transition hover:bg-primary-50">
                    <Globe className="size-4" /> Website / Social <ExternalLink className="size-3.5" />
                  </a>}
                </CardBody>
              </Card>

              <Card className="overflow-hidden border-primary-100 bg-white shadow-sm">
                <CardHeader title="Investment Information" className="bg-primary-100/70" action={<Layers className="size-5 text-primary-700" />} />
                <CardBody className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-primary-50 p-3"><p className="text-xs text-slate-600">Investment Sought (LKR)</p><p className="mt-1 font-bold text-slate-950">{startup.investment_sought_lkr || "Not specified"}</p></div>
                  <div className="rounded-xl bg-primary-50 p-3"><p className="text-xs text-slate-600">Equity Offered</p><p className="mt-1 font-bold text-slate-950">{startup.equity_offered_percent ? `${startup.equity_offered_percent}%` : "Not specified"}</p></div>
                  <div className="rounded-xl bg-primary-50 p-3"><p className="text-xs text-slate-600">Gross Sales Revenue YTD</p><p className="mt-1 font-bold text-slate-950">{[startup.gross_sales_revenue_ytd_a, startup.gross_sales_revenue_ytd_b].filter(Boolean).join(" / ") || "Not specified"}</p></div>
                  <div className="flex items-center gap-3 border-t border-primary-100 pt-3 sm:col-span-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-700"><Handshake className="size-5" /></span>
                    <div><p className="text-xs text-slate-600">Seeking Investment</p><p className="font-bold text-slate-950">{startup.investment_seeking ? "Yes" : "Not specified"}</p></div>
                  </div>
                </CardBody>
              </Card>
            </div>

            <Card className="relative overflow-hidden border-primary-100 bg-gradient-to-b from-white via-white to-primary-50 shadow-sm">
              <CardHeader title="Use of Funds and Vision" className="bg-white/80" action={<Target className="size-5 text-primary-700" />} />
              <CardBody className="relative z-10 space-y-5">
                {fundAllocation.length > 0 && <FundAllocationChart items={fundAllocation} investmentAmount={startup.investment_sought_lkr} />}
                <p className="whitespace-pre-wrap border-t border-primary-100 pt-4 text-sm leading-6 text-slate-700">{startup.use_of_funds_and_vision || "Use of funds and vision details have not been provided."}</p>
              </CardBody>
            </Card>
          </div>

          <Card className="mt-5 border-primary-200 bg-gradient-to-r from-primary-100/70 via-white to-primary-100/70 shadow-sm">
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="min-w-0 flex-1 border-l-4 border-primary-600 pl-4">
                <h2 className="text-lg font-extrabold text-primary-950">{!isFinalist ? "Application stage" : requestApproved ? "Connection approved" : "Request a connection through TRACE"}</h2>
                <p className="mt-1 text-sm leading-5 text-slate-700">
                  {!isFinalist
                    ? "TRACE shares the final curated startup list with Angels after selection is complete."
                    : requestApproved
                    ? "TRACE approved this request. Founder contact details are shown here when available."
                    : isStartupViewer
                    ? "An admin will review your request. If approved, the founder’s name and contact details will be shown here."
                    : viewerNdaStatus === "SIGNED"
                    ? "Your request will be sent to an admin to review and coordinate the introduction."
                    : "Your request will notify an admin. They will check your NDA; if it is not signed, they will reject the request and email you."}
                </p>
                {requestApproved && <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-primary-950">
                  {startup.founder_name && <span>Founder: {startup.founder_name}</span>}
                  {startup.official_email && <span>Contact email: {startup.official_email}</span>}
                  {startup.phone && <span>Phone: {startup.phone}</span>}
                </div>}
              </div>
              {!requestApproved && <Button className="shrink-0" disabled={requestPending} onClick={() => setRequestOpen(true)}>
                {requestPending ? <><CheckCircle2 className="size-4" /> Request Sent for Review</> : "Request Contact / Connect"}
              </Button>}
            </div>
          </Card>

          <p className="mt-3 flex items-start gap-2 rounded-xl bg-primary-100/70 px-4 py-3 text-xs leading-5 text-primary-900">
            <Info className="mt-0.5 size-4 shrink-0" />
            <span>{isFinalist ? "This startup was included as a final Angel-pitch participant for its cohort. This does not confirm that an investment was made. Founder contact details remain private until TRACE approves a connection request." : `This startup is listed at the ${selectionStageLabel} stage. Angel introductions are available for the final curated list.`}</span>
          </p>
          <Modal
            open={requestOpen}
            onClose={() => setRequestOpen(false)}
            title={isStartupViewer ? "Request Startup Connection" : "Request Startup Contact"}
            description={isStartupViewer ? "TRACE admins will review your request. If approved, the founder's name and contact details will be shown in this profile." : "Your request will be sent to TRACE admins. They will check whether your NDA is signed before deciding. If unsigned, your request will be rejected and you will be emailed."}
            footer={<>
              <Button variant="secondary" onClick={() => setRequestOpen(false)}>Cancel</Button>
              <Button onClick={handleSend} loading={sending} disabled={!investorConsent}>Send Request</Button>
            </>}
          >
            <Textarea
              label={`Why would you like to connect with ${startup.startup_name}?`}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <div className="mt-4">
              <Checkbox
                label={isStartupViewer ? "I consent to TRACE sharing my startup identity and request with the selected startup if approved." : "I consent to TRACE sharing my identity and this request with the startup if approved."}
                checked={investorConsent}
                onChange={(e) => setInvestorConsent(e.target.checked)}
              />
            </div>
          </Modal>
        </div>);
    }
    const industryLabel = startup.industry === "Other" && startup.industry_other
        ? `Other: ${startup.industry_other}`
        : startup.industry;

    return (<div>
      <button onClick={() => navigate(-1)} className="mb-4 flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4"/> Back
      </button>

      <section className="relative mb-5 overflow-hidden rounded-2xl border border-primary-200 bg-gradient-to-r from-white via-primary-50 to-primary-100 px-5 py-5 shadow-sm sm:px-8 sm:py-6">
        <div aria-hidden="true" className="absolute -bottom-20 -right-8 h-40 w-64 rotate-[-18deg] rounded-full bg-primary-300/25 blur-2xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
          <StartupLogo startup={startup} className="size-24 sm:size-28" />
          <span aria-hidden="true" className="hidden h-20 w-px shrink-0 bg-primary-200 sm:block" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="primary" className="border border-primary-200 bg-primary-100">
                {startup.directory_category === "TRACE_NETWORK" ? "TRACE Network" : "Angel X Curated"}
              </Badge>
              {startup.cohort_year && <Badge tone="primary" className="border border-primary-200 bg-white">Cohort {startup.cohort_year}</Badge>}
              {startup.startup_stage && <StageBadge stage={startup.startup_stage}/>}
            </div>
            <h1 className="mt-2 text-2xl font-extrabold leading-tight tracking-tight text-primary-950 sm:text-3xl">{startup.startup_name}</h1>
            {(industryLabel || startup.location) && (
              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-slate-600">
                {industryLabel && <span>{industryLabel}</span>}
                {startup.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3.5 text-primary-600"/> {startup.location}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="grid items-stretch gap-4 lg:grid-cols-[1.55fr_0.9fr]">
        <div className="space-y-4">
          <Card className="overflow-hidden border-primary-100 bg-white shadow-sm">
            <CardHeader title="Startup Pitch" className="bg-primary-100/70" action={<Megaphone className="size-5 text-primary-700" />} />
            <CardBody className="space-y-4">
              <p className="whitespace-pre-wrap text-sm leading-6 text-slate-800">{startup.description || "No pitch description provided."}</p>

              {(startup.product_service_name || startup.product_service) && (
                <div className="rounded-xl bg-primary-50 p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary-800">{startup.product_service_name || "Product / Service"}</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{startup.product_service || "No product or service description provided."}</p>
                </div>
              )}

              {(startup.problem || startup.solution) && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-primary-50 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Problem</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-800">{startup.problem || "—"}</p>
                  </div>
                  <div className="rounded-xl bg-primary-50 p-3.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Solution</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-800">{startup.solution || "—"}</p>
                  </div>
                </div>
              )}

              {(startup.detailed_business_description || startup.product_status || startup.business_operating_duration || startup.intellectual_property_status || startup.current_challenges || startup.current_achievements || startup.competitors) && (
                <div className="grid gap-4 border-t border-primary-100 pt-4 sm:grid-cols-2">
                  {startup.detailed_business_description && <div className="sm:col-span-2"><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Business Description</p><p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{startup.detailed_business_description}</p></div>}
                  {startup.product_status && <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Product Status</p><p className="mt-1 text-sm text-slate-700">{startup.product_status}</p></div>}
                  {startup.business_operating_duration && <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Operating Duration</p><p className="mt-1 text-sm text-slate-700">{startup.business_operating_duration}</p></div>}
                  {startup.intellectual_property_status && <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Intellectual Property</p><p className="mt-1 text-sm text-slate-700">{startup.intellectual_property_status}</p></div>}
                  {startup.current_challenges && <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Current Challenges</p><p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{startup.current_challenges}</p></div>}
                  {startup.current_achievements && <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Achievements</p><p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{startup.current_achievements}</p></div>}
                  {startup.competitors && <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Competitors</p><p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{startup.competitors}</p></div>}
                </div>
              )}

              <div className="flex items-start gap-2 border-t border-primary-100 pt-3 text-sm leading-5 text-slate-600">
                <Info className="mt-0.5 size-4 shrink-0 text-primary-700" />
                <p>Pitch decks and videos are not displayed here. Contact TRACE to request pitch materials; videos are shared manually by email.</p>
              </div>

              {(safeHref(startup.website) || safeHref(startup.linkedin_url) || safeHref(startup.demo_url)) && (
                <div className="flex flex-wrap gap-3">
                  {safeHref(startup.website) && <a href={safeHref(startup.website)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-primary-400 bg-white px-4 py-2.5 text-sm font-bold text-primary-800 transition hover:bg-primary-50">
                    <Globe className="size-4" /> Website <ExternalLink className="size-3.5" />
                  </a>}
                  {safeHref(startup.linkedin_url) && <a href={safeHref(startup.linkedin_url)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-primary-200 bg-white px-4 py-2.5 text-sm font-bold text-primary-800 transition hover:bg-primary-50">
                    LinkedIn <ExternalLink className="size-3.5" />
                  </a>}
                  {safeHref(startup.demo_url) && <a href={safeHref(startup.demo_url)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-primary-200 bg-white px-4 py-2.5 text-sm font-bold text-primary-800 transition hover:bg-primary-50">
                    Product Demo <ExternalLink className="size-3.5" />
                  </a>}
                </div>
              )}
            </CardBody>
          </Card>

          <Card className="overflow-hidden border-primary-100 bg-white shadow-sm">
            <CardHeader title="Investment Information" className="bg-primary-100/70" action={<Layers className="size-5 text-primary-700" />} />
            <CardBody className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-primary-50 p-3"><p className="text-xs text-slate-600">Investment Sought</p><p className="mt-1 font-bold text-slate-950">{startup.investment_amount ? formatCurrency(startup.investment_amount) : "Not specified"}</p></div>
              <div className="rounded-xl bg-primary-50 p-3"><p className="text-xs text-slate-600">Equity Offered</p><p className="mt-1 font-bold text-slate-950">{startup.equity_percentage ? `${startup.equity_percentage}%` : "Not specified"}</p></div>
              <div className="rounded-xl bg-primary-50 p-3"><p className="text-xs text-slate-600">Funding Stage</p><p className="mt-1 font-bold text-slate-950">{startup.funding_stage || "Not specified"}</p></div>
              <div className="flex items-center gap-3 border-t border-primary-100 pt-3 sm:col-span-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-700"><Handshake className="size-5" /></span>
                <div><p className="text-xs text-slate-600">Seeking Investment</p><p className="font-bold text-slate-950">{startup.investment_seeking ? "Yes" : "No"}</p></div>
              </div>
            </CardBody>
          </Card>
        </div>

        <Card className="relative overflow-hidden border-primary-100 bg-gradient-to-b from-white via-white to-primary-50 shadow-sm">
          <CardHeader title="Business Model & Vision" className="bg-white/80" action={<Target className="size-5 text-primary-700" />} />
          <CardBody className="relative z-10 space-y-4">
            <div className="rounded-xl bg-primary-50/80 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Business Model</p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{startup.business_model || "Not specified"}</p>
            </div>
            <div className="rounded-xl bg-primary-50/80 p-3.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Target Market</p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{startup.target_market || "Not specified"}</p>
            </div>
            {startup.investment_use && (
              <div className="border-t border-primary-100 pt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Use of Funds</p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{startup.investment_use}</p>
              </div>
            )}
            {startup.future_business_plans && (
              <div className="border-t border-primary-100 pt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Future Plans & Vision</p>
                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{startup.future_business_plans}</p>
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {requestApproved && (
        <Card className="mt-5 border-primary-200 bg-white shadow-sm">
          <CardHeader title="Contact Details" className="bg-primary-100/70" />
          <CardBody className="grid gap-4 sm:grid-cols-3">
            {startup.founder_name && <div className="flex items-center gap-2 text-sm text-slate-700"><Building2 className="size-4 text-primary-700"/> Founder: {startup.founder_name}</div>}
            <div className="flex items-center gap-2 text-sm text-slate-700">
              <Mail className="size-4 text-primary-700"/> {startup.official_email || "Not provided"}
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-700">
              <Phone className="size-4 text-primary-700"/> {startup.phone || "Not provided"}
            </div>
          </CardBody>
        </Card>
      )}

      <Card className="mt-5 border-primary-200 bg-gradient-to-r from-primary-100/70 via-white to-primary-100/70 shadow-sm">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="min-w-0 flex-1 border-l-4 border-primary-600 pl-4">
            <h2 className="text-lg font-extrabold text-primary-950">{requestApproved ? "Connection approved" : "Request a connection through TRACE"}</h2>
            <p className="mt-1 text-sm leading-5 text-slate-700">
              {requestApproved
                ? "TRACE approved this request. Founder contact details are shown above."
                : isStartupViewer
                ? "An admin will review your request. If approved, the founder’s name and contact details will appear above."
                : viewerNdaStatus === "SIGNED"
                ? "Your request will notify an admin. Since your NDA is signed, they can review and share founder contact details."
                : "Your request will notify an admin. They will check your NDA; if it is not signed, they will reject the request and email you."}
            </p>
          </div>
          {!requestApproved && <Button className="shrink-0" disabled={requestPending} onClick={() => setRequestOpen(true)}>
            {requestPending ? <><CheckCircle2 className="size-4" /> Request Sent for Review</> : "Request Contact / Connect"}
          </Button>}
        </div>
      </Card>

      <p className="mt-3 flex items-start gap-2 rounded-xl bg-primary-100/70 px-4 py-3 text-xs leading-5 text-primary-900">
        <Info className="mt-0.5 size-4 shrink-0" />
        <span>Founder contact details remain private until TRACE approves a connection request.</span>
      </p>

      <Modal open={requestOpen} onClose={() => setRequestOpen(false)} title={isStartupViewer ? "Request Startup Connection" : "Request Startup Contact"} description={isStartupViewer ? "TRACE admins will review your request. If approved, the founder's name and contact details will appear in this profile." : "Your request will be sent to TRACE admins. They will check whether your NDA is signed before deciding. If unsigned, your request will be rejected and you will be emailed."} footer={<>
            <Button variant="secondary" onClick={() => setRequestOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSend} loading={sending} disabled={!investorConsent}>
              Send Request
            </Button>
          </>}>
        <Textarea label={`Why would you like to connect with ${startup.startup_name}?`} value={reason} onChange={(e) => setReason(e.target.value)}/>
        <div className="mt-4">
          <Checkbox
            label={isStartupViewer ? "I consent to TRACE sharing my startup identity and message with the selected startup if approved." : "I consent to TRACE sharing my identity and this request with the startup if approved."}
            checked={investorConsent}
            onChange={(e) => setInvestorConsent(e.target.checked)}
          />
        </div>
      </Modal>
    </div>);
};
