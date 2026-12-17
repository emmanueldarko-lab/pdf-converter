import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  BadgeCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Inbox,
  KeyRound,
  MailCheck,
  RefreshCw,
  Save,
  Trash2,
  UserRound,
} from "lucide-react";
import { Seo } from "../components/common/Seo";
import { Spinner } from "../components/common/Spinner";
import { ToolIcon } from "../components/common/ToolIcon";
import { useAuth } from "../contexts/AuthContext";
import { absoluteUrl, api, ApiError } from "../services/api";
import { TOOL_BY_SLUG } from "../data/tools";
import { formatBytes, formatDateTime } from "../utils/format";
import type { Job, JobList, Stats } from "../types";

const PAGE_SIZE = 8;

function message(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

export function DashboardPage() {
  const { user, setUser, logout } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [jobs, setJobs] = useState<JobList | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Profile form
  const [fullName, setFullName] = useState(user?.full_name ?? "");
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  // Verification
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);
  const [verifyLink, setVerifyLink] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [sendingVerify, setSendingVerify] = useState(false);

  useEffect(() => {
    setFullName(user?.full_name ?? "");
  }, [user?.full_name]);

  const loadStats = useCallback(async () => {
    const data = await api.get<Stats>("/stats");
    setStats(data);
  }, []);

  const loadJobs = useCallback(async (nextPage: number) => {
    const data = await api.get<JobList>(`/jobs?page=${nextPage}&page_size=${PAGE_SIZE}`);
    setJobs(data);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    Promise.all([loadStats(), loadJobs(page)])
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          logout();
          return;
        }
        setError(message(err, "Could not load your dashboard. Please try again."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, loadStats, loadJobs, logout]);

  const handleDelete = async (job: Job) => {
    if (!window.confirm(`Delete this conversion (${job.input_filename}) and its files? This cannot be undone.`)) return;
    setBusy(true);
    setError(null);
    try {
      await api.delete(`/jobs/${job.id}`);
      const remainingOnPage = (jobs?.items.length ?? 1) - 1;
      const nextPage = remainingOnPage === 0 && page > 1 ? page - 1 : page;
      if (nextPage !== page) setPage(nextPage);
      await Promise.all([loadJobs(nextPage), loadStats()]);
    } catch (err) {
      setError(message(err, "Could not delete the conversion."));
    } finally {
      setBusy(false);
    }
  };

  const handleProfile = async (event: FormEvent) => {
    event.preventDefault();
    setProfileMessage(null);
    setProfileError(null);
    setSavingProfile(true);
    try {
      const updated = await api.patch<NonNullable<typeof user>>("/auth/me", { full_name: fullName.trim() || null });
      setUser(updated);
      setProfileMessage("Profile saved.");
    } catch (err) {
      setProfileError(message(err, "Could not save your profile."));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePassword = async (event: FormEvent) => {
    event.preventDefault();
    setPasswordMessage(null);
    setPasswordError(null);
    if (newPassword.length < 8) {
      setPasswordError("Your new password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }
    setSavingPassword(true);
    try {
      const result = await api.post<{ message: string }>("/auth/change-password", {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setPasswordMessage(result.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPasswordError(message(err, "Could not change your password."));
    } finally {
      setSavingPassword(false);
    }
  };

  const handleResendVerification = async () => {
    setVerifyMessage(null);
    setVerifyError(null);
    setVerifyLink(null);
    setSendingVerify(true);
    try {
      const result = await api.post<{ message: string; dev_token: string | null }>("/auth/resend-verification");
      setVerifyMessage(result.message);
      if (result.dev_token) {
        setVerifyLink(`/verify-email?token=${encodeURIComponent(result.dev_token)}`);
      }
    } catch (err) {
      setVerifyError(message(err, "Could not send the verification email."));
    } finally {
      setSendingVerify(false);
    }
  };

  const totalPages = jobs ? Math.max(1, Math.ceil(jobs.total / jobs.page_size)) : 1;
  const successRate =
    stats && stats.total_conversions > 0 ? Math.round((stats.successful / stats.total_conversions) * 100) : 0;

  const summaryCards = [
    { label: "Total conversions", value: stats ? String(stats.total_conversions) : "—", icon: FileText, tone: "bg-brand-50 text-brand-600" },
    { label: "This month", value: stats ? String(stats.conversions_this_month) : "—", icon: Clock, tone: "bg-sky-50 text-sky-600" },
    { label: "Success rate", value: stats ? `${successRate}%` : "—", icon: BadgeCheck, tone: "bg-emerald-50 text-emerald-600" },
    { label: "Stored files", value: stats ? formatBytes(stats.storage_bytes) : "—", icon: Inbox, tone: "bg-amber-50 text-amber-600" },
  ];

  return (
    <>
      <Seo
        title="Your Dashboard – PDF Master"
        description="View your conversion history, usage statistics and account settings."
        path="/dashboard"
        noindex
      />
      <div className="container-page py-8 lg:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="chip">Account dashboard</span>
            <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              Welcome back{user?.full_name ? `, ${user.full_name.split(" ")[0]}` : ""}
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Signed in as <span className="font-semibold text-slate-800">{user?.email}</span> ·{" "}
              <span className="font-semibold uppercase tracking-wide text-brand-700">{user?.plan} plan</span>
            </p>
          </div>
          <Link to="/tools" className="btn-primary">
            Start a new conversion
          </Link>
        </div>

        {user && !user.is_verified && (
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
                <div>
                  <h2 className="text-sm font-bold text-amber-900">Please verify your email address</h2>
                  <p className="mt-1 text-sm leading-6 text-amber-800">
                    We sent a verification link to {user.email}. Verifying keeps your account recoverable.
                  </p>
                  {verifyError && <p className="mt-2 text-sm font-medium text-red-700">{verifyError}</p>}
                  {verifyMessage && <p className="mt-2 text-sm font-medium text-emerald-700">{verifyMessage}</p>}
                  {verifyLink && (
                    <Link to={verifyLink} className="mt-2 inline-flex text-sm font-semibold text-brand-700 underline">
                      Development mode: open verification link →
                    </Link>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={sendingVerify}
                className="btn-secondary shrink-0 px-4 py-2 text-xs"
              >
                {sendingVerify ? <Spinner className="h-3.5 w-3.5" /> : <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
                Resend email
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Summary cards */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {summaryCards.map((card) => (
            <div key={card.label} className="card p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">{card.label}</p>
                <span className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${card.tone}`}>
                  <card.icon className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-extrabold text-slate-900">
                {loading && !stats ? <Spinner className="h-6 w-6 text-brand-600" /> : card.value}
              </p>
            </div>
          ))}
        </div>

        {stats && Object.keys(stats.by_tool).length > 0 && (
          <div className="card mt-6 p-6">
            <h2 className="text-lg font-bold">Conversions by tool</h2>
            <div className="mt-4 space-y-3">
              {Object.entries(stats.by_tool)
                .sort((a, b) => b[1] - a[1])
                .map(([toolSlug, count]) => {
                  const tool = TOOL_BY_SLUG[toolSlug];
                  const max = Math.max(...Object.values(stats.by_tool));
                  return (
                    <div key={toolSlug} className="flex items-center gap-3">
                      {tool ? (
                        <ToolIcon tool={tool} size="sm" />
                      ) : (
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                          <FileText className="h-4 w-4" aria-hidden="true" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-slate-800">{tool?.name ?? toolSlug}</span>
                          <span className="text-slate-500">{count}</span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-brand-500"
                            style={{ width: `${Math.max(6, Math.round((count / max) * 100))}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* History */}
        <section className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold">Conversion history</h2>
              <p className="mt-1 text-sm text-slate-600">
                Your past conversions. Converted files are deleted automatically after the retention period.
              </p>
            </div>
          </div>

          <div className="card mt-4 overflow-hidden">
            {loading && !jobs ? (
              <div className="flex items-center justify-center gap-3 py-16 text-slate-500">
                <Spinner className="h-6 w-6 text-brand-600" />
                Loading your conversions…
              </div>
            ) : !jobs || jobs.items.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-16 text-center">
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                  <Inbox className="h-7 w-7" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-lg font-bold">No conversions yet</h3>
                <p className="mt-1 max-w-sm text-sm leading-6 text-slate-600">
                  When you convert a document while signed in, it will appear here with a download link and details.
                </p>
                <Link to="/tools" className="btn-primary mt-5">Convert your first document</Link>
              </div>
            ) : (
              <>
                <ul className="divide-y divide-slate-100">
                  {jobs.items.map((job) => {
                    const tool = TOOL_BY_SLUG[job.tool];
                    const active = job.status === "queued" || job.status === "processing";
                    return (
                      <li key={job.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                        {tool ? (
                          <ToolIcon tool={tool} />
                        ) : (
                          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                            <FileText className="h-6 w-6" aria-hidden="true" />
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="truncate text-sm font-semibold text-slate-900">{job.input_filename}</p>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                                job.status === "completed"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : job.status === "failed"
                                    ? "bg-red-50 text-red-700"
                                    : "bg-brand-50 text-brand-700"
                              }`}
                            >
                              {active && <Spinner className="h-3 w-3" />}
                              {job.status}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
                            {tool?.name ?? job.tool} · {formatDateTime(job.created_at)} · input {formatBytes(job.input_size)}
                            {job.output_size ? ` · output ${formatBytes(job.output_size)}` : ""}
                          </p>
                          {job.status === "failed" && job.error && (
                            <p className="mt-1.5 text-xs leading-5 text-red-700">{job.error}</p>
                          )}
                          {job.note && job.status === "completed" && (
                            <p className="mt-1.5 text-xs leading-5 text-slate-600">{job.note}</p>
                          )}
                          {job.status === "completed" && (
                            <p className="mt-1 text-xs text-slate-400">
                              Available until {formatDateTime(job.expires_at)}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          {job.status === "completed" && job.download_url && (
                            <a href={absoluteUrl(job.download_url)} className="btn-primary px-4 py-2 text-xs" download>
                              <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              Download
                            </a>
                          )}
                          {active && tool && (
                            <Link to={`/${tool.slug}`} className="btn-secondary px-4 py-2 text-xs">
                              Open tool
                            </Link>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(job)}
                            disabled={busy}
                            className="inline-flex items-center justify-center rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                            aria-label={`Delete conversion ${job.input_filename}`}
                            title="Delete conversion and files"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {totalPages > 1 && (
                  <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3">
                    <p className="text-xs text-slate-500">
                      Page {jobs.page} of {totalPages} · {jobs.total} total
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPage((value) => Math.max(1, value - 1))}
                        disabled={page <= 1}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        Previous
                      </button>
                      <button
                        type="button"
                        onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                        disabled={page >= totalPages}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        Next
                        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {/* Account settings */}
        <section className="mt-10">
          <h2 className="text-2xl font-bold">Account settings</h2>
          <div className="mt-4 grid gap-6 lg:grid-cols-2">
            <form onSubmit={handleProfile} className="card p-6">
              <h3 className="flex items-center gap-2 text-lg font-bold">
                <UserRound className="h-5 w-5 text-brand-600" aria-hidden="true" />
                Profile
              </h3>
              <div className="mt-4 space-y-4">
                <div>
                  <label className="label" htmlFor="profile-email">Email address</label>
                  <input id="profile-email" type="email" className="input bg-slate-50" value={user?.email ?? ""} disabled />
                  <p className="mt-1.5 text-xs text-slate-500">Your sign-in email cannot be changed here.</p>
                </div>
                <div>
                  <label className="label" htmlFor="profile-name">Full name</label>
                  <input
                    id="profile-name"
                    type="text"
                    className="input"
                    maxLength={120}
                    placeholder="Your name"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                  />
                </div>
                {profileError && <p className="text-sm font-medium text-red-700" role="alert">{profileError}</p>}
                {profileMessage && (
                  <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-700" role="status">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    {profileMessage}
                  </p>
                )}
                <button type="submit" className="btn-primary" disabled={savingProfile}>
                  {savingProfile ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" aria-hidden="true" />}
                  Save changes
                </button>
              </div>
            </form>

            <form onSubmit={handlePassword} className="card p-6">
              <h3 className="flex items-center gap-2 text-lg font-bold">
                <KeyRound className="h-5 w-5 text-brand-600" aria-hidden="true" />
                Change password
              </h3>
              <div className="mt-4 space-y-4">
                <div>
                  <label className="label" htmlFor="current-password">Current password</label>
                  <input
                    id="current-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    className="input"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="new-password">New password</label>
                    <input
                      id="new-password"
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      className="input"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="confirm-new-password">Confirm new password</label>
                    <input
                      id="confirm-new-password"
                      type="password"
                      required
                      minLength={8}
                      autoComplete="new-password"
                      className="input"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                    />
                  </div>
                </div>
                {passwordError && <p className="text-sm font-medium text-red-700" role="alert">{passwordError}</p>}
                {passwordMessage && (
                  <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-700" role="status">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    {passwordMessage}
                  </p>
                )}
                <button type="submit" className="btn-secondary" disabled={savingPassword}>
                  {savingPassword ? <Spinner className="h-4 w-4" /> : <KeyRound className="h-4 w-4" aria-hidden="true" />}
                  Update password
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </>
  );
}
