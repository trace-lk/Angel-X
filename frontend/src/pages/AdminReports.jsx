import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardBody, CardHeader, StatCard } from "@/components/Card";
import { PageLoader } from "@/components/Spinner";
import { formatCurrency } from "@/lib/format";
import { getReports } from "@/api/admin";
import { getErrorMessage } from "@/lib/api";
const PRIMARY = "#663485";
const ACCENT = "#e8873f";
export const AdminReports = () => {
    const [stats, setStats] = useState(null);
    const [error, setError] = useState("");
    useEffect(() => {
        let active = true;
        getReports()
            .then((res) => { if (active) setStats(res.data); })
            .catch((err) => { if (active) setError(getErrorMessage(err, "Failed to load reports")); });
        return () => { active = false; };
    }, []);
    if (error) return <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p>;
    if (!stats)
        return <PageLoader />;
    const memberData = [
        { name: "Startups", registered: stats.registeredStartups, approved: stats.approvedStartups },
        { name: "Angels", registered: stats.registeredInvestors, approved: stats.approvedInvestors },
    ];
    const investmentData = [
        { name: "In Discussion", value: stats.investmentDiscussions },
        { name: "Completed / Active", value: stats.completedInvestments },
    ];
    return (<div>
      <PageHeader title="Reports" subtitle="Program-wide metrics across the Angel X ecosystem."/>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Registered Startups" value={stats.registeredStartups} hint={`${stats.approvedStartups} approved`}/>
        <StatCard label="Registered Angels" value={stats.registeredInvestors} hint={`${stats.approvedInvestors} approved`}/>
        <StatCard label="Active Cohorts" value={stats.activeCohorts}/>
        <StatCard label="Total Events" value={stats.totalEvents}/>
        <StatCard label="Investment Discussions" value={stats.investmentDiscussions}/>
        <StatCard label="Active / Completed Investments" value={stats.completedInvestments}/>
        <StatCard label="Amount Actually Invested (LKR)" value={formatCurrency(stats.totalInvestmentAmountLKR, "LKR")}/>
        <StatCard label="Amount Actually Invested (USD)" value={formatCurrency(stats.totalInvestmentAmountUSD, "USD")}/>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Registered vs Approved"/>
          <CardBody className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={memberData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eef2f7"/>
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false}/>
                <YAxis tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false}/>
                <Tooltip cursor={{ fill: "#f8fafc" }}/>
                <Bar dataKey="registered" name="Registered" fill={ACCENT} radius={[6, 6, 0, 0]}/>
                <Bar dataKey="approved" name="Approved" fill={PRIMARY} radius={[6, 6, 0, 0]}/>
              </BarChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Investment Pipeline"/>
          <CardBody className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={investmentData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={2}>
                  {investmentData.map((_, i) => (<Cell key={i} fill={i === 0 ? ACCENT : PRIMARY}/>))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardBody>
        </Card>
      </div>
    </div>);
};
