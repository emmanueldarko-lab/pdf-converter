import { useMemo, useState } from "react";
import { ArrowRight, BookOpen, ShieldCheck, Sparkles } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import type { ToolConfig } from "../types";
import { TOOL_BY_SLUG } from "../data/tools";
import { BLOG_BY_SLUG } from "../data/blog";
import { Seo, SITE_URL } from "../components/common/Seo";
import { Breadcrumbs, breadcrumbJsonLd } from "../components/common/Breadcrumbs";
import { ToolIcon } from "../components/common/ToolIcon";
import { ToolCard } from "../components/common/ToolCard";
import { FaqAccordion } from "../components/common/FaqAccordion";
import { Converter } from "../components/converter/Converter";
import { takePendingFiles } from "../services/handoff";
import { formatDate } from "../utils/format";

export function ToolPage({ tool: toolProp }: { tool?: ToolConfig }) {
  const params = useParams();
  const tool = toolProp ?? (params.slug ? TOOL_BY_SLUG[params.slug] : undefined);
  const [initialFiles] = useState<File[]>(() => takePendingFiles());

  if (!tool) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-3xl font-bold">Tool not found</h1>
        <p className="mt-3 text-slate-600">The tool you are looking for does not exist.</p>
        <Link to="/tools" className="btn-primary mt-6">Browse all PDF tools</Link>
      </div>
    );
  }

  return <ToolPageContent tool={tool} initialFiles={initialFiles} />;
}

function ToolPageContent({ tool, initialFiles }: { tool: ToolConfig; initialFiles: File[] }) {
  const crumbs = [
    { label: "All PDF Tools", to: "/tools" },
    { label: tool.name },
  ];

  const jsonLd = useMemo(
    () => [
      breadcrumbJsonLd(crumbs),
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: tool.faqs.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      },
      {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: `${tool.name} – PDF Master`,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Any",
        url: `${SITE_URL}/${tool.slug}`,
        description: tool.seoDescription,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tool.slug],
  );

  const relatedTools = tool.related.map((slug) => TOOL_BY_SLUG[slug]).filter(Boolean);
  const articles = tool.blogSlugs.map((slug) => BLOG_BY_SLUG[slug]).filter(Boolean);

  return (
    <>
      <Seo title={tool.seoTitle} description={tool.seoDescription} path={`/${tool.slug}`} jsonLd={jsonLd} />

      <div className="container-page py-8 lg:py-10">
        <Breadcrumbs items={crumbs} />

        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <ToolIcon tool={tool} size="lg" />
              <div>
                <h1 className="text-3xl font-extrabold leading-tight sm:text-4xl">{tool.h1}</h1>
                <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">{tool.intro}</p>
              </div>
            </div>

            <div className="mt-8">
              <Converter tool={tool} initialFiles={initialFiles} />
            </div>

            <div className="mt-10 space-y-8">
              {tool.sections.map((section) => (
                <section key={section.heading}>
                  <h2 className="text-2xl font-bold">{section.heading}</h2>
                  {section.paragraphs?.map((paragraph) => (
                    <p key={paragraph.slice(0, 40)} className="mt-3 text-base leading-7 text-slate-600">
                      {paragraph}
                    </p>
                  ))}
                  {section.bullets && (
                    <ul className="mt-4 space-y-2">
                      {section.bullets.map((bullet) => (
                        <li key={bullet} className="flex items-start gap-2.5 text-base leading-7 text-slate-600">
                          <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
                          {bullet}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}
            </div>

            <section className="mt-12">
              <h2 className="text-2xl font-bold">Frequently asked questions about {tool.shortName}</h2>
              <div className="mt-4">
                <FaqAccordion items={tool.faqs} />
              </div>
            </section>

            {articles.length > 0 && (
              <section className="mt-12">
                <h2 className="text-2xl font-bold">Related guides</h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {articles.map((article) => (
                    <Link
                      key={article.slug}
                      to={`/blog/${article.slug}`}
                      className="card group p-5 transition hover:border-brand-200 hover:shadow-md"
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand-600">
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        {article.readMinutes} min read
                      </span>
                      <h3 className="mt-2 text-base font-bold group-hover:text-brand-700">{article.title}</h3>
                      <p className="mt-1.5 text-sm leading-6 text-slate-600">{article.description}</p>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="space-y-5">
            <div className="card p-5">
              <h2 className="text-base font-bold">How to use {tool.shortName}</h2>
              <ol className="mt-4 space-y-4">
                {tool.steps.map((step, index) => (
                  <li key={step.title} className="flex gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{step.title}</p>
                      <p className="mt-0.5 text-sm leading-6 text-slate-600">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="card p-5">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                Your privacy
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Files are validated before processing and deleted automatically after the retention period.
                No account is needed to use this tool.
              </p>
              <Link to="/privacy" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800">
                Read our privacy policy
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="card p-5">
              <h2 className="flex items-center gap-2 text-base font-bold">
                <Sparkles className="h-5 w-5 text-brand-600" aria-hidden="true" />
                Related tools
              </h2>
              <ul className="mt-3 space-y-1">
                {relatedTools.map((related) => (
                  <li key={related.slug}>
                    <Link
                      to={`/${related.slug}`}
                      className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition hover:bg-slate-50"
                    >
                      <ToolIcon tool={related} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800">{related.name}</p>
                        <p className="truncate text-xs text-slate-500">{related.outputLabel}</p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>

        <section className="mt-16 border-t border-slate-200 pt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-2xl font-bold">More PDF tools</h2>
            <Link to="/tools" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800">
              View all tools
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {relatedTools.map((related) => (
              <ToolCard key={related.slug} tool={related} />
            ))}
          </div>
        </section>

        <p className="mt-10 text-xs text-slate-400">Last updated: {formatDate(new Date().toISOString())}</p>
      </div>
    </>
  );
}
