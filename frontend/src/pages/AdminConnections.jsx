import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Check, Handshake, X } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Table, Thead, Th, Tbody, Tr, Td } from "@/components/Table";
import { StatusBadge } from "@/components/Badge";
import { Select } from "@/components/Select";
import { EmptyState } from "@/components/EmptyState";
import { PageLoader } from "@/components/Spinner";
import { formatDate } from "@/lib/format";
import { getErrorMessage } from "@/lib/api";
import { approveConnection, getAllConnections, rejectConnection } from "@/api/connections";
export const AdminConnections = () => {
    const [connections, setConnections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState("");
    const [processingId, setProcessingId] = useState(null);
    const load = () => {
        setLoading(true);
        getAllConnections(statusFilter || undefined)
            .then((res) => setConnections(res.data))
            .finally(() => setLoading(false));
    };
    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [statusFilter]);
    const handleAction = async (id, action) => {
        setProcessingId(id);
        try {
            const response = action === "approve"
                ? await approveConnection(id)
                : await rejectConnection(id);
            if (action === "reject" && response.email_sent === false) {
                toast.error("Request rejected, but the email could not be sent. Check SMTP and contact the requester manually.");
            } else {
                toast.success(action === "reject" ? "Request rejected and requester notified by email" : "Request approved");
            }
            load();
        }
        catch (err) {
            toast.error(getErrorMessage(err, "Action failed"));
        }
        finally {
            setProcessingId(null);
        }
    };
    return (<div>
      <PageHeader title="Connection Requests" subtitle="Check the requester’s NDA status for Angel requests before approving. Startup-to-startup requests do not require an NDA."/>

      <div className="mb-6 max-w-xs">
        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} placeholder="All statuses" options={[
            { label: "Under TRACE Review", value: "UNDER_REVIEW" },
            { label: "Startup Consent Pending", value: "STARTUP_CONSENT_PENDING" },
            { label: "Pending", value: "PENDING" },
            { label: "Accepted", value: "ACCEPTED" },
            { label: "Rejected", value: "REJECTED" },
        ]}/>
      </div>

      {loading ? (<PageLoader />) : connections.length === 0 ? (<EmptyState icon={<Handshake className="size-6"/>} title="No connection requests found"/>) : (<Table>
          <Thead>
            <Th>Requester</Th>
            <Th>Requester NDA</Th>
            <Th>Target Startup</Th>
            <Th>Startup Contact</Th>
            <Th>Reason</Th>
            <Th>Date</Th>
            <Th>Status</Th>
            <Th>Angel Contact Request</Th>
            <Th>Actions</Th>
          </Thead>
          <Tbody>
            {connections.map((c) => (<Tr key={c._id}>
                <Td>
                  {c.requester.email} <span className="text-xs text-slate-400">({c.requester.role})</span>
                </Td>
                <Td>
                  <span className={c.requester.role !== "INVESTOR" || c.requester_nda_status === "SIGNED" ? "font-medium text-success-700" : "font-medium text-warning-700"}>
                    {c.requester.role !== "INVESTOR" ? "Not required" : c.requester_nda_status === "SIGNED" ? "Signed" : "Not signed"}
                  </span>
                </Td>
                <Td>
                  {c.cohort_application ? (
                    <div>
                      <p className="font-medium text-slate-800">{c.cohort_application.business_name}</p>
                      <p className="text-xs text-slate-400">Angel X Cohort {c.cohort_application.cohort_year} - no website account</p>
                    </div>
                  ) : c.target ? (
                    <>{c.target_startup_name || c.target.email} <span className="text-xs text-slate-400">({c.target.role})</span></>
                  ) : "—"}
                </Td>
                <Td>
                  {c.cohort_application ? (
                    <div className="space-y-1 text-xs text-slate-600">
                      <p>{c.cohort_application.contact_email || c.cohort_application.submission_email || "No email provided"}</p>
                      <p>{c.cohort_application.phone || "No phone provided"}</p>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">Registered startup profile</span>
                  )}
                </Td>
                <Td className="max-w-[200px] truncate">{c.reason}</Td>
                <Td>{formatDate(c.createdAt)}</Td>
                <Td>
                  <StatusBadge status={c.status}/>
                </Td>
                <Td>{c.contact_requested_at ? `Requested ${formatDate(c.contact_requested_at)}` : "—"}</Td>
                <Td>
                  {["UNDER_REVIEW", "PENDING", "INTEREST_EXPRESSED"].includes(c.status) ? (<div className="flex gap-2">
                      <button onClick={() => handleAction(c._id, "approve")} disabled={processingId === c._id || (c.requester.role === "INVESTOR" && c.requester_nda_status !== "SIGNED")} title={c.requester.role === "INVESTOR" && c.requester_nda_status !== "SIGNED" ? "The Angel must sign the NDA before approval" : "Approve request"} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-success-700 hover:bg-success-50 disabled:opacity-50">
                        <Check className="size-3.5"/> Approve
                      </button>
                      <button onClick={() => handleAction(c._id, "reject")} disabled={processingId === c._id} className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-danger-600 hover:bg-danger-50 disabled:opacity-50">
                        <X className="size-3.5"/> {c.requester.role === "INVESTOR" && c.requester_nda_status !== "SIGNED" ? "Reject & Email" : "Reject"}
                      </button>
                    </div>) : (<span className="text-xs text-slate-400">Reviewed</span>)}
                </Td>
              </Tr>))}
          </Tbody>
        </Table>)}
    </div>);
};
