import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  FilePlus2,
  FileText,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
  UploadCloud,
  X,
} from "lucide-react";
import type { Job, ToolConfig } from "../../types";
import { absoluteUrl, api, ApiError } from "../../services/api";
import { formatBytes, formatDateTime } from "../../utils/format";

interface SelectedFile {
  id: string;
  file: File;
}

interface ConverterProps {
  tool: ToolConfig;
  initialFiles?: File[];
}

type Phase = "idle" | "submitting" | "processing" | "done" | "failed";

function buildDefaultOptions(tool: ToolConfig): Record<string, string> {
  const values: Record<string, string> = {};
  for (const field of tool.fields) {
    values[field.key] = field.defaultValue ?? "";
  }
  return values;
}

export function Converter({ tool, initialFiles }: ConverterProps) {
  const [files, setFiles] = useState<SelectedFile[]>([]);
  const [options, setOptions] = useState<Record<string, string>>(() => buildDefaultOptions(tool));
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const initialised = useRef(false);

  const allowedExtensions = useMemo(
    () =>
      tool.accept
        .split(",")
        .map((part) => part.trim().toLowerCase())
        .filter((part) => part.startsWith(".")),
    [tool.accept],
  );

  const addFiles = useCallback(
    (incoming: File[]) => {
      setError(null);
      const accepted: File[] = [];
      for (const file of incoming) {
        const extension = `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`;
        if (!allowedExtensions.includes(extension)) {
          setError(`"${file.name}" is not supported. Please upload ${tool.acceptLabel} files.`);
          continue;
        }
        if (file.size === 0) {
          setError(`"${file.name}" is empty. Please choose a valid file.`);
          continue;
        }
        accepted.push(file);
      }
      if (accepted.length === 0) return;

      setFiles((current) => {
        const mapped = accepted.map((file) => ({ id: crypto.randomUUID(), file }));
        if (!tool.multiple) return mapped.slice(0, 1);
        const merged = [...current, ...mapped];
        if (merged.length > 20) {
          setError("You can upload a maximum of 20 files at once.");
          return merged.slice(0, 20);
        }
        return merged;
      });
      setPhase("idle");
      setJob(null);
    },
    [allowedExtensions, tool.acceptLabel, tool.multiple],
  );

  useEffect(() => {
    if (initialised.current) return;
    initialised.current = true;
    if (initialFiles && initialFiles.length > 0) addFiles(initialFiles);
  }, [initialFiles, addFiles]);

  const removeFile = (id: string) => {
    setFiles((current) => current.filter((item) => item.id !== id));
    setError(null);
  };

  const moveFile = (index: number, direction: -1 | 1) => {
    setFiles((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const copy = [...current];
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  };

  const reset = () => {
    setFiles([]);
    setJob(null);
    setPhase("idle");
    setError(null);
    setConfirmPassword("");
    setOptions(buildDefaultOptions(tool));
  };

  const retry = () => {
    setJob(null);
    setPhase("idle");
    setError(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (files.length === 0) {
      setError("Please add at least one file to convert.");
      return;
    }
    if (files.length < tool.minFiles) {
      setError(`This tool needs at least ${tool.minFiles} files.`);
      return;
    }
    const missing = tool.fields.find(
      (field) => field.required && field.showIf?.(options) !== false && !options[field.key]?.trim(),
    );
    if (missing) {
      setError(`Please fill in "${missing.label}".`);
      return;
    }
    if (tool.confirmPassword) {
      if ((options.password ?? "").length < 6) {
        setError("Please choose a password with at least 6 characters.");
        return;
      }
      if (options.password !== confirmPassword) {
        setError("The passwords do not match.");
        return;
      }
    }

    setPhase("submitting");
    try {
      const form = new FormData();
      for (const item of files) form.append("files", item.file, item.file.name);
      form.append("options", JSON.stringify(options));
      const created = await api.postForm<Job>(tool.endpoint, form);
      setJob(created);
      setPhase("processing");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      setPhase("idle");
    }
  };

  useEffect(() => {
    if (!job || (job.status !== "queued" && job.status !== "processing")) return;
    let cancelled = false;
    let timer: number | undefined;

    const poll = async () => {
      try {
        const latest = await api.get<Job>(`/jobs/${job.id}`);
        if (cancelled) return;
        setJob(latest);
        if (latest.status === "completed") {
          setPhase("done");
          return;
        }
        if (latest.status === "failed") {
          setPhase("failed");
          return;
        }
        timer = window.setTimeout(poll, 900);
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof ApiError
            ? err.message
            : "Lost connection to the server while checking progress. Retrying…",
        );
        timer = window.setTimeout(poll, 2500);
      }
    };

    timer = window.setTimeout(poll, 500);
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.id, job?.status]);

  const busy = phase === "submitting" || phase === "processing";
  const visibleFields = tool.fields.filter((field) => !field.showIf || field.showIf(options));

  return (
    <section id="converter" className="card overflow-hidden">
      <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <FileText className="h-4 w-4 text-brand-600" aria-hidden="true" />
            {tool.name} converter
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              Secure processing
            </span>
            <span className="hidden items-center gap-1.5 sm:inline-flex">
              <Lock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              Auto-deleted files
            </span>
          </div>
        </div>
      </div>

      <div className="px-5 py-6 sm:px-7">
        {phase === "done" && job ? (
          <ResultPanel job={job} tool={tool} onReset={reset} />
        ) : phase === "failed" && job ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" aria-hidden="true" />
              <div>
                <h3 className="text-lg font-semibold text-red-900">Conversion failed</h3>
                <p className="mt-1 text-sm leading-6 text-red-800">
                  {job.error ?? "The document could not be converted. Please try a different file."}
                </p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={retry} className="btn-primary">
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Try again
              </button>
              <button type="button" onClick={reset} className="btn-secondary">
                Start over
              </button>
            </div>
          </div>
        ) : phase === "processing" || phase === "submitting" ? (
          <ProgressPanel job={job} phase={phase} />
        ) : (
          <form onSubmit={submit} className="space-y-6">
            <div>
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  addFiles(Array.from(event.dataTransfer.files));
                }}
                className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition ${
                  dragging ? "border-brand-500 bg-brand-50" : "border-slate-300 bg-slate-50/60 hover:border-brand-400 hover:bg-brand-50/40"
                }`}
              >
                <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
                  <UploadCloud className="h-7 w-7 text-brand-600" aria-hidden="true" />
                </span>
                <p className="mt-4 text-base font-semibold text-slate-900">
                  {tool.multiple ? "Drag & drop your files here" : `Drag & drop your ${tool.acceptLabel} here`}
                </p>
                <p className="mt-1 text-sm text-slate-500">or</p>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="btn-primary mt-3"
                >
                  <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                  Browse Files
                </button>
                <input
                  ref={inputRef}
                  type="file"
                  accept={tool.accept}
                  multiple={tool.multiple}
                  className="sr-only"
                  onChange={(event) => {
                    if (event.target.files) addFiles(Array.from(event.target.files));
                    event.target.value = "";
                  }}
                />
                <p className="mt-3 text-xs text-slate-500">
                  {tool.acceptLabel} · up to 25 MB per file · files are deleted automatically
                </p>
              </div>

              {files.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {files.map((item, index) => (
                    <li
                      key={item.id}
                      className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
                    >
                      <FileText className="h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-900">{item.file.name}</p>
                        <p className="text-xs text-slate-500">{formatBytes(item.file.size)}</p>
                      </div>
                      {tool.multiple && files.length > 1 && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveFile(index, -1)}
                            disabled={index === 0}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                            aria-label="Move file up"
                          >
                            <ArrowUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveFile(index, 1)}
                            disabled={index === files.length - 1}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                            aria-label="Move file down"
                          >
                            <ArrowDown className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => removeFile(item.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        aria-label={`Remove ${item.file.name}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {tool.multiple && (
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:text-brand-800"
                >
                  <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                  Add more files
                </button>
              )}
            </div>

            {visibleFields.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-5">
                <h3 className="text-sm font-semibold text-slate-900">Conversion settings</h3>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {visibleFields.map((field) => (
                    <div key={field.key} className={field.type === "password" ? "sm:col-span-2" : ""}>
                      <label className="label" htmlFor={`field-${field.key}`}>
                        {field.label}
                        {field.required && <span className="ml-1 text-red-500">*</span>}
                      </label>
                      {field.type === "select" ? (
                        <select
                          id={`field-${field.key}`}
                          className="input"
                          value={options[field.key] ?? ""}
                          onChange={(event) =>
                            setOptions((current) => ({ ...current, [field.key]: event.target.value }))
                          }
                        >
                          {field.options?.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={`field-${field.key}`}
                          type={field.type === "password" ? "password" : "text"}
                          className="input"
                          value={options[field.key] ?? ""}
                          placeholder={field.placeholder}
                          autoComplete={field.type === "password" ? "new-password" : "off"}
                          onChange={(event) =>
                            setOptions((current) => ({ ...current, [field.key]: event.target.value }))
                          }
                        />
                      )}
                      {field.help && <p className="mt-1.5 text-xs leading-5 text-slate-500">{field.help}</p>}
                    </div>
                  ))}
                  {tool.confirmPassword && (
                    <div className="sm:col-span-2">
                      <label className="label" htmlFor="confirm-password">
                        Confirm password <span className="ml-1 text-red-500">*</span>
                      </label>
                      <input
                        id="confirm-password"
                        type="password"
                        className="input"
                        value={confirmPassword}
                        autoComplete="new-password"
                        onChange={(event) => setConfirmPassword(event.target.value)}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" className="btn-primary min-w-[180px]" disabled={busy}>
                Convert {tool.name}
              </button>
              <p className="text-xs text-slate-500">
                No registration required. Your files are processed securely and removed automatically.
              </p>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

function ProgressPanel({ job, phase }: { job: Job | null; phase: Phase }) {
  const progress = job?.progress ?? 0;
  const message = job?.message ?? (phase === "submitting" ? "Uploading your files…" : "Queued for processing");
  return (
    <div className="py-6">
      <div className="mx-auto flex max-w-xl flex-col items-center text-center">
        <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50">
          <Loader2 className="h-8 w-8 animate-spin text-brand-600" aria-hidden="true" />
        </span>
        <h3 className="mt-5 text-xl font-bold text-slate-900">Processing your document</h3>
        <p className="mt-1 text-sm text-slate-500">
          {job ? `Job ${job.id.slice(0, 8)} · ` : ""}
          {message}
        </p>
        <div className="mt-6 w-full">
          <div className="flex items-center justify-between text-xs font-medium text-slate-600">
            <span>Progress</span>
            <span>{progress}%</span>
          </div>
          <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="progress-stripes h-full rounded-full bg-brand-600 transition-all duration-500"
              style={{ width: `${Math.max(progress, 3)}%` }}
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
            />
          </div>
        </div>
        <p className="mt-4 text-xs text-slate-500">
          This is real server progress — keep this page open. Large documents can take a little longer.
        </p>
      </div>
    </div>
  );
}

function ResultPanel({ job, tool, onReset }: { job: Job; tool: ToolConfig; onReset: () => void }) {
  const primary = job.outputs[0];
  return (
    <div className="py-2">
      <div className="flex items-start gap-3">
        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50">
          <CheckCircle2 className="h-6 w-6 text-emerald-600" aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-xl font-bold text-slate-900">Conversion complete</h3>
          <p className="mt-1 text-sm text-slate-500">
            {tool.outputLabel} · {formatBytes(job.output_size)} · ready to download
          </p>
        </div>
      </div>

      {job.note && (
        <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-6 text-slate-600">
          {job.note}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        {primary && (
          <a href={absoluteUrl(primary.download_url)} className="btn-primary" download>
            <Download className="h-4 w-4" aria-hidden="true" />
            Download {primary.label ?? primary.filename}
          </a>
        )}
        <button type="button" onClick={onReset} className="btn-secondary">
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Convert Another File
        </button>
      </div>

      {job.outputs.length > 1 && (
        <div className="mt-6">
          <h4 className="text-sm font-semibold text-slate-900">All generated files</h4>
          <ul className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
            {job.outputs.map((output) => (
              <li key={output.id} className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{output.label ?? output.filename}</p>
                  <p className="text-xs text-slate-500">
                    {output.filename} · {formatBytes(output.size)}
                  </p>
                </div>
                <a
                  href={absoluteUrl(output.download_url)}
                  className="btn-secondary px-3 py-2 text-xs"
                  download
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-5 text-xs text-slate-500">
        Available until {formatDateTime(job.expires_at)}. Files are deleted automatically after that time.
      </p>
    </div>
  );
}
