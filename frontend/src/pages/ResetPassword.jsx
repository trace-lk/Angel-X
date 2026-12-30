import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { Card } from "@/components/Card";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { Alert } from "@/components/Alert";
import { resetPassword } from "@/api/auth";
import { getErrorMessage } from "@/lib/api";
export const ResetPassword = () => {
    const { token } = useParams();
    const navigate = useNavigate();
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [done, setDone] = useState(false);
    const [error, setError] = useState("");
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        if (password.length < 8) {
            setError("Password must be at least 8 characters");
            return;
        }
        if (password !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }
        setLoading(true);
        try {
            await resetPassword(token, password);
            setDone(true);
            setTimeout(() => navigate("/login"), 2500);
        }
        catch (err) {
            setError(getErrorMessage(err, "This reset link is invalid or has expired"));
        }
        finally {
            setLoading(false);
        }
    };
    if (done) {
        return (<Card className="w-full max-w-md p-8 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-success-50 text-success-700">
          <CheckCircle2 className="size-6"/>
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">Password reset</h1>
        <p className="mt-2 text-sm text-slate-500">Redirecting you to login…</p>
      </Card>);
    }
    return (<Card className="w-full max-w-md p-8">
      <h1 className="text-2xl font-bold text-slate-900">Set a new password</h1>
      <p className="mt-1 text-sm text-slate-500">Choose a strong password for your account.</p>

      {error && (<Alert tone="danger" className="mt-5">
          {error}
        </Alert>)}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <Input label="New Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} hint="At least 8 characters"/>
        <Input label="Confirm New Password" type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}/>
        <Button type="submit" fullWidth loading={loading}>
          Reset Password
        </Button>
      </form>

      <Link to="/login" className="mt-5 block text-center text-sm font-medium text-primary-700 hover:text-primary-800">
        Back to Login
      </Link>
    </Card>);
};
