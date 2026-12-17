import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { ToolConfig } from "../../types";
import { ToolIcon } from "./ToolIcon";

export function ToolCard({ tool }: { tool: ToolConfig }) {
  return (
    <Link
      to={`/${tool.slug}`}
      className="card group flex flex-col p-5 transition duration-200 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md"
    >
      <ToolIcon tool={tool} />
      <h3 className="mt-4 text-base font-bold text-slate-900">{tool.name}</h3>
      <p className="mt-1.5 flex-1 text-sm leading-6 text-slate-600">{tool.cardDescription}</p>
      <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
        Use tool
        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </Link>
  );
}
