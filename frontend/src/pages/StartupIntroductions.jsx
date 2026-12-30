import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Handshake } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { StatusBadge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { PageLoader } from "@/components/Spinner";
import { formatCurrency, formatDate } from "@/lib/format";
import { getErrorMessage } from "@/lib/api";
import { getMyConnections, recordStartupConsent, requestInvestorContact } from "@/api/connections";
import { useAuthStore } from "@/store/authStore";

const selectionText = (values, other) =>
    [...(Array.isArray(values) ? values : []), ...(other ? [`Other: ${other}`] : [])].join(", ");

const InvestorField = ({ label, value }) => !value ? null : (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{value}</dd>
    </div>
);

export const StartupIntroductions = () => {
    const userId = useAuthStore((state) => state.user?.id);
    const [connections, setConnections] = useState(null);
    const [loadError, setLoadError] = useState("");
    const [savingId, setSavingId] = useState(null);
    const [contactRequestingId, setContactRequestingId] = useState(null);
    const load = () => getMyConnections().then((response) => setConnections(response.data));

    useEffect(() => {
        load().catch((error) => setLoadError(getErrorMessage(error, "Unable to load introduction requests")));
    }, []);

    const decide = async (id, consent) => {
        setSavingId(id);
        try {
            await recordStartupConsent(id, consent);
            toast.success(consent ? "Consent recorded. TRACE will coordinate the introduction" : "Declined. Contact details remain private");
            await load();
        } catch (error) {
            toast.error(getErrorMessage(error, "Unable to record consent"));
        } finally {
            setSavingId(null);
        }
    };

    const requestContact = async (id) => {
        setContactRequestingId(id);
        try {
            await requestInvestorContact(id);
            toast.success("TRACE has been asked to coordinate the contact manually");
            await load();
        } catch (error) {
            toast.error(getErrorMessage(error, "Unable to request Angel contact"));
        } finally {
            setContactRequestingId(null);
        }
    };

    if (loadError) return <p role="alert">{loadError}</p>;
    if (!connections) return <PageLoader/>;
    const requests = connections.filter((item) => String(item.target?._id) === String(userId));

    return (
      <div>
        {requests.length === 0 ? (
          <EmptyState icon={<Handshake className="size-6"/>} title="No introduction requests yet" description="Angel profiles will appear here after TRACE reviews their interest."/>
        ) : (
          <div className="space-y-4">
            {requests.map((item) => (
              <Card key={item._id}>
                <CardHeader
                  title={item.investor_profile?.full_name || item.requester?.email || "An Angel"}
                  subtitle={`${item.source === "TRACE_NETWORK" ? "TRACE Startup Network" : "Angel X Curated"} · ${formatDate(item.createdAt)}`}
                  action={<StatusBadge status={item.status}/>}
                />
                <CardBody className="space-y-3">
                  {item.reason && <p className="text-sm text-slate-600">{item.reason}</p>}
                  {item.investor_profile && (
                    <section className="rounded-xl border border-primary-100 bg-primary-50/50 p-4">
                      <h3 className="mb-3 text-sm font-semibold text-slate-800">Angel Profile</h3>
                      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        <InvestorField label="Organization" value={item.investor_profile.organization}/>
                        <InvestorField label="Designation" value={item.investor_profile.designation}/>
                        <InvestorField label="Location" value={[item.investor_profile.city, item.investor_profile.country].filter(Boolean).join(", ") || item.investor_profile.location}/>
                        <InvestorField label="Investment Domains" value={selectionText(item.investor_profile.investment_domains, item.investor_profile.investment_domain_other)}/>
                        <InvestorField label="Preferred Sectors" value={selectionText(item.investor_profile.preferred_sectors, item.investor_profile.preferred_sector_other)}/>
                        <InvestorField label="Preferred Investment Stages" value={selectionText(item.investor_profile.investment_stages, item.investor_profile.investment_stage_other)}/>
                        <InvestorField label="Average Ticket Size" value={item.investor_profile.investment_ticket_size === "Other" && item.investor_profile.investment_ticket_size_other
                            ? `Other - ${formatCurrency(item.investor_profile.investment_ticket_size_other)}`
                            : item.investor_profile.investment_ticket_size}/>
                        <InvestorField label="Investment Range" value={item.investor_profile.investment_range_min || item.investor_profile.investment_range_max
                            ? `${formatCurrency(item.investor_profile.investment_range_min)} - ${formatCurrency(item.investor_profile.investment_range_max)}`
                            : undefined}/>
                        <InvestorField label="Investment Capacity" value={item.investor_profile.investment_capacity
                            ? formatCurrency(item.investor_profile.investment_capacity)
                            : undefined}/>
                        <InvestorField label="Areas of Expertise" value={selectionText(item.investor_profile.areas_of_expertise, item.investor_profile.expertise_other)}/>
                        <InvestorField label="Strategic Support" value={selectionText(item.investor_profile.strategic_contributions, item.investor_profile.strategic_support_other)}/>
                        <InvestorField label="Geographic Interests" value={selectionText(item.investor_profile.geographic_interests, item.investor_profile.geographic_interest_other)}/>
                        <InvestorField label="Prior Investment Experience" value={item.investor_profile.has_prior_investment_experience === true
                            ? item.investor_profile.investment_experience || "Yes"
                            : item.investor_profile.has_prior_investment_experience === false ? "No" : undefined}/>
                        {item.investor_profile.bio && <div className="col-span-full"><InvestorField label="About" value={item.investor_profile.bio}/></div>}
                      </dl>
                    </section>
                  )}
                  {item.status === "STARTUP_CONSENT_PENDING" && (
                    <>
                      <p className="text-sm text-slate-600">TRACE reviewed this interest. Review the Angel profile above and decide whether to proceed with the introduction. Contact details remain private.</p>
                      <div className="flex flex-wrap gap-2">
                        <Button loading={savingId === item._id} onClick={() => decide(item._id, true)}>Consent to Introduction</Button>
                        <Button variant="secondary" disabled={savingId === item._id} onClick={() => decide(item._id, false)}>Decline</Button>
                      </div>
                    </>
                  )}
                  {item.status === "ACCEPTED" && item.source === "ANGEL_X" && (
                    item.requester?.role === "STARTUP" ? (
                      <div className="rounded-lg bg-primary-50 p-4 text-sm text-slate-700">
                        TRACE approved this startup connection. The requesting startup can now view your founder contact details.
                      </div>
                    ) : (
                    <div className="space-y-3 rounded-lg bg-primary-50 p-4">
                      <p className="text-sm text-slate-700">TRACE has approved the introduction. Angel email and phone are hidden. TRACE will connect you manually. Request TRACE to coordinate contact details when you are ready.</p>
                      <Button
                        variant="secondary"
                        disabled={Boolean(item.contact_requested_at) || contactRequestingId === item._id}
                        loading={contactRequestingId === item._id}
                        onClick={() => requestContact(item._id)}
                      >
                        {item.contact_requested_at ? "Contact Requested from TRACE" : "Request Contact from TRACE"}
                      </Button>
                    </div>
                    )
                  )}
                  {item.status === "ACCEPTED" && item.source !== "ANGEL_X" && (
                    <p className="text-sm text-slate-600">
                      TRACE has approved the introduction. Angel contact: {item.requester?.email || "Unavailable"}.
                    </p>
                  )}
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
};
