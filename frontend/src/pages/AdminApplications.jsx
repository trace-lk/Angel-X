import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Check, ClipboardCheck, Eye, X } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Tabs } from "@/components/Tabs";
import { Table, Thead, Th, Tbody, Tr, Td } from "@/components/Table";
import { StatusBadge } from "@/components/Badge";
import { EmptyState } from "@/components/EmptyState";
import { PageLoader } from "@/components/Spinner";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Textarea } from "@/components/Textarea";
import { Button } from "@/components/Button";
import { formatDate } from "@/lib/format";
import { getErrorMessage } from "@/lib/api";
import { approveApplication, getPendingApplications, rejectApplication, requestApplicationInformation } from "@/api/admin";
import { getAllStartups } from "@/api/startups";
import { getAllInvestors } from "@/api/investors";
export const AdminApplications = () => {
    const [tab, setTab] = useState("STARTUP");
    const [users, setUsers] = useState([]);
    const [startups, setStartups] = useState([]);
    const [investors, setInvestors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [viewUser, setViewUser] = useState(null);
    const [confirmAction, setConfirmAction] = useState(null);
    const [requestTarget, setRequestTarget] = useState(null);
    const [requestMessage, setRequestMessage] = useState("");
    const [processing, setProcessing] = useState(false);
    const load = () => {
        Promise.all([getPendingApplications(), getAllStartups(), getAllInvestors()])
            .then(([usersRes, startupsRes, investorsRes]) => {
            setUsers(usersRes.data);
            setStartups(startupsRes.data);
            setInvestors(investorsRes.data);
        })
            .catch((error) => toast.error(getErrorMessage(error, "Failed to load applications")))
            .finally(() => setLoading(false));
    };
    useEffect(() => {
        load();
    }, []);
    const filtered = users.filter((u) => u.role === tab);
    const detailFor = (user) => {
        if (user.role === "STARTUP") {
            return startups.find((s) => (typeof s.user === "string" ? s.user : s.user._id) === user._id);
        }
        return investors.find((i) => (typeof i.user === "string" ? i.user : i.user._id) === user._id);
    };
    const handleConfirm = async () => {
        if (!confirmAction)
            return;
        setProcessing(true);
        try {
            if (confirmAction.action === "approve") {
                await approveApplication(confirmAction.user._id);
                toast.success("Application approved");
            }
            else {
                await rejectApplication(confirmAction.user._id);
                toast.success("Application rejected");
            }
            setConfirmAction(null);
            load();
        }
        catch (err) {
            toast.error(getErrorMessage(err, "Action failed"));
        }
        finally {
            setProcessing(false);
        }
    };
    const handleRequestInformation = async () => {
        if (!requestTarget || !requestMessage.trim()) {
            toast.error("Enter the information needed from the applicant");
            return;
        }
        setProcessing(true);
        try {
            await requestApplicationInformation(requestTarget._id, requestMessage);
            toast.success("Additional information requested");
            setRequestTarget(null);
            setRequestMessage("");
            load();
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to request information"));
        } finally {
            setProcessing(false);
        }
    };
    const viewDetail = viewUser ? detailFor(viewUser) : null;
    return (<div>
      <PageHeader title="Applications" subtitle="Review and approve startup and Angel registrations."/>

      <Tabs value={tab} onChange={(v) => setTab(v)} tabs={[
            { label: "Startup Applications", value: "STARTUP", count: users.filter((u) => u.role === "STARTUP").length },
            { label: "Angel Applications", value: "INVESTOR", count: users.filter((u) => u.role === "INVESTOR").length },
        ]}/>

      <div className="mt-6">
        {loading ? (<PageLoader />) : filtered.length === 0 ? (<EmptyState icon={<ClipboardCheck className="size-6"/>} title="No pending applications"/>) : (<Table>
            <Thead>
              <Th>Applicant</Th>
              <Th>Type</Th>
              <Th>Date</Th>
              <Th>Status</Th>
              <Th>Action</Th>
            </Thead>
            <Tbody>
              {filtered.map((user) => {
                const detail = detailFor(user);
                const name = detail
                    ? "startup_name" in detail
                        ? detail.startup_name
                        : detail.full_name
                    : user.email;
                return (<Tr key={user._id}>
                    <Td className="font-medium text-slate-800">{name}</Td>
                    <Td>{user.role}</Td>
                    <Td>{formatDate(user.createdAt)}</Td>
                    <Td>
                      <StatusBadge status={user.account_status}/>
                    </Td>
                    <Td>
                      <div className="flex gap-2">
                        <button onClick={() => setViewUser(user)} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100">
                          <Eye className="size-3.5"/> View
                        </button>
                        <button onClick={() => { setRequestTarget(user); setRequestMessage(""); }} className="rounded-lg px-2 py-1 text-xs font-medium text-warning-700 hover:bg-warning-50">Request info</button>
                        <button onClick={() => setConfirmAction({ user, action: "approve" })} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-success-700 hover:bg-success-50">
                          <Check className="size-3.5"/> Approve
                        </button>
                        <button onClick={() => setConfirmAction({ user, action: "reject" })} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-danger-600 hover:bg-danger-50">
                          <X className="size-3.5"/> Reject
                        </button>
                      </div>
                    </Td>
                  </Tr>);
            })}
            </Tbody>
          </Table>)}
      </div>

      <Modal open={Boolean(viewUser)} onClose={() => setViewUser(null)} title="Application Details" size="lg">
        {viewUser && viewDetail && (<div className="space-y-3 text-sm">
            <Row label="Email" value={viewUser.email}/>
            {"startup_name" in viewDetail ? (<>
                <Row label="Startup / Brand Name" value={viewDetail.startup_name}/>
                <Row label="Registered Business Name" value={viewDetail.registered_business_name}/>
                <Row label="Company Registration Number" value={viewDetail.company_registration_number}/>
                <Row label="Founder" value={viewDetail.founder_name}/>
                <Row label="Founder Profession / Designation" value={viewDetail.founder_designation}/>
                <Row label="Phone" value={viewDetail.phone}/>
                <Row label="Country / City" value={[viewDetail.city, viewDetail.country].filter(Boolean).join(", ") || viewDetail.location}/>
                <Row label="Startup Domain" value={viewDetail.industry === "Other" && viewDetail.industry_other
                  ? `Other: ${viewDetail.industry_other}`
                  : viewDetail.industry}/>
                <Row label="Website" value={viewDetail.website}/>
                <Row label="Startup Logo" value={viewDetail.logo_url}/>
                <Row label="Product / Service Name" value={viewDetail.product_service_name}/>
                <Row label="One-Line Elevator Pitch" value={viewDetail.description}/>
                <Row label="Problem" value={viewDetail.problem}/>
                <Row label="Product / Service Description" value={viewDetail.product_service}/>
                <Row label="Readiness Category" value={viewDetail.readiness_category?.replace(/_/g, " ")}/>
                <Row label="Current Startup Stage" value={viewDetail.startup_stage?.replace(/_/g, " ")}/>
                <Row label="Seeking Investment" value={viewDetail.investment_seeking ? "Yes" : "No"}/>
                <Row label="Investment Sought" value={viewDetail.investment_amount ? `LKR ${Number(viewDetail.investment_amount).toLocaleString("en-LK")}` : undefined}/>
                <Row label="Equity Offered" value={viewDetail.equity_percentage !== undefined
                  ? `${viewDetail.equity_percentage}%${viewDetail.equity_negotiable ? " (negotiable)" : ""}`
                  : undefined}/>
                <Row label="Intended Use of Investment" value={viewDetail.investment_use}/>
                <Row label="Estimated Unit Cost" value={viewDetail.estimated_unit_cost ? `LKR ${Number(viewDetail.estimated_unit_cost).toLocaleString("en-LK")}` : undefined}/>
                <Row label="Expected Selling Price" value={viewDetail.expected_selling_price ? `LKR ${Number(viewDetail.expected_selling_price).toLocaleString("en-LK")}` : undefined}/>
                <Row label="Gross Sales Revenue YTD" value={viewDetail.revenue_ytd ? `LKR ${Number(viewDetail.revenue_ytd).toLocaleString("en-LK")}` : undefined}/>
                <Row label="Previous Investment Received" value={viewDetail.previous_investment ? `LKR ${Number(viewDetail.previous_investment).toLocaleString("en-LK")}` : undefined}/>
                <Row label="Angel Directory Consent" value={viewDetail.investor_visibility_consent ? "Given" : "Not given"}/>
                <Row label="Accuracy Confirmation" value={viewDetail.registration_confirmations?.accuracy ? "Confirmed" : "Not confirmed"}/>
                <Row label="Terms & Privacy Confirmation" value={viewDetail.registration_confirmations?.terms_privacy ? "Confirmed" : "Not confirmed"}/>
                <Row label="Application Review Acknowledgement" value={viewDetail.registration_confirmations?.application_review_acknowledged ? "Confirmed" : "Not confirmed"}/>
                <Row label="NDA Signing" value={viewDetail.nda_status === "SIGNED" ? "Signed" : "Pending - separate TRACE onboarding process"}/>
              </>) : (<>
                <Row label="Full Name" value={viewDetail.full_name}/>
                <Row label="Organization" value={viewDetail.organization}/>
                <Row label="Designation" value={viewDetail.designation}/>
                <Row label="Phone" value={viewDetail.phone}/>
                <Row label="LinkedIn" value={viewDetail.linkedin_url}/>
                <Row label="Country / City" value={[viewDetail.city, viewDetail.country].filter(Boolean).join(", ") || viewDetail.location}/>
                <Row label="Short Bio" value={viewDetail.bio}/>
                <Row label="Industry Domains" value={[...(viewDetail.investment_domains || []), viewDetail.investment_domain_other && `Other: ${viewDetail.investment_domain_other}`].filter(Boolean).join(", ")}/>
                <Row label="Industries / Technologies" value={[...(viewDetail.preferred_sectors || []), viewDetail.preferred_sector_other && `Other: ${viewDetail.preferred_sector_other}`].filter(Boolean).join(", ")}/>
                <Row label="Investment Stages" value={[...(viewDetail.investment_stages || []), viewDetail.investment_stage_other && `Other: ${viewDetail.investment_stage_other}`].filter(Boolean).join(", ")}/>
                <Row label="Average Ticket Size" value={viewDetail.investment_ticket_size === "Other"
                  ? `Other - LKR ${Number(viewDetail.investment_ticket_size_other).toLocaleString("en-LK")}`
                  : viewDetail.investment_ticket_size}/>
                <Row label="Minimum per Deal" value={viewDetail.investment_range_min ? `LKR ${Number(viewDetail.investment_range_min).toLocaleString("en-LK")}` : undefined}/>
                <Row label="Maximum per Deal" value={viewDetail.investment_range_max ? `LKR ${Number(viewDetail.investment_range_max).toLocaleString("en-LK")}` : undefined}/>
                <Row label="Investment Capacity" value={viewDetail.investment_capacity ? `LKR ${Number(viewDetail.investment_capacity).toLocaleString("en-LK")}` : undefined}/>
                <Row label="Areas of Expertise" value={[...(viewDetail.areas_of_expertise || []), viewDetail.expertise_other && `Other: ${viewDetail.expertise_other}`].filter(Boolean).join(", ")}/>
                <Row label="Strategic Support" value={[...(viewDetail.strategic_contributions || []), viewDetail.strategic_support_other && `Other: ${viewDetail.strategic_support_other}`].filter(Boolean).join(", ")}/>
                <Row label="Previously Invested" value={viewDetail.has_prior_investment_experience === undefined
                  ? undefined
                  : viewDetail.has_prior_investment_experience ? "Yes" : "No"}/>
                <Row label="Previous Investment Experience" value={viewDetail.investment_experience}/>
                <Row label="Geographic Preferences" value={[...(viewDetail.geographic_interests || []), viewDetail.geographic_interest_other && `Other: ${viewDetail.geographic_interest_other}`].filter(Boolean).join(", ")}/>
                <Row label="Accuracy Confirmation" value={viewDetail.registration_confirmations?.accuracy ? "Confirmed" : "Not confirmed"}/>
                <Row label="Terms & Privacy Confirmation" value={viewDetail.registration_confirmations?.terms_privacy ? "Confirmed" : "Not confirmed"}/>
                <Row label="NDA Signing" value={viewDetail.nda_status === "SIGNED" ? "Signed" : "Pending - separate TRACE onboarding process"}/>
              </>)}
            <Row label="TRACE Request" value={viewUser.application_message}/>
            <Row label="Applicant Reply" value={viewUser.application_reply}/>
          </div>)}
      </Modal>

      <Modal open={Boolean(requestTarget)} onClose={() => setRequestTarget(null)} title="Request Additional Information" footer={<>
        <Button variant="secondary" onClick={() => setRequestTarget(null)}>Cancel</Button>
        <Button onClick={handleRequestInformation} loading={processing}>Send Request</Button>
      </>}>
        <Textarea label="What information is needed?" value={requestMessage} onChange={(event) => setRequestMessage(event.target.value)} />
      </Modal>

      <ConfirmDialog open={Boolean(confirmAction)} onClose={() => setConfirmAction(null)} onConfirm={handleConfirm} loading={processing} danger={confirmAction?.action === "reject"} title={confirmAction?.action === "approve" ? "Approve Application" : "Reject Application"} description={`Are you sure you want to ${confirmAction?.action} this application? The applicant will be notified by email.`} confirmLabel={confirmAction?.action === "approve" ? "Approve" : "Reject"}/>
    </div>);
};
const Row = ({ label, value }) => (<div className="grid grid-cols-3 gap-3 border-b border-slate-50 pb-2">
    <span className="text-slate-400">{label}</span>
    <span className="col-span-2 text-slate-700">{value || "—"}</span>
  </div>);
