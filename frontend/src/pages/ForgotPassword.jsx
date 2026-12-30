import { useState } from "react";
import { Link } from "react-router-dom";
import { MailCheck } from "lucide-react";
import { Card } from "@/components/Card";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { forgotPassword } from "@/api/auth";
import { getErrorMessage } from "@/lib/api";
export const ForgotPassword = () => {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState("");
    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError("");
        try {
            await forgotPassword(email);
            setSent(true);
        }
        catch (err) {
            setError(getErrorMessage(err, "Failed to send reset link"));
        }
        finally {
            setLoading(false);
        }
    };
    if (sent) {
        return (<Card className="w-full max-w-lg rounded-2xl p-6 text-center shadow-2xl sm:w-[480px] sm:p-10">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-success-50 text-success-700">
          <MailCheck className="size-6"/>
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">Check your email</h1>
        <p className="mt-2 text-sm text-slate-500">
          If an account exists for <span className="font-medium text-slate-700">{email}</span>, a password reset
          link has been sent.
        </p>
        <Link to="/login" className="mt-6 block">
          <Button fullWidth variant="secondary">
            Back to Login
          </Button>
        </Link>
      </Card>);
    }
    return (<Card className="w-full max-w-lg rounded-2xl p-6 shadow-2xl sm:w-[480px] sm:p-10">
      <h1 className="text-2xl font-bold text-slate-900">Reset your password</h1>
      <p className="mt-1 text-sm text-slate-500">Enter your email and we'll send you a reset link.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <Input label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={error}/>
        <Button type="submit" fullWidth loading={loading}>
          Send Reset Link
        </Button>
      </form>

      <Link to="/login" className="mt-5 block text-center text-sm font-medium text-primary-700 hover:text-primary-800">
        Back to Login
      </Link>
    </Card>);
};
