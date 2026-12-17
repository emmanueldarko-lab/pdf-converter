import { useMemo } from "react";
import { ArrowRight, BookOpen } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { Seo, SITE_URL } from "../components/common/Seo";
import { Breadcrumbs, breadcrumbJsonLd } from "../components/common/Breadcrumbs";
import { BLOG_BY_SLUG, BLOG_POSTS } from "../data/blog";
import { TOOL_BY_SLUG } from "../data/tools";
import { ToolIcon } from "../components/common/ToolIcon";
import { formatDate } from "../utils/format";

export function BlogPage() {
  const crumbs = [{ label: "Resources" }];
  const jsonLd = useMemo(
    () => [
      breadcrumbJsonLd(crumbs),
      {
        "@context": "https://schema.org",
        "@type": "Blog",
        name: "PDF Master Resources",
        url: `${SITE_URL}/blog`,
        blogPost: BLOG_POSTS.map((post) => ({
          "@type": "BlogPosting",
          headline: post.title,
          url: `${SITE_URL}/blog/${post.slug}`,
          datePublished: post.publishedAt,
        })),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return (
    <>
      <Seo
        title="PDF Guides & Document Tips – PDF Master Resources"
        description="Practical guides on converting PDF to Word, PowerPoint and JPG, compressing, merging, splitting and protecting PDF files. Learn how to work with documents efficiently."
        path="/blog"
        jsonLd={jsonLd}
      />
      <div className="container-page py-8 lg:py-12">
        <Breadcrumbs items={crumbs} />
        <div className="max-w-3xl">
          <span className="chip">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Resources
          </span>
          <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">PDF Master Resources &amp; Guides</h1>
          <p className="mt-3 text-base leading-7 text-slate-600">
            Clear, practical articles about PDF conversion, document organisation and file security. Each guide links
            to the tool that does the job in one click.
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {BLOG_POSTS.map((post) => {
            const tool = TOOL_BY_SLUG[post.toolSlug];
            return (
              <article key={post.slug} className="card group flex flex-col p-6 transition hover:border-brand-200 hover:shadow-md">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
                  {formatDate(post.publishedAt)} · {post.readMinutes} min read
                </p>
                <h2 className="mt-2 text-lg font-bold leading-snug">
                  <Link to={`/blog/${post.slug}`} className="group-hover:text-brand-700">
                    {post.title}
                  </Link>
                </h2>
                <p className="mt-2 flex-1 text-sm leading-6 text-slate-600">{post.description}</p>
                <div className="mt-5 flex items-center justify-between gap-3">
                  {tool && (
                    <Link to={`/${tool.slug}`} className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-brand-700">
                      <ToolIcon tool={tool} size="sm" />
                      {tool.name}
                    </Link>
                  )}
                  <Link
                    to={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800"
                  >
                    Read
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </>
  );
}

export function BlogPostPage() {
  const { slug } = useParams();
  const post = slug ? BLOG_BY_SLUG[slug] : undefined;

  if (!post) {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="text-3xl font-bold">Article not found</h1>
        <p className="mt-3 text-slate-600">This guide may have moved or no longer exists.</p>
        <Link to="/blog" className="btn-primary mt-6">Browse all guides</Link>
      </div>
    );
  }

  const tool = TOOL_BY_SLUG[post.toolSlug];
  const crumbs = [
    { label: "Resources", to: "/blog" },
    { label: post.title },
  ];
  const related = BLOG_POSTS.filter((item) => item.slug !== post.slug).slice(0, 3);

  const jsonLd = [
    breadcrumbJsonLd(crumbs),
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: post.title,
      description: post.description,
      datePublished: post.publishedAt,
      dateModified: post.publishedAt,
      author: { "@type": "Organization", name: "PDF Master Editorial Team" },
      publisher: { "@type": "Organization", name: "PDF Master" },
      mainEntityOfPage: `${SITE_URL}/blog/${post.slug}`,
    },
  ];

  return (
    <>
      <Seo
        title={post.seoTitle}
        description={post.description}
        path={`/blog/${post.slug}`}
        type="article"
        jsonLd={jsonLd}
      />
      <div className="container-page py-8 lg:py-12">
        <Breadcrumbs items={crumbs} />
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
          <article className="min-w-0">
            <p className="text-sm font-semibold text-brand-600">
              {formatDate(post.publishedAt)} · {post.readMinutes} min read · By the PDF Master Editorial Team
            </p>
            <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">{post.title}</h1>
            <p className="mt-4 text-lg leading-8 text-slate-600">{post.description}</p>

            <div className="mt-8 space-y-8">
              {post.sections.map((section, index) => (
                <section key={section.heading ?? `section-${index}`}>
                  {section.heading && <h2 className="text-2xl font-bold">{section.heading}</h2>}
                  {section.paragraphs?.map((paragraph) => (
                    <p key={paragraph.slice(0, 48)} className="mt-4 text-base leading-8 text-slate-700">
                      {paragraph}
                    </p>
                  ))}
                  {section.bullets && (
                    <ul className="mt-4 space-y-2.5">
                      {section.bullets.map((bullet) => (
                        <li key={bullet} className="flex items-start gap-3 text-base leading-7 text-slate-700">
                          <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {section.steps && (
                    <ol className="mt-4 space-y-3">
                      {section.steps.map((step, stepIndex) => (
                        <li key={step} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                            {stepIndex + 1}
                          </span>
                          <span className="text-sm leading-6 text-slate-700">{step}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </section>
              ))}
            </div>

            {tool && (
              <div className="mt-10 rounded-2xl border border-brand-100 bg-brand-50 p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <ToolIcon tool={tool} />
                    <div>
                      <h2 className="text-lg font-bold">Try it now: {tool.name}</h2>
                      <p className="mt-0.5 text-sm text-slate-600">{tool.cardDescription}</p>
                    </div>
                  </div>
                  <Link to={`/${tool.slug}`} className="btn-primary shrink-0">
                    Open {tool.name}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            )}

            <div className="mt-12 border-t border-slate-200 pt-8">
              <h2 className="text-2xl font-bold">Related guides</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {related.map((item) => (
                  <Link key={item.slug} to={`/blog/${item.slug}`} className="card p-4 transition hover:border-brand-200 hover:shadow-md">
                    <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">{item.readMinutes} min read</p>
                    <p className="mt-1.5 text-sm font-bold leading-snug text-slate-900">{item.title}</p>
                  </Link>
                ))}
              </div>
            </div>
          </article>

          <aside className="space-y-5">
            <div className="card p-5">
              <h2 className="text-base font-bold">Tools mentioned in this guide</h2>
              {tool && (
                <Link to={`/${tool.slug}`} className="mt-3 flex items-center gap-3 rounded-xl p-2 transition hover:bg-slate-50">
                  <ToolIcon tool={tool} size="sm" />
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{tool.name}</p>
                    <p className="text-xs text-slate-500">Open the free tool</p>
                  </div>
                </Link>
              )}
              <Link to="/tools" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800">
                All PDF tools
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            <div className="card p-5">
              <h2 className="text-base font-bold">Keep reading</h2>
              <ul className="mt-3 space-y-2.5">
                {related.map((item) => (
                  <li key={item.slug}>
                    <Link to={`/blog/${item.slug}`} className="text-sm font-medium text-slate-700 hover:text-brand-700">
                      {item.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
