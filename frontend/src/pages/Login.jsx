import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { Checkbox } from "@/components/Checkbox";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { Card } from "@/components/Card";
import { AuthBrandPanel } from "@/components/AuthBrandPanel";
import { Alert } from "@/components/Alert";
import { login } from "@/api/auth";
import { useAuthStore } from "@/store/authStore";
import { getErrorMessage } from "@/lib/api";
import { roleHome } from "@/config/roleHome";
export const Login = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const setAuth = useAuthStore((s) => s.setAuth);
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [remember, setRemember] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const res = await login(email, password);
            setAuth(res.token, res.data, remember);
            if (res.data.account_status !== "APPROVED") {
                navigate("/application-status");
                return;
            }
            const redirectTo = location.state?.from?.pathname || roleHome[res.data.role];
            navigate(redirectTo, { replace: true });
        }
        catch (err) {
            setError(getErrorMessage(err, "Invalid email or password"));
            toast.error(getErrorMessage(err, "Invalid email or password"));
        }
        finally {
            setLoading(false);
        }
    };
    return (<Card className="auth-light-card relative overflow-hidden w-full max-w-lg rounded-3xl p-6 shadow-2xl sm:w-[480px] sm:p-10">
      <AuthBrandPanel
        title="Welcome Back"
        subtitle="Sign in to your TRACE Angel X account."
      />

      {error && (<Alert tone="danger" className="mt-5">
          {error}
        </Alert>)}

      <form onSubmit={handleSubmit} className="mt-7 space-y-5">
        <Input label="Email" name="email" autoComplete="email" icon={<Mail className="size-4"/>} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="h-12 rounded-xl"/>
        <Input label="Password" name="password" autoComplete="current-password" icon={<LockKeyhole className="size-4"/>} rightElement={<button type="button" onClick={() => setShowPassword((value) => !value)} className="grid size-8 place-items-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-600" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>{showPassword ? <EyeOff className="size-4"/> : <Eye className="size-4"/>}</button>} type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" className="h-12 rounded-xl"/>

        <div className="flex items-center justify-between gap-3 pt-1">
          <Checkbox label="Remember me" checked={remember} onChange={(e) => setRemember(e.target.checked)}/>
          <Link to="/forgot-password" className="shrink-0 whitespace-nowrap text-sm font-medium text-primary-700 hover:text-primary-800">
            Forgot password?
          </Link>
        </div>

        <Button type="submit" size="lg" fullWidth loading={loading} className="mt-2 rounded-xl text-base font-semibold">
          Sign In <ArrowRight className="size-4" />
        </Button>
      </form>

      <div className="mt-8 border-t border-slate-100 pt-6 text-center">
        <p className="text-sm text-slate-500">Don't have an account?</p>
        <div className="mt-3.5 flex flex-col gap-3 sm:flex-row">
          <Link to="/signup/startup" className="flex-1">
            <Button variant="secondary" size="md" fullWidth className="font-medium">
              Join as Startup
            </Button>
          </Link>
          <Link to="/signup/investor" className="flex-1">
            <Button variant="outline" size="md" fullWidth className="font-medium">
              Join as Angel
            </Button>
          </Link>
        </div>
      </div>
    </Card>);
};
