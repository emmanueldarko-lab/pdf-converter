import { Link } from "react-router-dom";

interface LogoProps {
  variant?: "default" | "light";
  showTagline?: boolean;
  className?: string;
}

export function Logo({ variant = "default", showTagline = false, className = "" }: LogoProps) {
  const isLight = variant === "light";
  return (
    <Link to="/" className={`group inline-flex items-center gap-2.5 ${className}`} aria-label="PDF Master home">
      <span className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-600 shadow-sm transition group-hover:bg-brand-700">
        <svg viewBox="0 0 40 40" className="h-10 w-10" aria-hidden="true">
          <path
            d="M13 8.5h9.2L29 15.3V29a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 11 29V11a2.5 2.5 0 0 1 2-2.45Z"
            fill="#ffffff"
          />
          <path d="M22 8.5v5.2a1.6 1.6 0 0 0 1.6 1.6H29" fill="#bfdbfe" />
          <path
            d="m15.5 23.4 3.1 3.1 6-6.2"
            stroke="#2563eb"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-lg font-extrabold tracking-tight">
          <span className={isLight ? "text-white" : "text-brand-600"}>PDF</span>{" "}
          <span className={isLight ? "text-brand-100" : "text-slate-900"}>Master</span>
        </span>
        {showTagline && (
          <span className={`mt-1 text-[11px] font-medium ${isLight ? "text-slate-400" : "text-slate-500"}`}>
            Master Your Documents.
          </span>
        )}
      </span>
    </Link>
  );
}
