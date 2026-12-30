import { useEffect, useState } from "react";
import { Building2, CalendarDays, ClipboardCheck, Handshake, Layers, MessageCircleQuestion, Users, } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/Card";
import { PageLoader } from "@/components/Spinner";
import { getDashboardStats } from "@/api/admin";
import { getErrorMessage } from "@/lib/api";
export const AdminDashboard = () => {
    const [stats, setStats] = useState(null);
    const [error, setError] = useState("");
    useEffect(() => {
        let active = true;
        getDashboardStats()
            .then((res) => { if (active) setStats(res.data); })
            .catch((err) => { if (active) setError(getErrorMessage(err, "Failed to load dashboard")); });
        return () => { active = false; };
    }, []);
    if (error) return <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p>;
    if (!stats)
        return <PageLoader />;
    return (<div>
      <PageHeader title="TRACE Admin Dashboard" subtitle="An overview of the entire Angel X ecosystem."/>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Startups" value={stats.totalStartups} icon={<Building2 className="size-5"/>}/>
        <StatCard label="Total Angels" value={stats.totalInvestors} icon={<Users className="size-5"/>}/>
        <StatCard label="Pending Applications" value={stats.pendingApplications} icon={<ClipboardCheck className="size-5"/>}/>
        <StatCard label="Active Cohort" value={stats.activeCohort?.cohort_name || "None"} icon={<Layers className="size-5"/>}/>
        <StatCard label="2026 Round 1 Selected" value={stats.roundOneSelected} icon={<ClipboardCheck className="size-5"/>}/>
        <StatCard label="2026 Round 2 Selected" value={stats.roundTwoSelected} icon={<ClipboardCheck className="size-5"/>}/>
        <StatCard label="2026 Mini Pitch Participants" value={stats.miniPitchParticipants} icon={<Layers className="size-5"/>}/>
        <StatCard label="2026 Final Angel Pitch Finalists" value={stats.finalInvestorPitchParticipants} icon={<Handshake className="size-5"/>}/>
        <StatCard label="Upcoming Events" value={stats.upcomingEvents} icon={<CalendarDays className="size-5"/>}/>
        <StatCard label="Pending Inquiries" value={stats.pendingInquiries} icon={<MessageCircleQuestion className="size-5"/>}/>
        <StatCard label="Pending Connection Requests" value={stats.pendingConnections} icon={<Handshake className="size-5"/>}/>
      </div>
    </div>);
};
