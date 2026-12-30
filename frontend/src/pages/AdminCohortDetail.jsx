import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft, Plus } from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { StatusBadge } from "@/components/Badge";
import { Select } from "@/components/Select";
import { Button } from "@/components/Button";
import { PageLoader } from "@/components/Spinner";
import { formatDate } from "@/lib/format";
import { getErrorMessage } from "@/lib/api";
import { addInvestorToCohort, addStartupToCohort, getAdminCohortById } from "@/api/cohorts";
import { getAllStartups } from "@/api/startups";
import { getAllInvestors } from "@/api/investors";
import { getEvents } from "@/api/events";
export const AdminCohortDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [cohort, setCohort] = useState(null);
    const [allStartups, setAllStartups] = useState([]);
    const [allInvestors, setAllInvestors] = useState([]);
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedStartup, setSelectedStartup] = useState("");
    const [selectedInvestor, setSelectedInvestor] = useState("");
    const [busy, setBusy] = useState(false);
    const load = () => {
        if (!id)
            return;
        setLoading(true);
        Promise.all([getAdminCohortById(id), getAllStartups(), getAllInvestors(), getEvents()])
            .then(([cohortRes, startupsRes, investorsRes, eventsRes]) => {
            setCohort(cohortRes.data);
            setAllStartups(startupsRes.data);
            setAllInvestors(investorsRes.data);
            setEvents(eventsRes.data.filter((e) => (typeof e.cohort === "string" ? e.cohort : e.cohort?._id) === id));
        })
            .finally(() => setLoading(false));
    };
    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id]);
    if (loading)
        return <PageLoader />;
    if (!cohort)
        return <p className="text-sm text-slate-500">Cohort not found.</p>;
    const cohortStartups = cohort.startups;
    const cohortInvestors = cohort.investors;
    const availableStartups = allStartups.filter((s) => !cohortStartups.some((cs) => cs._id === s._id));
    const availableInvestors = allInvestors.filter((i) => !cohortInvestors.some((ci) => ci._id === i._id));
    const handleAddStartup = async () => {
        if (!selectedStartup || !id)
            return;
        setBusy(true);
        try {
            await addStartupToCohort(id, selectedStartup);
            toast.success("Startup added to cohort");
            setSelectedStartup("");
            load();
        }
        catch (err) {
            toast.error(getErrorMessage(err, "Failed to add startup"));
        }
        finally {
            setBusy(false);
        }
    };
    const handleAddInvestor = async () => {
        if (!selectedInvestor || !id)
            return;
        setBusy(true);
        try {
            await addInvestorToCohort(id, selectedInvestor);
            toast.success("Angel added to cohort");
            setSelectedInvestor("");
            load();
        }
        catch (err) {
            toast.error(getErrorMessage(err, "Failed to add Angel"));
        }
        finally {
            setBusy(false);
        }
    };
    return (<div>
      <button onClick={() => navigate("/admin/cohorts")} className="mb-4 flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4"/> Back to Cohorts
      </button>

      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">TRACE Angel X – {cohort.cohort_name}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {formatDate(cohort.start_date, "d MMM yyyy")} – {formatDate(cohort.end_date, "d MMM yyyy")}
          </p>
        </div>
        <StatusBadge status={cohort.status}/>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Participating Startups" subtitle={`${cohortStartups.length} startups`}/>
          <CardBody className="space-y-3">
            <div className="flex gap-2">
              <Select value={selectedStartup} onChange={(e) => setSelectedStartup(e.target.value)} placeholder="Select a startup to add" options={availableStartups.map((s) => ({ label: s.startup_name, value: s._id }))}/>
              <Button onClick={handleAddStartup} disabled={!selectedStartup} loading={busy}>
                <Plus className="size-4"/>
              </Button>
            </div>
            {cohortStartups.length === 0 ? (<p className="text-sm text-slate-400">No startups added yet.</p>) : (cohortStartups.map((s) => (<div key={s._id} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm">
                  <span className="font-medium text-slate-800">{s.startup_name}</span>
                  <span className="text-xs text-slate-400">{s.industry}</span>
                </div>)))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Angel Network" subtitle={`${cohortInvestors.length} Angels`}/>
          <CardBody className="space-y-3">
            <div className="flex gap-2">
              <Select value={selectedInvestor} onChange={(e) => setSelectedInvestor(e.target.value)} placeholder="Select an Angel to add" options={availableInvestors.map((i) => ({ label: i.full_name, value: i._id }))}/>
              <Button onClick={handleAddInvestor} disabled={!selectedInvestor} loading={busy}>
                <Plus className="size-4"/>
              </Button>
            </div>
            {cohortInvestors.length === 0 ? (<p className="text-sm text-slate-400">No Angels added yet.</p>) : (cohortInvestors.map((inv) => (<div key={inv._id} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm">
                  <span className="font-medium text-slate-800">{inv.full_name}</span>
                  <span className="text-xs text-slate-400">{inv.organization}</span>
                </div>)))}
          </CardBody>
        </Card>
      </div>

      <div className="mt-6">
        <Card>
          <CardHeader title="Sessions" subtitle={`${events.length} events linked to this cohort`}/>
          <CardBody className="space-y-2">
            {events.length === 0 ? (<p className="text-sm text-slate-400">No sessions scheduled for this cohort yet.</p>) : (events.map((e) => (<div key={e._id} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm">
                  <span className="font-medium text-slate-800">{e.event_name}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-400">{formatDate(e.event_date)}</span>
                    <StatusBadge status={e.status}/>
                  </div>
                </div>)))}
          </CardBody>
        </Card>
      </div>
    </div>);
};
