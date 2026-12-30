import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ClipboardCheck, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Table, Thead, Th, Tbody, Tr, Td } from "@/components/Table";
import { StatusBadge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { PageLoader } from "@/components/Spinner";
import { Modal } from "@/components/Modal";
import { Input } from "@/components/Input";
import { Textarea } from "@/components/Textarea";
import { Select } from "@/components/Select";
import { Checkbox } from "@/components/Checkbox";
import { formatDate } from "@/lib/format";
import { getErrorMessage } from "@/lib/api";
import { getStartupEvaluation, getStartupEvaluations, requestStartupInformation, saveStartupEvaluation } from "@/api/programme";

const statuses = [
    "APPLICATION_RECEIVED",
    "UNDER_REVIEW",
    "ADDITIONAL_INFORMATION_REQUIRED",
    "EVALUATION_COMPLETED",
    "SHORTLISTED",
    "ADDITIONAL_PITCH_INVITED",
    "PITCHING_SELECTED",
    "NOT_SELECTED",
];
const selectionStages = [
    ["ROUND_1", "Round 1"],
    ["ROUND_2", "Round 2"],
    ["MINI_PITCH", "Mini Pitch"],
    ["ANGEL_X_FINALIST", "Final Angel Pitch"],
];
const emptyScore = () => ({ criterion: "", score: 0, maximum: 5 });

export const AdminEvaluations = () => {
    const [evaluations, setEvaluations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState(null);
    const [status, setStatus] = useState("APPLICATION_RECEIVED");
    const [scores, setScores] = useState([]);
    const [selectedStages, setSelectedStages] = useState([]);
    const [comment, setComment] = useState("");
    const [decisionReason, setDecisionReason] = useState("");
    const [additionalMessage, setAdditionalMessage] = useState("");
    const [saving, setSaving] = useState(false);

    const load = () => getStartupEvaluations()
        .then((response) => setEvaluations(response.data || []))
        .catch((error) => toast.error(getErrorMessage(error, "Failed to load startup evaluations")));
    useEffect(() => {
        load().finally(() => setLoading(false));
    }, []);

    const openEvaluation = async (item) => {
        setSelected(item);
        setStatus(item.status || item.startup.evaluation_status || "APPLICATION_RECEIVED");
        setScores(item.scores || []);
        setSelectedStages(item.startup.selection_stages || []);
        setComment("");
        setDecisionReason(item.decision_reason || "");
        setAdditionalMessage("");
        try {
            const response = await getStartupEvaluation(item.startup._id);
            if (response.data) {
                setSelected((current) => ({ ...current, ...response.data }));
                setStatus(response.data.status || item.status);
                setScores(response.data.scores || []);
                setSelectedStages(response.data.startup?.selection_stages || item.startup.selection_stages || []);
                setDecisionReason(response.data.decision_reason || "");
            }
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to load evaluation details"));
        }
    };

    const handleSave = async () => {
        if (!selected) return;
        setSaving(true);
        try {
            await saveStartupEvaluation(selected.startup._id, {
                status,
                scores,
                selection_stages: selectedStages,
                comment,
                decision_reason: decisionReason,
            });
            toast.success("Evaluation saved");
            setSelected(null);
            load();
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to save evaluation"));
        } finally {
            setSaving(false);
        }
    };

    const handleInformationRequest = async () => {
        if (!selected || !additionalMessage.trim()) {
            toast.error("Enter the information needed from the startup");
            return;
        }
        setSaving(true);
        try {
            await requestStartupInformation(selected.startup._id, additionalMessage);
            toast.success("Additional information request sent");
            setSelected(null);
            load();
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to request information"));
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <PageLoader />;
    return <div>
      <PageHeader title="Startup Evaluations" subtitle="Review applications, record scoring, and update evaluation decisions."/>
      {evaluations.length === 0 ? <EmptyState icon={<ClipboardCheck className="size-6"/>} title="No startup applications to evaluate"/> : (
        <Table>
          <Thead><Th>Startup</Th><Th>Industry</Th><Th>Submitted</Th><Th>Status</Th><Th>Action</Th></Thead>
          <Tbody>{evaluations.map((item) => <Tr key={item.startup._id}>
            <Td className="font-medium text-slate-800">{item.startup.startup_name}</Td>
            <Td>{item.startup.industry || "—"}</Td>
            <Td>{formatDate(item.startup.createdAt)}</Td>
            <Td><StatusBadge status={item.status || item.startup.evaluation_status}/></Td>
            <Td><Button variant="secondary" onClick={() => openEvaluation(item)}>Review</Button></Td>
          </Tr>)}</Tbody>
        </Table>
      )}
      <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={`Evaluate ${selected?.startup.startup_name || "Startup"}`} footer={<>
        <Button variant="secondary" onClick={() => setSelected(null)}>Cancel</Button>
        <Button onClick={handleSave} loading={saving}>Save Evaluation</Button>
      </>}>
        {selected && <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
          <Select label="Evaluation Status" value={status} onChange={(event) => setStatus(event.target.value)} options={statuses.map((value) => ({ value, label: value.replace(/_/g, " ") }))}/>
          <fieldset className="space-y-2 rounded-lg border border-slate-200 p-3">
            <legend className="px-1 text-sm font-semibold text-slate-800">Angel X Selection Stages</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {selectionStages.map(([value, label]) => <Checkbox
                key={value}
                label={label}
                checked={selectedStages.includes(value)}
                onChange={(event) => setSelectedStages((current) => event.target.checked
                  ? [...new Set([...current, value])]
                  : current.filter((stage) => stage !== value))}
              />)}
            </div>
          </fieldset>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800">Scoring Criteria</h3>
              <Button type="button" variant="secondary" onClick={() => setScores((current) => [...current, emptyScore()])}><Plus className="size-4"/> Add criterion</Button>
            </div>
            {scores.map((score, index) => <div key={`${index}-${score.criterion}`} className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-[1fr_90px_90px_auto]">
              <Input label="Criterion" value={score.criterion} onChange={(event) => setScores((current) => current.map((item, i) => i === index ? { ...item, criterion: event.target.value } : item))}/>
              <Input label="Score" type="number" min="0" max={score.maximum} value={score.score} onChange={(event) => setScores((current) => current.map((item, i) => i === index ? { ...item, score: Number(event.target.value) } : item))}/>
              <Input label="Maximum" type="number" min="1" value={score.maximum} onChange={(event) => setScores((current) => current.map((item, i) => i === index ? { ...item, maximum: Number(event.target.value) } : item))}/>
              <button type="button" aria-label="Remove scoring criterion" className="mt-6 text-slate-400 hover:text-danger-600" onClick={() => setScores((current) => current.filter((_, i) => i !== index))}><Trash2 className="size-4"/></button>
            </div>)}
          </div>
          <Textarea label="Internal Comment" value={comment} onChange={(event) => setComment(event.target.value)}/>
          <Textarea label="Decision Reason" value={decisionReason} onChange={(event) => setDecisionReason(event.target.value)}/>
          {selected.applicant_message && <div className="rounded-lg bg-slate-50 p-3 text-sm">
            <p className="font-semibold text-slate-700">Last information request</p>
            <p className="mt-1 whitespace-pre-wrap text-slate-600">{selected.applicant_message}</p>
            {selected.applicant_reply && <p className="mt-2 whitespace-pre-wrap text-slate-600">Applicant reply: {selected.applicant_reply}</p>}
          </div>}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <h3 className="text-sm font-semibold text-slate-800">Request Additional Information</h3>
            <Textarea label="Message to startup" value={additionalMessage} onChange={(event) => setAdditionalMessage(event.target.value)}/>
            <Button type="button" variant="secondary" onClick={handleInformationRequest} loading={saving}>Send Information Request</Button>
          </div>
        </div>}
      </Modal>
    </div>;
};
