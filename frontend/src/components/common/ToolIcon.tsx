import {
  FileInput,
  FileText,
  Image,
  Images,
  Lock,
  Merge,
  Minimize2,
  Presentation,
  RotateCw,
  Scissors,
  Split,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ToolConfig } from "../../types";

const ICONS: Record<ToolConfig["icon"], LucideIcon> = {
  "file-word": FileText,
  presentation: Presentation,
  "file-text": FileText,
  "file-input": FileInput,
  image: Image,
  images: Images,
  merge: Merge,
  split: Split,
  compress: Minimize2,
  rotate: RotateCw,
  lock: Lock,
  scissors: Scissors,
};

const COLORS: Record<ToolConfig["icon"], string> = {
  "file-word": "bg-blue-50 text-blue-600",
  presentation: "bg-orange-50 text-orange-600",
  "file-text": "bg-sky-50 text-sky-600",
  "file-input": "bg-rose-50 text-rose-600",
  image: "bg-emerald-50 text-emerald-600",
  images: "bg-teal-50 text-teal-600",
  merge: "bg-indigo-50 text-indigo-600",
  split: "bg-violet-50 text-violet-600",
  compress: "bg-amber-50 text-amber-600",
  rotate: "bg-cyan-50 text-cyan-600",
  lock: "bg-slate-100 text-slate-700",
  scissors: "bg-pink-50 text-pink-600",
};

export function ToolIcon({ tool, size = "md" }: { tool: ToolConfig; size?: "sm" | "md" | "lg" }) {
  const Icon = ICONS[tool.icon];
  const box = size === "lg" ? "h-14 w-14 rounded-2xl" : size === "sm" ? "h-9 w-9 rounded-lg" : "h-12 w-12 rounded-xl";
  const glyph = size === "lg" ? "h-7 w-7" : size === "sm" ? "h-4.5 w-4.5" : "h-6 w-6";
  return (
    <span className={`inline-flex shrink-0 items-center justify-center ${box} ${COLORS[tool.icon]}`} aria-hidden="true">
      <Icon className={glyph} strokeWidth={1.9} />
    </span>
  );
}
