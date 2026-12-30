import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ShieldPlus } from "lucide-react";
import { SettingsPage } from "@/components/SettingsPage";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { StatusBadge } from "@/components/Badge";
import { formatDate } from "@/lib/format";
import { getErrorMessage } from "@/lib/api";
import { createAdminAccount, getAdmins } from "@/api/admin";
import { useAuthStore } from "@/store/authStore";
export const AdminSettings = () => {
    const currentUserId = useAuthStore((s) => s.user?.id);
    const [admins, setAdmins] = useState([]);
    const [loading, setLoading] = useState(true);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [saving, setSaving] = useState(false);
    const load = () => {
        getAdmins()
            .then((res) => setAdmins(res.data))
            .catch((error) => toast.error(getErrorMessage(error, "Failed to load administrators")))
            .finally(() => setLoading(false));
    };
    useEffect(() => {
        load();
    }, []);
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (password.length < 8) {
            toast.error("Password must be at least 8 characters");
            return;
        }
        if (password !== confirmPassword) {
            toast.error("Passwords do not match");
            return;
        }
        setSaving(true);
        try {
            await createAdminAccount(email, password);
            toast.success(`${email} has been added as a TRACE admin`);
            setEmail("");
            setPassword("");
            setConfirmPassword("");
            load();
        }
        catch (err) {
            toast.error(getErrorMessage(err, "Failed to create admin account"));
        }
        finally {
            setSaving(false);
        }
    };
    return (<SettingsPage>
      <Card>
        <CardHeader title="TRACE Administrators" subtitle="Add other TRACE staff who need admin access to this platform."/>
        <CardBody className="space-y-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input label="Admin Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="colleague@tracesrilanka.lk"/>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Password" type="password" required hint="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)}/>
              <Input label="Confirm Password" type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}/>
            </div>
            <Button type="submit" loading={saving}>
              <ShieldPlus className="size-4"/> Add Administrator
            </Button>
          </form>

          <div className="border-t border-slate-100 pt-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Current Administrators</p>
            {loading ? (<p className="text-sm text-slate-400">Loading…</p>) : (<div className="space-y-2">
                {admins.map((admin) => (<div key={admin._id} className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2">
                    <div>
                      <p className="text-sm font-medium text-slate-800">
                        {admin.email} {admin._id === currentUserId && <span className="text-xs text-slate-400">(you)</span>}
                      </p>
                      <p className="text-xs text-slate-400">Added {formatDate(admin.createdAt)}</p>
                    </div>
                    <StatusBadge status={admin.account_status}/>
                  </div>))}
              </div>)}
          </div>
        </CardBody>
      </Card>
    </SettingsPage>);
};
