import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ClipboardCheck } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { StatusBadge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Spinner } from "@/components/Spinner";
import { Textarea } from "@/components/Textarea";
import { formatDate } from "@/lib/format";
import { getErrorMessage } from "@/lib/api";
import { getMyEvaluationStatus, replyToEvaluation } from "@/api/programme";

export const StartupEvaluationStatus = ({ className, headerClassName }) => {
    const [evaluation, setEvaluation] = useState(null);
    const [reply, setReply] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    useEffect(() => {
        getMyEvaluationStatus()
            .then((response) => {
                setEvaluation(response.data);
                setReply(response.data?.applicant_reply || "");
            })
            .catch((error) => toast.error(getErrorMessage(error, "Failed to load evaluation status")))
            .finally(() => setLoading(false));
    }, []);
    const handleReply = async (event) => {
        event.preventDefault();
        setSaving(true);
        try {
            const response = await replyToEvaluation(reply);
            setEvaluation(response.data);
            toast.success("Reply sent to TRACE");
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to send reply"));
        } finally {
            setSaving(false);
        }
    };
    if (loading) return <Spinner />;
    return <Card className={className}>
        <CardHeader className={headerClassName} title={<span className="flex items-center gap-2 text-lg font-bold"><ClipboardCheck className="size-5 text-primary-600"/>Application Evaluation</span>} action={evaluation?.status && <StatusBadge status={evaluation.status}/>}/>
        {!evaluation ? <CardBody>Evaluation details are unavailable.</CardBody> : <CardBody className="space-y-3">
          {evaluation.updatedAt && <p className="text-xs text-slate-500">Last updated {formatDate(evaluation.updatedAt)}</p>}
          {evaluation.decision_reason && <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Decision Reason</p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{evaluation.decision_reason}</p>
          </div>}
          {evaluation.applicant_message && <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm font-semibold text-amber-800">Additional Information Requested</p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-amber-900">{evaluation.applicant_message}</p>
            {evaluation.applicant_reply && <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">Your reply: {evaluation.applicant_reply}</p>}
          </div>}
          {evaluation.status === "ADDITIONAL_INFORMATION_REQUIRED" && <form onSubmit={handleReply} className="space-y-3">
            <Textarea id="evaluation-reply" required label="Your reply to TRACE" value={reply} onChange={(event) => setReply(event.target.value)}/>
            <Button type="submit" disabled={!reply.trim()} loading={saving}><ClipboardCheck className="size-4"/> Send Reply</Button>
          </form>}
          {evaluation.status !== "ADDITIONAL_INFORMATION_REQUIRED" && !evaluation.applicant_message && <p className="text-sm text-slate-500">There are no pending information requests.</p>}
        </CardBody>}
      </Card>;
};
