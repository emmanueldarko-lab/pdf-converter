import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Seo } from "../components/common/Seo";
import { Breadcrumbs, breadcrumbJsonLd } from "../components/common/Breadcrumbs";
import { ToolCard } from "../components/common/ToolCard";
import { CONVERT_TOOLS, PDF_TOOLS, TOOLS } from "../data/tools";

export function ToolsPage() {
  const crumbs = [{ label: "All PDF Tools" }];
  const jsonLd = useMemo(
    () => [
      breadcrumbJsonLd(crumbs),
      {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: "PDF Master tools",
        itemListElement: TOOLS.map((tool, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: tool.name,
          url: `https://pdfmaster.app/${tool.slug}`,
        })),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return (
    <>
      <Seo
        title="All PDF Tools – Free Online Document Tools | PDF Master"
        description="Explore all PDF Master tools: PDF to Word, PDF to PowerPoint, Word to PDF, PowerPoint to PDF, PDF to JPG, JPG to PDF, merge, split, compress, rotate, protect and extract PDF pages."
        path="/tools"
        jsonLd={jsonLd}
      />
      <div className="container-page py-8 lg:py-12">
        <Breadcrumbs items={crumbs} />
        <div className="max-w-3xl">
          <span className="chip">PDF Master toolkit</span>
          <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">All PDF Tools</h1>
          <p className="mt-3 text-base leading-7 text-slate-600">
            Twelve professional tools for converting, organising and protecting your documents. Every tool runs a
            real conversion on the server, works on any device and needs no installation.
          </p>
        </div>

        <section className="mt-10">
          <h2 className="text-2xl font-bold">Convert documents</h2>
          <p className="mt-1 text-sm text-slate-600">Change between PDF, Word, PowerPoint and image formats.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CONVERT_TOOLS.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} />
            ))}
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-2xl font-bold">Organise &amp; protect PDFs</h2>
          <p className="mt-1 text-sm text-slate-600">Merge, split, compress, rotate, password-protect and extract pages.</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PDF_TOOLS.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} />
            ))}
          </div>
        </section>

        <section className="mt-14">
          <h2 className="text-2xl font-bold">Which tool do I need?</h2>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">Task</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Tool</th>
                  <th scope="col" className="px-5 py-3 font-semibold">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {TOOLS.map((tool) => (
                  <tr key={tool.slug} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 text-slate-600">{tool.cardDescription}</td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <Link to={`/${tool.slug}`} className="font-semibold text-brand-700 hover:text-brand-800">
                        {tool.name}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">{tool.outputLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
