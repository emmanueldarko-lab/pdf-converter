import { useMemo, useState } from "react";
import {
  ArrowRight,
  CloudUpload,
  FileCheck2,
  Gauge,
  Layers,
  MonitorSmartphone,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Wand2,
  Zap,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Seo, SITE_URL } from "../components/common/Seo";
import { ToolCard } from "../components/common/ToolCard";
import { FaqAccordion } from "../components/common/FaqAccordion";
import { TOOLS } from "../data/tools";
import { BLOG_POSTS } from "../data/blog";
import { setPendingFiles } from "../services/handoff";
import { formatDate } from "../utils/format";
import type { ToolFaq } from "../types";

const HOME_FAQS: ToolFaq[] = [
  {
    question: "Is PDF Master free to use?",
    answer:
      "Yes. All core tools — including PDF to Word, PDF to PowerPoint, merge, split, compress and more — are free to use without creating an account. A Pro plan with larger uploads and higher daily limits is planned for heavy users.",
  },
  {
    question: "Do I need to register before converting a file?",
    answer:
      "No. You can upload and convert documents anonymously. Creating a free account is optional and adds a dashboard with your conversion history and usage statistics.",
  },
  {
    question: "Are my documents safe and private?",
    answer:
      "Files are validated before processing, transferred securely and used only for your conversion. Converted files are deleted automatically after the retention period (60 minutes by default), and you can delete a file sooner with one click.",
  },
  {
    question: "Which file types can I convert?",
    answer:
      "PDF Master converts PDF to Word (DOCX), PDF to PowerPoint (PPTX), PDF to JPG, Word to PDF, PowerPoint to PDF and JPG/PNG/WebP to PDF. It also merges, splits, compresses, rotates, protects and extracts pages from PDFs.",
  },
  {
    question: "Does PDF Master work on phones and tablets?",
    answer:
      "Yes. The entire interface is responsive and works in modern desktop and mobile browsers. No software or plugin installation is required.",
  },
  {
    question: "What is the maximum file size?",
    answer:
      "Free users can upload files up to 25 MB each and run up to 20 conversions per day. Pro users get uploads up to 100 MB and 500 conversions per day. PDFs up to 500 pages are supported.",
  },
];

const WHY = [
  {
    icon: Wand2,
    title: "Easy to use",
    text: "A clean, focused interface with three steps: upload, choose settings, download. No manuals or tutorials needed.",
  },
  {
    icon: Zap,
    title: "Fast document processing",
    text: "Real conversion engines on the server, with live progress so you always know what is happening.",
  },
  {
    icon: ShieldCheck,
    title: "Secure document handling",
    text: "Files are validated, stored with randomised identifiers and deleted automatically after processing.",
  },
  {
    icon: MonitorSmartphone,
    title: "No software installation",
    text: "Everything runs in your browser. Nothing to install, update or maintain on your computer.",
  },
  {
    icon: Layers,
    title: "Accessible from any device",
    text: "Desktop, laptop, tablet or phone — PDF Master adapts to your screen and stays fast.",
  },
  {
    icon: Sparkles,
    title: "Free basic conversion tools",
    text: "Start converting immediately without registration. Upgrade only if you need larger files and higher limits.",
  },
];

const STEPS = [
  {
    icon: UploadCloud,
    title: "Upload your document",
    text: "Drag and drop a file or browse from your device. We validate the format and size automatically.",
  },
  {
    icon: Gauge,
    title: "Select conversion settings",
    text: "Choose page ranges, quality, slide layout or OCR mode — only the options relevant to your tool.",
  },
  {
    icon: FileCheck2,
    title: "Download your converted document",
    text: "Watch real processing progress, then download the result. Files are deleted automatically afterwards.",
  },
];

function HeroUpload() {
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleFiles = (incoming: File[]) => {
    if (incoming.length === 0) return;
    setError(null);
    const extensions = incoming.map((file) => `.${file.name.split(".").pop()?.toLowerCase() ?? ""}`);
    const first = extensions[0];
    const allImages = extensions.every((ext) => [".jpg", ".jpeg", ".png", ".webp"].includes(ext));

    let target = "";
    if (first === ".pdf" && incoming.length > 1 && extensions.every((ext) => ext === ".pdf")) target = "/merge-pdf";
    else if (first === ".pdf") target = "/pdf-to-word";
    else if (first === ".docx") target = "/word-to-pdf";
    else if (first === ".pptx") target = "/powerpoint-to-pdf";
    else if (allImages) target = "/jpg-to-pdf";

    if (!target) {
      setError("Please upload a PDF, Word (.docx), PowerPoint (.pptx) or image (JPG, PNG, WebP) file.");
      return;
    }
    setPendingFiles(incoming);
    navigate(target);
  };

  return (
    <div className="mt-10">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          handleFiles(Array.from(event.dataTransfer.files));
        }}
        className={`rounded-3xl border-2 border-dashed bg-white/90 p-6 text-center shadow-lg shadow-brand-900/5 backdrop-blur transition sm:p-8 ${
          dragging ? "border-brand-500 bg-brand-50" : "border-brand-200 hover:border-brand-400"
        }`}
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-sm">
          <CloudUpload className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-4 text-lg font-bold text-slate-900">Drop your document here to get started</p>
        <p className="mt-1 text-sm text-slate-500">
          PDF, Word, PowerPoint, JPG, PNG or WebP · we will open the right tool for you
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <label className="btn-primary cursor-pointer">
            <UploadCloud className="h-4 w-4" aria-hidden="true" />
            Choose a file
            <input
              type="file"
              className="sr-only"
              multiple
              accept=".pdf,.docx,.pptx,.jpg,.jpeg,.png,.webp"
              onChange={(event) => {
                handleFiles(Array.from(event.target.files ?? []));
                event.target.value = "";
              }}
            />
          </label>
          <Link to="/tools" className="btn-secondary">
            See all 12 tools
          </Link>
        </div>
        {error && (
          <p className="mx-auto mt-4 max-w-md rounded-xl bg-red-50 px-4 py-2 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

export function HomePage() {
  const jsonLd = useMemo(
    () => [
      {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "PDF Master",
        url: SITE_URL,
        applicationCategory: "BusinessApplication",
        operatingSystem: "Any",
        description:
          "Online PDF converter and document management platform. Convert PDF to Word, PowerPoint and images, merge, split, compress, rotate, protect and extract PDF pages.",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: HOME_FAQS.map((faq) => ({
          "@type": "Question",
          name: faq.question,
          acceptedAnswer: { "@type": "Answer", text: faq.answer },
        })),
      },
    ],
    [],
  );

  return (
    <>
      <Seo
        title="PDF Converter Online – Free PDF Tools | PDF Master"
        description="Convert PDF documents online with PDF Master. Transform PDF files into Word, PowerPoint and other formats using our easy-to-use online document conversion tools."
        path="/"
        jsonLd={jsonLd}
      />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-brand-50 via-white to-slate-50">
        <div className="pointer-events-none absolute -top-24 right-0 h-72 w-72 rounded-full bg-brand-100/70 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-sky-100/70 blur-3xl" aria-hidden="true" />
        <div className="container-page relative py-14 lg:py-20">
          <div className="mx-auto max-w-4xl text-center">
            <span className="chip">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Free online PDF tools · No installation · Files auto-deleted
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl">
              Free Online PDF Converter
              <span className="mt-2 block text-2xl font-bold text-slate-700 sm:text-3xl lg:text-4xl">
                Convert, Edit and Manage Your Documents Online
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-600">
              Your all-in-one PDF conversion platform. Convert PDF files to Word, PowerPoint and other formats
              quickly, securely and effortlessly.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link to="/tools" className="btn-primary text-base">
                Explore PDF Tools
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/register" className="btn-secondary text-base">
                Get Started
              </Link>
            </div>
            <HeroUpload />
          </div>
        </div>
      </section>

      {/* Popular tools */}
      <section className="container-page py-16 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="chip">12 free tools</span>
          <h2 className="mt-4 text-3xl font-bold sm:text-4xl">Popular PDF Tools</h2>
          <p className="mt-3 text-base leading-7 text-slate-600">
            Every tool performs a real conversion on our servers. Pick a tool, upload your file and download the result.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TOOLS.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
        <div className="mt-8 text-center">
          <Link to="/tools" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800">
            Compare all PDF tools
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-slate-200 bg-white py-16 lg:py-20">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <span className="chip">Simple workflow</span>
            <h2 className="mt-4 text-3xl font-bold sm:text-4xl">How It Works</h2>
            <p className="mt-3 text-base leading-7 text-slate-600">
              Convert any document in three straightforward steps — no account required.
            </p>
          </div>
          <ol className="mt-12 grid gap-8 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.title} className="relative rounded-2xl border border-slate-200 bg-slate-50/60 p-6">
                <span className="absolute right-5 top-5 text-4xl font-extrabold text-brand-100" aria-hidden="true">
                  {index + 1}
                </span>
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-white">
                  <step.icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-lg font-bold">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Why PDF Master */}
      <section className="container-page py-16 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="chip">Why PDF Master</span>
          <h2 className="mt-4 text-3xl font-bold sm:text-4xl">Documents, mastered.</h2>
          <p className="mt-3 text-base leading-7 text-slate-600">
            A professional document toolkit that respects your time and your privacy.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {WHY.map((item) => (
            <div key={item.title} className="card p-6">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <item.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-base font-bold">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Educational SEO content */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="container-page grid gap-10 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">The free online PDF converter that does the heavy lifting</h2>
            <div className="mt-4 space-y-4 text-base leading-7 text-slate-600">
              <p>
                PDF Master brings the essential document tools into one fast, accessible workspace. Whether you need
                to <Link to="/pdf-to-word" className="font-medium text-brand-700 underline-offset-2 hover:underline">convert a PDF to Word</Link>{" "}
                to make it editable, turn slides into a{" "}
                <Link to="/powerpoint-to-pdf" className="font-medium text-brand-700 underline-offset-2 hover:underline">PowerPoint-to-PDF</Link>{" "}
                hand-out, or{" "}
                <Link to="/compress-pdf" className="font-medium text-brand-700 underline-offset-2 hover:underline">reduce a PDF file size</Link>{" "}
                for email, every conversion runs on a real server-side engine.
              </p>
              <p>
                Unlike simple preview tools, PDF Master validates file signatures before processing, reports real
                progress and shows the actual result sizes. Converted files are stored under randomised identifiers
                and deleted automatically, so nothing lingers on the server.
              </p>
              <p>
                Start with <Link to="/pdf-to-powerpoint" className="font-medium text-brand-700 underline-offset-2 hover:underline">PDF to PowerPoint</Link>,{" "}
                <Link to="/merge-pdf" className="font-medium text-brand-700 underline-offset-2 hover:underline">merge PDF files</Link>,{" "}
                <Link to="/split-pdf" className="font-medium text-brand-700 underline-offset-2 hover:underline">split a PDF by page range</Link> or{" "}
                <Link to="/protect-pdf" className="font-medium text-brand-700 underline-offset-2 hover:underline">password-protect a PDF</Link>. Need guidance? Read our step-by-step guides in the{" "}
                <Link to="/blog" className="font-medium text-brand-700 underline-offset-2 hover:underline">resources library</Link>.
              </p>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
            <h3 className="text-lg font-bold">Related tools</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {TOOLS.map((tool) => (
                <li key={tool.slug} className="flex items-center justify-between gap-3">
                  <Link to={`/${tool.slug}`} className="font-medium text-slate-700 hover:text-brand-700">
                    {tool.name}
                  </Link>
                  <Link to={`/${tool.slug}`} className="text-xs font-semibold text-brand-700 hover:text-brand-800">
                    Open →
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="container-page py-16 lg:py-20">
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <span className="chip">FAQ</span>
            <h2 className="mt-4 text-3xl font-bold sm:text-4xl">Frequently Asked Questions</h2>
            <p className="mt-3 text-base leading-7 text-slate-600">
              Everything you need to know about converting documents with PDF Master.
            </p>
          </div>
          <div className="mt-8">
            <FaqAccordion items={HOME_FAQS} />
          </div>
        </div>
      </section>

      {/* Resources */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="chip">Learn</span>
              <h2 className="mt-4 text-3xl font-bold">Document tips &amp; guides</h2>
            </div>
            <Link to="/blog" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800">
              All articles
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {BLOG_POSTS.slice(0, 3).map((post) => (
              <Link key={post.slug} to={`/blog/${post.slug}`} className="card group p-6 transition hover:border-brand-200 hover:shadow-md">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">
                  {formatDate(post.publishedAt)} · {post.readMinutes} min read
                </p>
                <h3 className="mt-2 text-lg font-bold group-hover:text-brand-700">{post.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{post.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-page pb-4 pt-4">
        <div className="flex flex-col items-center justify-between gap-5 rounded-3xl bg-brand-600 px-6 py-10 text-center text-white sm:px-10 lg:flex-row lg:text-left">
          <div>
            <h2 className="text-2xl font-bold text-white sm:text-3xl">Ready to master your documents?</h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-brand-100">
              Convert your first file for free in seconds, or create an account to track your conversion history.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link to="/tools" className="btn-secondary">
              Explore PDF Tools
            </Link>
            <Link to="/register" className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800">
              Get Started Free
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
