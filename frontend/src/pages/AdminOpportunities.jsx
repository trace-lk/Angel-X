import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Handshake } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Table, Thead, Th, Tbody, Tr, Td } from "@/components/Table";
import { StatusBadge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { PageLoader } from "@/components/Spinner";
import { Modal } from "@/components/Modal";
import { Select } from "@/components/Select";
import { Input } from "@/components/Input";
import { Textarea } from "@/components/Textarea";
import { formatDate, formatDateTime } from "@/lib/format";
import { getErrorMessage } from "@/lib/api";
import { addOpportunityUpdate, getAllOpportunities } from "@/api/opportunities";

const statuses = [
    "INTEREST_EXPRESSED", "INTRODUCTION_REQUESTED", "INTRODUCTION_COMPLETED",
    "INITIAL_DISCUSSION", "DUE_DILIGENCE", "NEGOTIATION",
    "INVESTMENT_CONFIRMED", "INVESTMENT_COMPLETED", "NOT_PROCEEDING",
];
const initialForm = { status: "", meeting_date: "", discussion_status: "", summary: "", next_steps: "", follow_up_date: "" };

export const AdminOpportunities = () => {
    const [opportunities, setOpportunities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState(null);
    const [form, setForm] = useState(initialForm);
    const [saving, setSaving] = useState(false);
    const load = () => getAllOpportunities()
        .then((response) => setOpportunities(response.data || []))
        .catch((error) => toast.error(getErrorMessage(error, "Failed to load investment pipeline")));
    useEffect(() => {
        load().finally(() => setLoading(false));
    }, []);
    const open = (opportunity) => {
        setSelected(opportunity);
        setForm({ ...initialForm, status: opportunity.status });
    };
    const save = async (event) => {
        event.preventDefault();
        if (!selected) return;
        setSaving(true);
        try {
            await addOpportunityUpdate(selected._id, form);
            toast.success("Pipeline update saved");
            setSelected(null);
            load();
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to update pipeline"));
        } finally {
            setSaving(false);
        }
    };
    if (loading) return <PageLoader />;
    return <div>
      <PageHeader title="Investment Pipeline" subtitle="Manage TRACE-reviewed introductions and discussion progress."/>
      {opportunities.length === 0 ? <EmptyState icon={<Handshake className="size-6"/>} title="No investment opportunities"/> : (
        <Table>
          <Thead><Th>Startup</Th><Th>Angel</Th><Th>Source</Th><Th>Status</Th><Th>Updated</Th><Th>Action</Th></Thead>
          <Tbody>{opportunities.map((opportunity) => <Tr key={opportunity._id}>
            <Td>{opportunity.startup?.startup_name || "—"}</Td>
            <Td>{opportunity.investor?.full_name || "—"}</Td>
            <Td>{opportunity.connection?.source?.replace(/_/g, " ") || "—"}</Td>
            <Td><StatusBadge status={opportunity.status}/></Td>
            <Td>{formatDate(opportunity.updatedAt)}</Td>
            <Td><Button variant="secondary" onClick={() => open(opportunity)}>Manage</Button></Td>
          </Tr>)}</Tbody>
        </Table>
      )}
      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title="Manage Opportunity" size="lg">
        {selected && <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-800">Discussion History</h3>
            {selected.progress_updates.length === 0 && <p className="text-sm text-slate-500">No updates recorded.</p>}
            {selected.progress_updates.map((update, index) => <div key={`${update.created_at}-${index}`} className="rounded-lg border border-slate-200 p-3">
              <p className="text-xs text-slate-400">{formatDateTime(update.created_at)}</p>
              {update.discussion_status && <p className="mt-1 text-sm font-medium">{update.discussion_status}</p>}
              {update.summary && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{update.summary}</p>}
              {update.notes && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-500">Internal notes: {update.notes}</p>}
            </div>)}
          </div>
          <form onSubmit={save} className="space-y-4 border-t border-slate-100 pt-4">
            <Select label="Pipeline Status" value={form.status} onChange={(event) => setForm((current) => ({ ...current, status: event.target.value }))} options={statuses.map((status) => ({ value: status, label: status.replace(/_/g, " ") }))}/>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Meeting Date" type="date" value={form.meeting_date} onChange={(event) => setForm((current) => ({ ...current, meeting_date: event.target.value }))}/>
              <Input label="Discussion Status" value={form.discussion_status} onChange={(event) => setForm((current) => ({ ...current, discussion_status: event.target.value }))}/>
              <Input label="Follow-up Date" type="date" value={form.follow_up_date} onChange={(event) => setForm((current) => ({ ...current, follow_up_date: event.target.value }))}/>
            </div>
            <Textarea label="Summary" value={form.summary} onChange={(event) => setForm((current) => ({ ...current, summary: event.target.value }))}/>
            <Textarea label="Next Steps" value={form.next_steps} onChange={(event) => setForm((current) => ({ ...current, next_steps: event.target.value }))}/>
            <Textarea label="Internal Notes" value={form.notes || ""} onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}/>
            <div className="flex justify-end"><Button type="submit" loading={saving}>Save Progress</Button></div>
          </form>
        </div>}
      </Modal>
    </div>;
};
