import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { MessageCircleQuestion, Send, Share2, ShieldAlert } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Tabs } from "@/components/Tabs";
import { Table, Thead, Th, Tbody, Tr, Td } from "@/components/Table";
import { StatusBadge } from "@/components/Badge";
import { EmptyState } from "@/components/EmptyState";
import { PageLoader } from "@/components/Spinner";
import { Modal } from "@/components/Modal";
import { Textarea } from "@/components/Textarea";
import { Button } from "@/components/Button";
import { formatDateTime } from "@/lib/format";
import { getErrorMessage } from "@/lib/api";
import {
    getAllInquiries,
    getInquiry,
    rejectInquiryWithFeedback,
    respondToInquiry,
    shareInquiryWithInvestors,
} from "@/api/inquiries";
const tabs = [
    { label: "Pending", value: "PENDING" },
    { label: "In Progress", value: "IN_PROGRESS" },
    { label: "Shared with Angels", value: "SHARED_WITH_INVESTORS" },
    { label: "Responded", value: "RESPONDED" },
    { label: "Rejected", value: "REJECTED" },
    { label: "Closed", value: "CLOSED" },
];
export const AdminInquiries = () => {
    const [status, setStatus] = useState("PENDING");
    const [inquiries, setInquiries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [active, setActive] = useState(null);
    const [response, setResponse] = useState("");
    const [sending, setSending] = useState(false);
    const load = () => {
        setLoading(true);
        getAllInquiries(status)
            .then((res) => setInquiries(res.data))
            .finally(() => setLoading(false));
    };
    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [status]);
    const openInquiry = async (id) => {
        const res = await getInquiry(id);
        setActive(res.data);
    };
    const handleRespond = async (closeAfter = false) => {
        if (!active || !response.trim())
            return toast.error("Enter a response message first");
        setSending(true);
        try {
            await respondToInquiry(active._id, response.trim(), closeAfter ? "CLOSED" : "RESPONDED");
            toast.success("Response sent");
            setActive(null);
            setResponse("");
            load();
        }
        catch (err) {
            toast.error(getErrorMessage(err, "Failed to send response"));
        }
        finally {
            setSending(false);
        }
    };
    const handleShareWithAngels = async () => {
        if (!active)
            return;
        setSending(true);
        try {
            await shareInquiryWithInvestors(active._id);
            toast.success("Inquiry shared with all approved Angels");
            setActive(null);
            setResponse("");
            load();
        }
        catch (err) {
            toast.error(getErrorMessage(err, "Failed to share inquiry"));
        }
        finally {
            setSending(false);
        }
    };
    const handleRejectWithFeedback = async () => {
        if (!active || !response.trim())
            return toast.error("Enter training feedback explaining how the startup can improve this inquiry");
        setSending(true);
        try {
            await rejectInquiryWithFeedback(active._id, response.trim());
            toast.success("Inquiry rejected with training feedback");
            setActive(null);
            setResponse("");
            load();
        }
        catch (err) {
            toast.error(getErrorMessage(err, "Failed to reject inquiry"));
        }
        finally {
            setSending(false);
        }
    };
    return (<div>
      <PageHeader title="Inquiry Management" subtitle="Review member inquiries, share with Angels, or provide training feedback."/>

      <Tabs tabs={tabs} value={status} onChange={(v) => setStatus(v)}/>

      <div className="mt-6">
        {loading ? (<PageLoader />) : inquiries.length === 0 ? (<EmptyState icon={<MessageCircleQuestion className="size-6"/>} title="No inquiries in this category"/>) : (<Table>
            <Thead>
              <Th>Subject</Th>
              <Th>From</Th>
              <Th>Category</Th>
              <Th>Date</Th>
              <Th>Status</Th>
            </Thead>
            <Tbody>
              {inquiries.map((inq) => (<Tr key={inq._id} className="cursor-pointer" onClick={() => openInquiry(inq._id)}>
                  <Td className="max-w-[220px] truncate font-medium text-slate-800">{inq.subject}</Td>
                  <Td>{typeof inq.user === "string" ? inq.user : inq.user.email}</Td>
                  <Td>{inq.category?.replace(/_/g, " ") || "—"}</Td>
                  <Td>{formatDateTime(inq.createdAt)}</Td>
                  <Td>
                    <StatusBadge status={inq.status}/>
                  </Td>
                </Tr>))}
            </Tbody>
          </Table>)}
      </div>

      <Modal open={Boolean(active)} onClose={() => setActive(null)} title={active?.subject} size="lg">
        {active && (<div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <StatusBadge status={active.status}/>
              {active.shared_with_investors && (
                <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-800">
                  Shared with Angel Network
                </span>
              )}
            </div>
            <div className="rounded-lg bg-slate-50 p-4 text-sm whitespace-pre-wrap text-slate-700">{active.message}</div>

            {active.rejection_feedback && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
                <p className="text-xs font-bold uppercase tracking-wide text-amber-800">Training Feedback Sent</p>
                <p className="mt-1 whitespace-pre-wrap">{active.rejection_feedback}</p>
              </div>
            )}

            {active.responses?.length > 0 && (<div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">TRACE Response History</p>
                {active.responses.map((r, i) => (<div key={i} className="rounded-lg border border-slate-100 p-3 text-sm text-slate-600">
                    <p>{r.message}</p>
                    <p className="mt-1 text-xs text-slate-400">{formatDateTime(r.responded_at)}</p>
                  </div>))}
              </div>)}

            {active.investor_responses?.length > 0 && (<div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Angel Responses</p>
                {active.investor_responses.map((r, i) => (<div key={i} className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-sm text-slate-700">
                    <p className="text-xs font-bold text-emerald-900">{r.investor_name || "Angel Investor"}</p>
                    <p className="mt-1 whitespace-pre-wrap">{r.message}</p>
                    <p className="mt-1 text-xs text-emerald-700">{formatDateTime(r.responded_at)}</p>
                  </div>))}
              </div>)}

            <Textarea
              label="Response or Training Feedback"
              placeholder="Write a reply to the member, or provide constructive training feedback if rejecting..."
              value={response}
              onChange={(e) => setResponse(e.target.value)}
              rows={4}
            />

            <div className="flex flex-wrap justify-end gap-2.5 border-t border-slate-100 pt-4">
              {!active.shared_with_investors && (
                <Button variant="outline" onClick={handleShareWithAngels} loading={sending}>
                  <Share2 className="size-4"/> Share with All Angels
                </Button>
              )}
              <Button variant="danger" onClick={handleRejectWithFeedback} loading={sending}>
                <ShieldAlert className="size-4"/> Reject with Feedback
              </Button>
              <Button variant="secondary" onClick={() => handleRespond(true)} loading={sending}>
                Respond & Close
              </Button>
              <Button onClick={() => handleRespond(false)} loading={sending}>
                <Send className="size-4"/> Send Response
              </Button>
            </div>
          </div>)}
      </Modal>
    </div>);
};
