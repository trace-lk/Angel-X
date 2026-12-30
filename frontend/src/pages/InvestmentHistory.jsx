import { useFetch } from "@/hooks/useFetch";
import { Link } from "react-router-dom";
import { History } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/Card";
import { Table, Thead, Th, Tbody, Tr, Td } from "@/components/Table";
import { StatusBadge } from "@/components/Badge";
import { EmptyState } from "@/components/EmptyState";
import { PageLoader } from "@/components/Spinner";
import { formatCurrency, formatDate } from "@/lib/format";
import { getMyInvestments } from "@/api/investments";
export const InvestmentHistory = () => {
    const { data, loading, error } = useFetch(getMyInvestments);
    if (loading) return <PageLoader />;
    if (error) return <p role="alert">{error}</p>;
    const investments = data.data;
    const total = investments.length;
    const active = investments.filter((i) => ["COMMITTED", "PARTIALLY_INVESTED"].includes(i.investment_status) || i.investment_stage === "ACTIVE").length;
    const completed = investments.filter((i) => i.investment_status === "COMPLETED" || i.investment_stage === "COMPLETED").length;
    return (<div>
      <PageHeader title="My Investment History" subtitle="A record of your investment activity through TRACE Angel X." action={<Link to="/investor#inquiries" className="text-sm font-semibold text-primary-700 hover:underline">Ask about an investment</Link>}/>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Investments" value={total}/>
        <StatCard label="Active Investments" value={active}/>
        <StatCard label="Completed Investments" value={completed}/>
      </div>

      {investments.length === 0 ? (<EmptyState icon={<History className="size-6"/>} title="No investment history yet" description="Your investments will appear here when TRACE records them."/>) : (<Table>
          <Thead>
            <Th>Startup</Th>
            <Th>Investment Date</Th>
            <Th>Round</Th>
            <Th>Amount Invested</Th>
            <Th>Status</Th>
          </Thead>
          <Tbody>
            {investments.map((inv) => (<Tr key={inv._id}>
                <Td>{typeof inv.startup === "string" ? inv.startup : inv.startup?.startup_name || "—"}</Td>
                <Td>{formatDate(inv.investment_date)}</Td>
                <Td>{inv.round_stage || inv.investment_stage}</Td>
                <Td>{formatCurrency(inv.amount_invested || inv.amount, inv.currency || "LKR")}</Td>
                <Td>
                  <StatusBadge status={inv.investment_status || inv.investment_stage}/>
                </Td>
              </Tr>))}
          </Tbody>
        </Table>)}
    </div>);
};
