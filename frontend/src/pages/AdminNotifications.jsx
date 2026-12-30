import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Send } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Select } from "@/components/Select";
import { Input } from "@/components/Input";
import { Textarea } from "@/components/Textarea";
import { Button } from "@/components/Button";
import { getErrorMessage } from "@/lib/api";
import { sendBroadcastNotification } from "@/api/notifications";
import { getAllStartups } from "@/api/startups";
import { getAllInvestors } from "@/api/investors";
import { getAdminCohorts } from "@/api/cohorts";
import { getEvents } from "@/api/events";
const targetOptions = [
    { label: "All Startups", value: "ALL_STARTUPS" },
    { label: "All Investors", value: "ALL_INVESTORS" },
    { label: "Specific Cohort", value: "COHORT" },
    { label: "Specific Startup", value: "STARTUP" },
    { label: "Specific Investor", value: "INVESTOR" },
    { label: "Event Participants", value: "EVENT" },
];
export const AdminNotifications = () => {
    const [targetType, setTargetType] = useState("ALL_STARTUPS");
    const [targetId, setTargetId] = useState("");
    const [title, setTitle] = useState("");
    const [message, setMessage] = useState("");
    const [sending, setSending] = useState(false);
    const [startups, setStartups] = useState([]);
    const [investors, setInvestors] = useState([]);
    const [cohorts, setCohorts] = useState([]);
    const [events, setEvents] = useState([]);
    useEffect(() => {
        getAllStartups().then((res) => setStartups(res.data));
        getAllInvestors().then((res) => setInvestors(res.data));
        getAdminCohorts().then((res) => setCohorts(res.data));
        getEvents().then((res) => setEvents(res.data));
    }, []);
    const needsTarget = ["COHORT", "STARTUP", "INVESTOR", "EVENT"].includes(targetType);
    const targetChoices = {
        COHORT: cohorts.map((c) => ({ label: `${c.cohort_name} (${c.year})`, value: c._id })),
        STARTUP: startups.map((s) => ({ label: s.startup_name, value: s._id })),
        INVESTOR: investors.map((i) => ({ label: i.full_name, value: i._id })),
        EVENT: events.map((e) => ({ label: e.event_name, value: e._id })),
    }[targetType];
    const handleSend = async () => {
        if (!title || !message) {
            toast.error("Title and message are required");
            return;
        }
        if (needsTarget && !targetId) {
            toast.error("Please select a target recipient");
            return;
        }
        setSending(true);
        try {
            const res = await sendBroadcastNotification({ target_type: targetType, target_id: targetId || undefined, title, message });
            toast.success(res.message || "Notification sent");
            setTitle("");
            setMessage("");
            setTargetId("");
        }
        catch (err) {
            toast.error(getErrorMessage(err, "Failed to send notification"));
        }
        finally {
            setSending(false);
        }
    };
    return (<div>
      <PageHeader title="Send Notifications" subtitle="Broadcast updates to members across the platform."/>

      <Card className="max-w-2xl">
        <CardHeader title="Compose Notification"/>
        <CardBody className="space-y-4">
          <Select label="Send To" value={targetType} onChange={(e) => {
            setTargetType(e.target.value);
            setTargetId("");
        }} options={targetOptions}/>
          {needsTarget && (<Select label="Select Recipient" value={targetId} onChange={(e) => setTargetId(e.target.value)} options={targetChoices || []} placeholder="Choose one"/>)}
          <Input label="Title" required value={title} onChange={(e) => setTitle(e.target.value)}/>
          <Textarea label="Message" required value={message} onChange={(e) => setMessage(e.target.value)} rows={4}/>
          <Button onClick={handleSend} loading={sending}>
            <Send className="size-4"/> Send Notification
          </Button>
        </CardBody>
      </Card>
    </div>);
};
