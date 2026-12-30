import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { Layers, Plus } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardBody } from "@/components/Card";
import { StatusBadge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { Textarea } from "@/components/Textarea";
import { Select } from "@/components/Select";
import { Modal } from "@/components/Modal";
import { EmptyState } from "@/components/EmptyState";
import { PageLoader } from "@/components/Spinner";
import { formatDate } from "@/lib/format";
import { getErrorMessage } from "@/lib/api";
import { createCohort, getAdminCohorts } from "@/api/cohorts";
const emptyForm = {
    cohort_name: "",
    year: new Date().getFullYear() + 1,
    description: "",
    start_date: "",
    end_date: "",
    status: "UPCOMING",
};
export const AdminCohorts = () => {
    const [cohorts, setCohorts] = useState(null);
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    const load = () => getAdminCohorts().then((res) => setCohorts(res.data));
    useEffect(() => {
        load();
    }, []);
    const handleCreate = async () => {
        if (!form.cohort_name || !form.year) {
            toast.error("Cohort name and year are required");
            return;
        }
        setSaving(true);
        try {
            await createCohort(form);
            toast.success("Cohort created successfully");
            setOpen(false);
            setForm(emptyForm);
            load();
        }
        catch (err) {
            toast.error(getErrorMessage(err, "Failed to create cohort"));
        }
        finally {
            setSaving(false);
        }
    };
    if (!cohorts)
        return <PageLoader />;
    return (<div>
      <PageHeader title="Cohorts" subtitle="Manage every TRACE Angel X annual cohort." action={<Button onClick={() => setOpen(true)}>
            <Plus className="size-4"/> Create Cohort
          </Button>}/>

      {cohorts.length === 0 ? (<EmptyState icon={<Layers className="size-6"/>} title="No cohorts yet" action={<Button onClick={() => setOpen(true)}>Create your first cohort</Button>}/>) : (<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cohorts.map((c) => (<Link key={c._id} to={`/admin/cohorts/${c._id}`}>
              <Card hoverable className="h-full p-5">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-base font-semibold text-slate-900">
                    TRACE Angel X – {c.cohort_name}
                  </h3>
                  <StatusBadge status={c.status}/>
                </div>
                <p className="mt-2 text-sm text-slate-500">
                  {formatDate(c.start_date, "MMM yyyy")} – {formatDate(c.end_date, "MMM yyyy")}
                </p>
                {c.description && <p className="mt-2 line-clamp-2 text-sm text-slate-500">{c.description}</p>}
                <div className="mt-4 flex gap-4 text-xs text-slate-400">
                  <span>{c.startups.length} startups</span>
                  <span>{c.investors.length} Angels</span>
                </div>
              </Card>
            </Link>))}
        </div>)}

      <Modal open={open} onClose={() => setOpen(false)} title="Create Cohort">
        <CardBody className="!p-0 space-y-4">
          <Input label="Cohort Name" required value={form.cohort_name} onChange={(e) => setForm((f) => ({ ...f, cohort_name: e.target.value }))} placeholder="e.g. 2027"/>
          <Input label="Year" type="number" required value={form.year} onChange={(e) => setForm((f) => ({ ...f, year: Number(e.target.value) }))}/>
          <Textarea label="Description" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}/>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Start Date" type="date" value={form.start_date} onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))}/>
            <Input label="End Date" type="date" value={form.end_date} onChange={(e) => setForm((f) => ({ ...f, end_date: e.target.value }))}/>
          </div>
          <Select label="Status" value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))} options={[
            { label: "Upcoming", value: "UPCOMING" },
            { label: "Active", value: "ACTIVE" },
            { label: "Completed", value: "COMPLETED" },
        ]}/>
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} loading={saving}>
              Create Cohort
            </Button>
          </div>
        </CardBody>
      </Modal>
    </div>);
};
