import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Clock, ShieldAlert, ShieldCheck, ShieldX } from "lucide-react";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Textarea } from "@/components/Textarea";
import { PageLoader } from "@/components/Spinner";
import { useAuthStore } from "@/store/authStore";
import { getMyApplication, replyToApplication } from "@/api/auth";
import { getErrorMessage } from "@/lib/api";
const statusConfig = {
    PENDING: {
        icon: Clock,
        iconClass: "bg-warning-50 text-warning-700",
        badge: "🟡 Pending TRACE Review",
        title: "Application Status",
        message: "Your registration has been submitted successfully. TRACE will review your information and notify you once a decision has been made.",
    },
    APPROVED: {
        icon: ShieldCheck,
        iconClass: "bg-success-50 text-success-700",
        badge: "🟢 Approved",
        title: "Application Status",
        message: "Your TRACE Angel X account has been approved.",
    },
    REJECTED: {
        icon: ShieldX,
        iconClass: "bg-danger-50 text-danger-700",
        badge: "🔴 Application Rejected",
        title: "Application Status",
        message: "Your access to the TRACE Angel X platform has been disabled.",
    },
    SUSPENDED: {
        icon: ShieldAlert,
        iconClass: "bg-danger-50 text-danger-700",
        badge: "🔴 Account Suspended",
        title: "Application Status",
        message: "Your account has been suspended. Please contact TRACE for more information.",
    },
};
export const ApplicationStatus = () => {
    const { user, logout } = useAuthStore();
    const [application, setApplication] = useState(null);
    const [reply, setReply] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    useEffect(() => {
        getMyApplication()
            .then((response) => {
            setApplication(response.data);
            setReply(response.data.application_reply || "");
        })
            .catch((error) => toast.error(getErrorMessage(error, "Unable to load application details")))
            .finally(() => setLoading(false));
    }, []);
    const submitReply = async (event) => {
        event.preventDefault();
        setSaving(true);
        try {
            const response = await replyToApplication(reply);
            setApplication((current) => ({ ...current, application_reply: response.data.application_reply }));
            toast.success("Reply sent to TRACE");
        } catch (error) {
            toast.error(getErrorMessage(error, "Failed to send reply"));
        } finally {
            setSaving(false);
        }
    };
    const status = user?.account_status || "PENDING";
    const config = statusConfig[status];
    return (<Card className="w-full max-w-lg p-10 text-center">
      <div className={`mx-auto flex size-14 items-center justify-center rounded-full ${config.iconClass}`}>
        <config.icon className="size-7"/>
      </div>
      <p className="mt-5 text-sm font-medium text-slate-500">{config.badge}</p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">{config.title}</h1>
      <p className="mt-3 text-sm text-slate-500">{config.message}</p>
      {user?.email && <p className="mt-4 text-xs text-slate-400">Signed in as {user.email}</p>}
      {loading ? <div className="mt-6"><PageLoader /></div> : application?.application_message && (
        <div className="mt-6 space-y-4 rounded-lg border border-warning-200 bg-warning-50 p-4 text-left">
          <div>
            <p className="text-sm font-semibold text-warning-800">TRACE requested additional information</p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-warning-900">{application.application_message}</p>
          </div>
          {application.application_reply && <p className="text-xs text-slate-500">Your previous reply: {application.application_reply}</p>}
          <form onSubmit={submitReply} className="space-y-3">
            <Textarea label="Your reply" value={reply} onChange={(event) => setReply(event.target.value)} />
            <Button type="submit" loading={saving}>Send Reply</Button>
          </form>
        </div>
      )}
      <Button variant="secondary" fullWidth className="mt-6" onClick={logout}>
        Logout
      </Button>
    </Card>);
};
