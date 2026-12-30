import { useState } from "react";
import toast from "react-hot-toast";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { changePassword } from "@/api/auth";
import { getErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
export const SettingsPage = ({ children }) => {
    const user = useAuthStore((s) => s.user);
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [saving, setSaving] = useState(false);
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (newPassword.length < 8) {
            toast.error("New password must be at least 8 characters");
            return;
        }
        if (newPassword !== confirmPassword) {
            toast.error("Passwords do not match");
            return;
        }
        setSaving(true);
        try {
            await changePassword(currentPassword, newPassword);
            toast.success("Password updated successfully");
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
        }
        catch (err) {
            toast.error(getErrorMessage(err, "Failed to update password"));
        }
        finally {
            setSaving(false);
        }
    };
    return (<div>
      <PageHeader title="Settings" subtitle="Manage your account preferences."/>

      <div className="max-w-xl space-y-6">
        <Card>
          <CardHeader title="Account"/>
          <CardBody className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Email</p>
            <p className="text-sm text-slate-800">{user?.email}</p>
            <p className="mt-3 text-xs font-medium uppercase tracking-wide text-slate-400">Role</p>
            <p className="text-sm text-slate-800">{user?.role}</p>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Change Password"/>
          <CardBody>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input label="Current Password" type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)}/>
              <Input label="New Password" type="password" required hint="At least 8 characters" value={newPassword} onChange={(e) => setNewPassword(e.target.value)}/>
              <Input label="Confirm New Password" type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}/>
              <Button type="submit" loading={saving}>
                Update Password
              </Button>
            </form>
          </CardBody>
        </Card>

        {children}
      </div>
    </div>);
};
