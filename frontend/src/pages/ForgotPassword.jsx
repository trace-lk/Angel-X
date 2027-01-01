import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2, Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";
import { Card } from "@/components/Card";
import { Input } from "@/components/Input";
import { Button } from "@/components/Button";
import { Alert } from "@/components/Alert";
import { forgotPassword, resendResetOtp, resetPassword, verifyResetOtp } from "@/api/auth";
import { getErrorMessage } from "@/lib/api";

const getPasswordStrength = (password) => {
  if (!password) return { score: 0, label: "", color: "bg-slate-200" };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;
  if (score <= 1) return { score: 1, label: "Weak", color: "bg-danger-500" };
  if (score <= 2) return { score: 2, label: "Fair", color: "bg-amber-500" };
  if (score === 3) return { score: 3, label: "Good", color: "bg-primary-600" };
  return { score: 4, label: "Strong", color: "bg-emerald-600" };
};

export const ForgotPassword = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const otpRefs = useRef([]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");
    try {
      await forgotPassword(email.trim());
      setOtpDigits(["", "", "", "", "", ""]);
      setCooldown(60);
      setStep("otp");
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    } catch (err) {
      const serverCooldown = err?.response?.data?.cooldownSeconds;
      if (serverCooldown) setCooldown(serverCooldown);
      setError(getErrorMessage(err, "Failed to send verification code"));
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0 || resending) return;
    setResending(true);
    setError("");
    setInfo("");
    try {
      await resendResetOtp(email.trim());
      setOtpDigits(["", "", "", "", "", ""]);
      setCooldown(60);
      setInfo("A new 6-digit verification code has been sent.");
      otpRefs.current[0]?.focus();
    } catch (err) {
      const serverCooldown = err?.response?.data?.cooldownSeconds;
      if (serverCooldown) setCooldown(serverCooldown);
      setError(getErrorMessage(err, "Failed to resend verification code"));
    } finally {
      setResending(false);
    }
  };

  const handleOtpChange = (index, rawValue) => {
    const digit = rawValue.replace(/\D/g, "").slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    setError("");
    if (digit && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = Array.from({ length: 6 }, (_, i) => pasted[i] || "");
    setOtpDigits(next);
    setError("");
    const focusIndex = Math.min(pasted.length, 5);
    otpRefs.current[focusIndex]?.focus();
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const code = otpDigits.join("");
    if (code.length !== 6) {
      setError("Please enter the 6-digit verification code");
      return;
    }
    setLoading(true);
    setError("");
    setInfo("");
    try {
      const response = await verifyResetOtp(email.trim(), code);
      setResetToken(response.resetToken);
      setStep("password");
    } catch (err) {
      setError(getErrorMessage(err, "Invalid or expired verification code"));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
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
      await resetPassword(resetToken, password, email.trim());
      setStep("done");
      setTimeout(() => navigate("/login"), 2500);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to reset password"));
    } finally {
      setLoading(false);
    }
  };

  if (step === "done") {
    return (
      <Card className="w-full max-w-lg rounded-2xl p-6 text-center shadow-2xl sm:w-[480px] sm:p-10">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-success-50 text-success-700">
          <CheckCircle2 className="size-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">Password reset</h1>
        <p className="mt-2 text-sm text-slate-500">
          Your password has been updated. Redirecting you to login…
        </p>
        <Link to="/login" className="mt-6 block">
          <Button fullWidth variant="secondary">
            Back to Login
          </Button>
        </Link>
      </Card>
    );
  }

  if (step === "otp") {
    return (
      <Card className="w-full max-w-lg rounded-2xl p-6 shadow-2xl sm:w-[480px] sm:p-10">
        <div className="flex items-center gap-2.5 text-primary-700">
          <ShieldCheck className="size-6" />
          <h1 className="text-2xl font-bold text-slate-900">Enter verification code</h1>
        </div>
        <p className="mt-1.5 text-sm text-slate-500">
          If an account exists for <span className="font-medium text-slate-700">{email}</span>, we sent a 6-digit code. It expires in 5 minutes.
        </p>

        {error && <Alert tone="danger" className="mt-4">{error}</Alert>}
        {info && <Alert tone="success" className="mt-4">{info}</Alert>}

        <form onSubmit={handleVerifyOtp} className="mt-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-slate-700">6-digit code</label>
            <div className="mt-2 grid grid-cols-6 gap-2" onPaste={handleOtpPaste}>
              {otpDigits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => { otpRefs.current[index] = el; }}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={1}
                  aria-label={`Verification digit ${index + 1}`}
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(index, e)}
                  className="h-12 w-full rounded-xl border border-slate-300 text-center text-lg font-bold text-slate-900 transition focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
              ))}
            </div>
          </div>

          <Button type="submit" fullWidth loading={loading}>
            Verify Code
          </Button>
        </form>

        <div className="mt-4 flex items-center justify-between text-sm">
          <button
            type="button"
            onClick={() => {
              setStep("email");
              setError("");
              setInfo("");
            }}
            className="font-medium text-slate-500 hover:text-slate-800"
          >
            Change email
          </button>
          <button
            type="button"
            onClick={handleResendOtp}
            disabled={cooldown > 0 || resending}
            className="font-semibold text-primary-700 hover:text-primary-800 disabled:cursor-not-allowed disabled:text-slate-400"
          >
            {resending
              ? "Sending…"
              : cooldown > 0
                ? `Resend in ${cooldown}s`
                : "Resend code"}
          </button>
        </div>

        <Link to="/login" className="mt-5 block text-center text-sm font-medium text-primary-700 hover:text-primary-800">
          Back to Login
        </Link>
      </Card>
    );
  }

  if (step === "password") {
    const strength = getPasswordStrength(password);
    return (
      <Card className="w-full max-w-lg rounded-2xl p-6 shadow-2xl sm:w-[480px] sm:p-10">
        <div className="flex items-center gap-2.5 text-primary-700">
          <KeyRound className="size-6" />
          <h1 className="text-2xl font-bold text-slate-900">Set a new password</h1>
        </div>
        <p className="mt-1 text-sm text-slate-500">Choose a strong password for your account.</p>

        {error && <Alert tone="danger" className="mt-4">{error}</Alert>}

        <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
          <div>
            <div className="relative">
              <Input
                label="New Password"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                hint="At least 8 characters"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-9 text-slate-400 hover:text-slate-700"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {password && (
              <div className="mt-2">
                <div className="grid grid-cols-4 gap-1">
                  {[1, 2, 3, 4].map((level) => (
                    <span
                      key={level}
                      className={`h-1.5 rounded-full transition-colors ${strength.score >= level ? strength.color : "bg-slate-200"}`}
                    />
                  ))}
                </div>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  Strength: <span className="text-slate-700">{strength.label}</span>
                </p>
              </div>
            )}
          </div>

          <div className="relative">
            <Input
              label="Confirm New Password"
              type={showConfirmPassword ? "text" : "password"}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
              className="absolute right-3 top-9 text-slate-400 hover:text-slate-700"
            >
              {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>

          <Button type="submit" fullWidth loading={loading}>
            Reset Password
          </Button>
        </form>

        <Link to="/login" className="mt-5 block text-center text-sm font-medium text-primary-700 hover:text-primary-800">
          Back to Login
        </Link>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-lg rounded-2xl p-6 shadow-2xl sm:w-[480px] sm:p-10">
      <h1 className="text-2xl font-bold text-slate-900">Reset your password</h1>
      <p className="mt-1 text-sm text-slate-500">Enter your email and we'll send you a 6-digit verification code.</p>

      <form onSubmit={handleSendOtp} className="mt-6 space-y-4">
        <Input
          label="Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error}
        />
        <Button type="submit" fullWidth loading={loading}>
          Send Verification Code
        </Button>
      </form>

      <Link to="/login" className="mt-5 block text-center text-sm font-medium text-primary-700 hover:text-primary-800">
        Back to Login
      </Link>
    </Card>
  );
};
