import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCircle2, KeyRound, Mail, MailCheck, ShieldCheck } from "lucide-react";
import { Seo } from "../components/common/Seo";
import { Spinner } from "../components/common/Spinner";
import { useAuth } from "../contexts/AuthContext";
import { api, ApiError } from "../services/api";

function AuthShell({
  title,
  subtitle,
  seoTitle,
  path,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  seoTitle: string;
  path: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <>
      <Seo title={seoTitle} description={subtitle} path={path} noindex />
      <div className="container-page flex justify-center py-12 lg:py-16">
        <div className="w-full max-w-md">
          <div className="card p-6 sm:p-8">
            <div className="mb-6 text-center">
              <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                <ShieldCheck className="h-6 w-6" aria-hidden="true" />
              </span>
              <h1 className="mt-4 text-2xl font-extrabold">{title}</h1>
              <p className="mt-2 text-sm leading-6 text-slate-600">{subtitle}</p>
            </div>
            {children}
          </div>
          {footer && <div className="mt-5 text-center text-sm text-slate-600">{footer}</div>}
        </div>
      </div>
    </>
  );
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

function FormSuccess({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

/* -------------------------------------------------------------------------- */
/* Login                                                                       */
/* -------------------------------------------------------------------------- */

export function LoginPage() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const from = (location.state as { from?: string } | null)?.from ?? "/dashboard";

  if (!loading && user) return <Navigate to={from} replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Sign in failed. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Sign in to PDF Master"
      subtitle="Access your conversion history, usage statistics and account settings."
      seoTitle="Sign In – PDF Master"
      path="/login"
      footer={
        <>
          New to PDF Master?{" "}
          <Link to="/register" className="font-semibold text-brand-700 hover:text-brand-800">
            Create a free account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <FormError message={error} />
        <div>
          <label className="label" htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            className="input"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label className="label" htmlFor="login-password">Password</label>
            <Link to="/forgot-password" className="mb-1.5 text-xs font-semibold text-brand-700 hover:text-brand-800">
              Forgot password?
            </Link>
          </div>
          <input
            id="login-password"
            type="password"
            required
            autoComplete="current-password"
            className="input"
            placeholder="Your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting ? <Spinner className="h-4 w-4" /> : <KeyRound className="h-4 w-4" aria-hidden="true" />}
          {submitting ? "Signing in…" : "Sign In"}
        </button>
      </form>
    </AuthShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Register                                                                    */
/* -------------------------------------------------------------------------- */

export function RegisterPage() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Your password must be at least 8 characters long.");
      return;
    }
    if (password !== confirm) {
      setError("The passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await register(email.trim(), password, fullName.trim());
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(errorMessage(err, "Registration failed. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Create your free account"
      subtitle="Optional, but useful: keep your conversion history in one place. You can always convert without an account."
      seoTitle="Create a Free Account – PDF Master"
      path="/register"
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-brand-700 hover:text-brand-800">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <FormError message={error} />
        <div>
          <label className="label" htmlFor="register-name">Full name (optional)</label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            className="input"
            placeholder="Jane Doe"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            maxLength={120}
          />
        </div>
        <div>
          <label className="label" htmlFor="register-email">Email address</label>
          <input
            id="register-email"
            type="email"
            required
            autoComplete="email"
            className="input"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="register-password">Password</label>
          <input
            id="register-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className="input"
            placeholder="At least 8 characters"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="register-confirm">Confirm password</label>
          <input
            id="register-confirm"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className="input"
            placeholder="Repeat your password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
          />
        </div>
        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting ? <Spinner className="h-4 w-4" /> : <Mail className="h-4 w-4" aria-hidden="true" />}
          {submitting ? "Creating account…" : "Create Free Account"}
        </button>
        <p className="text-center text-xs leading-5 text-slate-500">
          By creating an account you agree to our{" "}
          <Link to="/terms" className="font-medium text-brand-700 hover:underline">Terms of Service</Link> and{" "}
          <Link to="/privacy" className="font-medium text-brand-700 hover:underline">Privacy Policy</Link>.
        </p>
      </form>
    </AuthShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Forgot password                                                             */
/* -------------------------------------------------------------------------- */

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [devToken, setDevToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setMessage(null);
    setDevToken(null);
    setSubmitting(true);
    try {
      const result = await api.post<{ message: string; dev_token: string | null }>("/auth/forgot-password", {
        email: email.trim(),
      });
      setMessage(result.message);
      setDevToken(result.dev_token ?? null);
    } catch (err) {
      setError(errorMessage(err, "Could not send the reset email. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your account email and we will send you a link to choose a new password."
      seoTitle="Forgot Password – PDF Master"
      path="/forgot-password"
      footer={
        <Link to="/login" className="font-semibold text-brand-700 hover:text-brand-800">
          ← Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <FormError message={error} />
        <FormSuccess message={message} />
        {devToken && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <p className="font-semibold">Development mode</p>
            <p className="mt-1 leading-6">
              Email delivery is not configured on this server, so here is your reset link directly:
            </p>
            <Link
              to={`/reset-password?token=${encodeURIComponent(devToken)}`}
              className="mt-2 inline-flex font-semibold text-brand-700 underline"
            >
              Open password reset page →
            </Link>
          </div>
        )}
        <div>
          <label className="label" htmlFor="forgot-email">Email address</label>
          <input
            id="forgot-email"
            type="email"
            required
            autoComplete="email"
            className="input"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting ? <Spinner className="h-4 w-4" /> : <Mail className="h-4 w-4" aria-hidden="true" />}
          {submitting ? "Sending…" : "Send Reset Link"}
        </button>
      </form>
    </AuthShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Reset password                                                              */
/* -------------------------------------------------------------------------- */

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setMessage(null);
    if (password.length < 8) {
      setError("Your new password must be at least 8 characters long.");
      return;
    }
    if (password !== confirm) {
      setError("The passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const result = await api.post<{ message: string }>("/auth/reset-password", {
        token,
        new_password: password,
      });
      setMessage(result.message);
      window.setTimeout(() => navigate("/login", { replace: true }), 1500);
    } catch (err) {
      setError(errorMessage(err, "Could not reset your password. Please request a new link."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Pick a strong password with at least 8 characters. You will be signed out on other devices' sessions on your next sign-in."
      seoTitle="Reset Password – PDF Master"
      path="/reset-password"
    >
      {!token ? (
        <div className="space-y-4">
          <FormError message="This reset link is missing its token. Please request a new link." />
          <Link to="/forgot-password" className="btn-primary w-full">Request a new link</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <FormError message={error} />
          <FormSuccess message={message} />
          <div>
            <label className="label" htmlFor="reset-password">New password</label>
            <input
              id="reset-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="input"
              placeholder="At least 8 characters"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="reset-confirm">Confirm new password</label>
            <input
              id="reset-confirm"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="input"
              placeholder="Repeat your new password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary w-full" disabled={submitting || Boolean(message)}>
            {submitting ? <Spinner className="h-4 w-4" /> : <KeyRound className="h-4 w-4" aria-hidden="true" />}
            {submitting ? "Updating…" : "Set New Password"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Verify email                                                                */
/* -------------------------------------------------------------------------- */

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const { refresh } = useAuth();
  const [state, setState] = useState<"pending" | "done" | "error">("pending");
  const [message, setMessage] = useState("Verifying your email address…");

  useEffect(() => {
    if (!token) {
      setState("error");
      setMessage("This verification link is missing its token. Please request a new email.");
      return;
    }
    let active = true;
    api
      .post<{ message: string }>("/auth/verify-email", { token })
      .then((result) => {
        if (!active) return;
        setState("done");
        setMessage(result.message);
        void refresh();
      })
      .catch((err: unknown) => {
        if (!active) return;
        setState("error");
        setMessage(errorMessage(err, "This verification link is invalid or has expired."));
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <AuthShell
      title="Email verification"
      subtitle="Confirming your email address keeps your account recoverable."
      seoTitle="Verify Email – PDF Master"
      path="/verify-email"
    >
      <div className="space-y-5 text-center">
        {state === "pending" && (
          <div className="flex flex-col items-center gap-3 py-4 text-slate-600">
            <Spinner className="h-8 w-8 text-brand-600" />
            <p className="text-sm">{message}</p>
          </div>
        )}
        {state === "done" && (
          <>
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <MailCheck className="h-7 w-7" aria-hidden="true" />
            </span>
            <p className="text-sm leading-6 text-slate-700">{message}</p>
            <Link to="/dashboard" className="btn-primary w-full">Go to your dashboard</Link>
          </>
        )}
        {state === "error" && (
          <>
            <FormError message={message} />
            <Link to="/dashboard" className="btn-secondary w-full">Back to dashboard</Link>
          </>
        )}
      </div>
    </AuthShell>
  );
}
