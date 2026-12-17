import { useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  HeartHandshake,
  Lock,
  Mail,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { Seo } from "../components/common/Seo";
import { Breadcrumbs, breadcrumbJsonLd } from "../components/common/Breadcrumbs";
import { FaqAccordion } from "../components/common/FaqAccordion";
import { TOOLS } from "../data/tools";
import type { ToolFaq } from "../types";

const SUPPORT_EMAIL = "support@pdfmaster.app";

function PageShell({
  title,
  description,
  path,
  seoTitle,
  crumbLabel,
  intro,
  children,
}: {
  title: string;
  description: string;
  path: string;
  seoTitle?: string;
  crumbLabel: string;
  intro?: string;
  children: ReactNode;
}) {
  const crumbs = useMemo(() => [{ label: crumbLabel }], [crumbLabel]);
  return (
    <>
      <Seo
        title={seoTitle ?? `${crumbLabel} – PDF Master`}
        description={description}
        path={path}
        jsonLd={breadcrumbJsonLd(crumbs)}
      />
      <div className="container-page py-8 lg:py-12">
        <Breadcrumbs items={crumbs} />
        <div className="max-w-3xl">
          <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
          {intro && <p className="mt-4 text-lg leading-8 text-slate-600">{intro}</p>}
        </div>
        <div className="mt-10">{children}</div>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* About                                                                       */
/* -------------------------------------------------------------------------- */

const VALUES = [
  {
    icon: ShieldCheck,
    title: "Privacy by design",
    text: "Uploads are validated before processing, stored under random identifiers and deleted automatically. We do not sell data or require an account.",
  },
  {
    icon: Zap,
    title: "Real conversions, real results",
    text: "Every tool runs a genuine server-side engine. Progress is live, sizes are measured and we never pretend a file was compressed when it was not.",
  },
  {
    icon: HeartHandshake,
    title: "Honest, accessible tools",
    text: "Core document tasks should be available to everyone. That is why the essential tools are free and work in any modern browser.",
  },
  {
    icon: Sparkles,
    title: "Craft over clutter",
    text: "No pop-ups, no forced sign-ups, no confusing settings. Each tool shows only the options that matter for the job.",
  },
];

export function AboutPage() {
  const description =
    "Learn about PDF Master, our mission to make document conversion simple, secure and accessible, and the technology behind our online PDF tools.";
  return (
    <PageShell
      title="About PDF Master"
      seoTitle="About Us – PDF Master"
      description={description}
      path="/about"
      crumbLabel="About Us"
      intro="PDF Master is an online document toolkit built on a simple idea: working with PDFs should be fast, private and available to everyone — without installing software or creating an account."
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-7">
          <h2 className="text-xl font-bold">Our mission</h2>
          <div className="mt-3 space-y-3 text-sm leading-7 text-slate-600">
            <p>
              Documents are how work gets done: contracts, reports, invoices, application forms, study notes. Too often
              the tools around them are slow, cluttered or locked behind desktop software. PDF Master puts the twelve
              most common document tasks in one clean, browser-based workspace.
            </p>
            <p>
              We focus on the essentials and do them properly: converting between PDF, Word, PowerPoint and images, and
              organising PDFs by merging, splitting, compressing, rotating, protecting and extracting pages.
            </p>
          </div>
        </div>
        <div className="card p-7">
          <h2 className="text-xl font-bold">How it works</h2>
          <div className="mt-3 space-y-3 text-sm leading-7 text-slate-600">
            <p>
              PDF Master is a modern web application. The interface is a fast React app; conversions run on a Python
              FastAPI backend using proven open-source engines such as PyMuPDF, pypdf, pdf2docx, python-docx,
              python-pptx, ReportLab and Tesseract OCR. Office documents are rendered with LibreOffice where available.
            </p>
            <p>
              Files are validated by type and signature before processing, stored under randomised identifiers, and
              deleted automatically after a short retention period — 60 minutes by default.
            </p>
          </div>
        </div>
      </div>

      <section className="mt-12">
        <h2 className="text-2xl font-bold">What we stand for</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {VALUES.map((value) => (
            <div key={value.title} className="card p-6">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <value.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-base font-bold">{value.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{value.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12 rounded-2xl border border-slate-200 bg-white p-7">
        <h2 className="text-2xl font-bold">The toolkit at a glance</h2>
        <div className="mt-5 grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((tool) => (
            <Link
              key={tool.slug}
              to={`/${tool.slug}`}
              className="flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-brand-700"
            >
              <FileText className="h-4 w-4 text-brand-500" aria-hidden="true" />
              {tool.name}
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-12 flex flex-col items-start justify-between gap-5 rounded-3xl bg-brand-600 p-8 text-white sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Questions or feedback?</h2>
          <p className="mt-1 text-sm text-brand-100">We read every message and use it to improve the tools.</p>
        </div>
        <Link to="/contact" className="btn-secondary shrink-0">
          Contact us
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    </PageShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Contact                                                                     */
/* -------------------------------------------------------------------------- */

export function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [opened, setOpened] = useState(false);

  const description =
    "Get in touch with the PDF Master team for support, feedback, bug reports or partnership questions.";

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const body = `Name: ${name}\nEmail: ${email}\n\n${message}`;
    const href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject || "PDF Master enquiry")}&body=${encodeURIComponent(body)}`;
    window.location.href = href;
    setOpened(true);
  };

  return (
    <PageShell
      title="Contact Us"
      seoTitle="Contact – PDF Master Support"
      description={description}
      path="/contact"
      crumbLabel="Contact"
      intro="Need help with a conversion, found a bug or have a suggestion? Send us a message and we will get back to you."
    >
      <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
        <form onSubmit={handleSubmit} className="card p-7">
          <h2 className="text-xl font-bold">Send a message</h2>
          <p className="mt-1 text-sm text-slate-600">
            Fill in the form and press Send — your email app will open with the message ready to go to{" "}
            <span className="font-semibold text-slate-800">{SUPPORT_EMAIL}</span>.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="contact-name">Your name</label>
              <input
                id="contact-name"
                className="input"
                required
                maxLength={120}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="contact-email">Email address</label>
              <input
                id="contact-email"
                type="email"
                className="input"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="contact-subject">Subject</label>
              <select
                id="contact-subject"
                className="input"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
              >
                <option value="">Choose a topic</option>
                <option value="Technical support">Technical support</option>
                <option value="Bug report">Bug report</option>
                <option value="Feature request">Feature request</option>
                <option value="Billing question">Billing question</option>
                <option value="Privacy request">Privacy request</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="label" htmlFor="contact-message">Message</label>
              <textarea
                id="contact-message"
                className="input min-h-36 resize-y"
                required
                maxLength={4000}
                placeholder="Tell us what happened, which tool you used and which file type you uploaded. Please do not include passwords or sensitive document contents."
                value={message}
                onChange={(event) => setMessage(event.target.value)}
              />
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <button type="submit" className="btn-primary">
              <Send className="h-4 w-4" aria-hidden="true" />
              Send message
            </button>
            {opened && (
              <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-700" role="status">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Your email app should now be open with the message.
              </p>
            )}
          </div>
        </form>

        <aside className="space-y-5">
          <div className="card p-6">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Mail className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-bold">Email us directly</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Prefer your own email client? Write to{" "}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-brand-700 hover:underline">
                {SUPPORT_EMAIL}
              </a>
              . We usually reply within two business days.
            </p>
          </div>
          <div className="card p-6">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-bold">For security reports</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Found a vulnerability? Email us with the subject “Security” and enough detail to reproduce the issue.
              Please do not include real confidential documents in your report.
            </p>
          </div>
          <div className="card p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Search className="h-5 w-5 text-brand-600" aria-hidden="true" />
              Looking for a quick answer?
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Many questions are answered in our Help Centre and on each tool's page.
            </p>
            <Link to="/help" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800">
              Visit the Help Centre
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </PageShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Help centre                                                                 */
/* -------------------------------------------------------------------------- */

const HELP_FAQS: ToolFaq[] = [
  {
    question: "How do I convert a file?",
    answer:
      "Open the tool you need from the homepage or the All PDF Tools page, upload your file by dragging it into the upload area, adjust any settings and press Convert. When processing finishes, a Download button appears.",
  },
  {
    question: "Which file formats are supported?",
    answer:
      "PDF tools accept PDF files. PDF to Word produces DOCX, PDF to PowerPoint produces PPTX, PDF to JPG produces JPG images and a ZIP archive. Word to PDF accepts DOCX, PowerPoint to PDF accepts PPTX and JPG to PDF accepts JPG, PNG and WebP.",
  },
  {
    question: "What are the upload and usage limits?",
    answer:
      "The Free plan allows files up to 25 MB, PDFs up to 500 pages and 20 conversions per day. The Pro plan raises uploads to 100 MB and the daily limit to 500 conversions. You can see the current limits any time in the Help Centre.",
  },
  {
    question: "Why did my conversion fail?",
    answer:
      "The most common reasons are a corrupted or password-protected file, a file type that does not match the selected tool, an empty document or an invalid page range. The error message explains what went wrong so you can fix it and try again.",
  },
  {
    question: "Why was my PDF not compressed?",
    answer:
      "PDFs that already contain optimised images or only text may not get smaller. In that case PDF Master returns the original file unchanged and tells you that no reduction was possible, rather than claiming a false saving.",
  },
  {
    question: "How long are my files kept?",
    answer:
      "Uploaded and converted files are deleted automatically after 60 minutes by default. Signed-in users can also delete a conversion and its files immediately from the dashboard.",
  },
  {
    question: "Is there an OCR option for scanned PDFs?",
    answer:
      "Yes. PDF to Word offers an OCR mode for scanned documents. OCR requires Tesseract on the server; if it is not available, the tool tells you clearly instead of producing an empty document.",
  },
  {
    question: "Do I need an account?",
    answer:
      "No. All tools work without registration. A free account adds conversion history, usage statistics and account settings. Creating an account is optional.",
  },
];

export function HelpPage() {
  const description =
    "Get answers to common questions about PDF Master: supported formats, upload limits, privacy, failed conversions and account help.";
  const jsonLd = useMemo(
    () => ({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: HELP_FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    }),
    [],
  );
  
  return (
    <>
      <Seo title="Help Centre – PDF Master Support" description={description} path="/help" jsonLd={jsonLd} />
      <div className="container-page py-8 lg:py-12">
        <Breadcrumbs items={[{ label: "Help Centre" }]} />
        <div className="max-w-3xl">
          <span className="chip">
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Help Centre
          </span>
          <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">How can we help?</h1>
          <p className="mt-3 text-base leading-7 text-slate-600">
            Quick answers about converting documents, limits, supported formats and privacy. Still stuck?{" "}
            <Link to="/contact" className="font-semibold text-brand-700 hover:underline">Contact support</Link>.
          </p>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div>
            <h2 className="text-2xl font-bold">Frequently asked questions</h2>
            <div className="mt-4">
              <FaqAccordion items={HELP_FAQS} />
            </div>

            <h2 className="mt-12 text-2xl font-bold">Troubleshooting checklist</h2>
            <div className="card mt-4 p-6">
              <ol className="space-y-4">
                {[
                  "Make sure the file has the right extension and is not empty. The server also checks the file's internal signature and rejects renamed files.",
                  "If the PDF or Office file is password-protected, remove the password first and upload the unlocked file.",
                  "Check the page range you entered. Pages are numbered from 1 and must exist in the document.",
                  "For scanned PDFs, choose OCR mode in PDF to Word. Standard mode only extracts an existing text layer.",
                  "If a large file times out, try converting a smaller page range or compressing the PDF first.",
                ].map((tip, index) => (
                  <li key={tip} className="flex gap-3 text-sm leading-6 text-slate-700">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                      {index + 1}
                    </span>
                    {tip}
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <aside className="space-y-5">
            <div className="card p-5">
              <h2 className="text-base font-bold">Popular tool help</h2>
              <ul className="mt-3 space-y-1.5">
                {TOOLS.map((tool) => (
                  <li key={tool.slug}>
                    <Link to={`/${tool.slug}`} className="text-sm font-medium text-slate-700 hover:text-brand-700">
                      {tool.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="card p-5">
              <h2 className="text-base font-bold">Still need help?</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Send us a message with the tool name, file type and the exact error text you saw.
              </p>
              <Link to="/contact" className="btn-primary mt-4 w-full">
                Contact support
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Legal pages                                                                 */
/* -------------------------------------------------------------------------- */

interface LegalSection {
  heading: string;
  body: string[];
}

function LegalPage({
  title,
  description,
  path,
  crumbLabel,
  updated,
  sections,
}: {
  title: string;
  description: string;
  path: string;
  crumbLabel: string;
  updated: string;
  sections: LegalSection[];
}) {
  return (
    <PageShell title={title} description={description} path={path} crumbLabel={crumbLabel}>
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Last updated: {updated}</p>
        <nav aria-label="On this page" className="card mt-5 p-5">
          <p className="text-sm font-bold text-slate-900">On this page</p>
          <ul className="mt-3 space-y-1.5">
            {sections.map((section, index) => (
              <li key={section.heading}>
                <a href={`#section-${index + 1}`} className="text-sm text-slate-600 hover:text-brand-700">
                  {index + 1}. {section.heading}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-8 space-y-9">
          {sections.map((section, index) => (
            <section key={section.heading} id={`section-${index + 1}`} className="scroll-mt-24">
              <h2 className="text-xl font-bold">
                {index + 1}. {section.heading}
              </h2>
              {section.body.map((paragraph) => (
                <p key={paragraph.slice(0, 50)} className="mt-3 text-sm leading-7 text-slate-600">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
        </div>
        <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-6 text-slate-600">
          Questions about this policy? Email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-brand-700 hover:underline">
            {SUPPORT_EMAIL}
          </a>{" "}
          or use our <Link to="/contact" className="font-semibold text-brand-700 hover:underline">contact form</Link>.
        </div>
      </div>
    </PageShell>
  );
}

export function PrivacyPage() {
  const sections: LegalSection[] = [
    {
      heading: "Who we are and what this policy covers",
      body: [
        "PDF Master (“we”, “us”) provides online tools for converting, organising and protecting documents. This Privacy Policy explains what information we collect when you use the website and tools, why we collect it and how long we keep it.",
        "You can use all core tools without creating an account. If you choose to create an account, additional information is stored as described below.",
      ],
    },
    {
      heading: "Information we collect",
      body: [
        "Document data: files you upload and the converted files we generate. These are used solely to perform the conversion you requested and are deleted automatically after the retention period (60 minutes by default).",
        "Conversion metadata: the tool used, file names, file sizes, page counts, timestamps, processing status and technical details needed to operate and secure the service.",
        "Account data (optional): your email address, a securely hashed password, your optional display name, your plan and account creation date. We never store passwords in plain text.",
        "Technical data: IP address, browser type and request timestamps, processed for rate limiting, abuse prevention and diagnosing errors. Our servers keep standard request logs for a limited period.",
      ],
    },
    {
      heading: "How we use information",
      body: [
        "We use document data only to carry out and deliver your requested conversion. We do not inspect document contents for marketing purposes, sell them or share them with advertisers.",
        "We use metadata and technical data to operate the service, enforce usage limits, prevent abuse, investigate errors and understand aggregate usage so we can improve the tools. Conversion statistics used for this purpose are aggregated.",
      ],
    },
    {
      heading: "Legal bases",
      body: [
        "Where data protection law requires a legal basis, we process document data to perform the service you requested, account data to perform our contract with you, and technical data on the basis of our legitimate interest in operating a secure and reliable service. Where we rely on consent (for example for optional cookies), you may withdraw it at any time.",
      ],
    },
    {
      heading: "Storage, retention and deletion",
      body: [
        "Uploaded files and converted files are stored in access-controlled storage under randomly generated identifiers. They are permanently deleted automatically after the retention period (60 minutes by default). You can also delete a conversion earlier from your dashboard if you have an account.",
        "Account data is kept for as long as your account exists. You may ask us to delete your account and associated personal data at any time.",
        "Server logs are kept for a short period, typically no longer than 30 days, unless longer retention is required to investigate abuse or comply with the law.",
      ],
    },
    {
      heading: "Security",
      body: [
        "We use industry-standard measures to protect data, including TLS encryption in transit, encrypted or access-controlled storage, hashed passwords, signed and time-limited download links and strict file validation. No method of transmission or storage is completely secure, but we design our systems to hold as little data as possible.",
      ],
    },
    {
      heading: "Third-party service providers",
      body: [
        "Depending on the deployment, we may use trusted providers for cloud hosting, object storage, email delivery, error monitoring and payment processing. These providers process data only on our instructions and only as needed to deliver their service. Payment card details are handled by our payment processor and never reach our servers.",
      ],
    },
    {
      heading: "Your rights",
      body: [
        "Depending on your jurisdiction, you may have the right to access, correct, delete, restrict or object to the processing of your personal data, to data portability and to withdraw consent. To exercise any of these rights, contact us using the details below. You may also lodge a complaint with your local data protection authority.",
      ],
    },
    {
      heading: "Children",
      body: [
        "PDF Master is not directed at children under 16. We do not knowingly collect personal information from children. If you believe a child has created an account, please contact us so we can delete it.",
      ],
    },
    {
      heading: "Changes to this policy",
      body: [
        "We may update this policy from time to time. When we make material changes we will update the date at the top and, where appropriate, notify registered users by email. Continued use of the service after changes take effect constitutes acceptance of the updated policy.",
      ],
    },
  ];
  return (
    <LegalPage
      title="Privacy Policy"
      description="Read how PDF Master collects, uses, stores and protects your documents and personal information."
      path="/privacy"
      crumbLabel="Privacy Policy"
      updated="December 2026"
      sections={sections}
    />
  );
}

export function TermsPage() {
  const sections: LegalSection[] = [
    {
      heading: "Agreement to terms",
      body: [
        "These Terms of Service (“Terms”) govern your use of PDF Master and its tools. By accessing or using the service you agree to these Terms. If you do not agree, please do not use the service.",
      ],
    },
    {
      heading: "The service",
      body: [
        "PDF Master provides online tools to convert, merge, split, compress, rotate, protect and extract pages from documents. The service is provided on an “as is” and “as available” basis. The core tools are free to use without an account, subject to fair-use limits.",
        "We may modify, suspend or discontinue features at any time, including for maintenance, security or business reasons. We will make reasonable efforts to avoid losing files, but converted files are temporary and should be downloaded promptly.",
      ],
    },
    {
      heading: "Your responsibilities",
      body: [
        "You must only upload files you have the legal right to process. You agree not to use the service to process illegal content, infringe intellectual property rights, distribute malware or attempt to disrupt or gain unauthorised access to the service.",
        "You are responsible for keeping your own copies of important documents. You must not use automated means to overload the service. We may rate-limit or block activity that threatens stability or security.",
      ],
    },
    {
      heading: "Accounts",
      body: [
        "Creating an account is optional. If you create one, you are responsible for maintaining the confidentiality of your password and for all activity under your account. Provide accurate information and let us know promptly if you suspect unauthorised access.",
        "We may suspend or terminate accounts that violate these Terms or are used for abusive activity.",
      ],
    },
    {
      heading: "Fees and plans",
      body: [
        "The Free plan is available at no cost with usage limits shown on the Pricing page. Paid plans are optional. Where paid plans are offered, prices and billing intervals are displayed before checkout, payment is processed by our payment provider, and subscriptions renew automatically unless cancelled before the end of the current billing period.",
        "You can cancel a paid plan at any time; the plan remains active until the end of the period already paid for. Except where required by law, payments are non-refundable.",
      ],
    },
    {
      heading: "Intellectual property",
      body: [
        "You retain all rights to the documents you upload and the files generated for you. We claim no ownership over your content and use it only to perform the service.",
        "The PDF Master name, logo, website design, text and underlying software are owned by PDF Master or its licensors and may not be copied or redistributed without permission.",
      ],
    },
    {
      heading: "Limitation of liability",
      body: [
        "Conversion can introduce errors, especially with complex layouts or OCR. You should always review converted documents before relying on them. To the maximum extent permitted by law, PDF Master is not liable for indirect, incidental or consequential damages, or for lost data, profits or business opportunities arising from use of the service.",
        "Nothing in these Terms limits liability that cannot be limited under applicable law.",
      ],
    },
    {
      heading: "Termination",
      body: [
        "You may stop using the service at any time. We may suspend access if you materially breach these Terms or if required to protect the service or other users. Provisions that by their nature should survive termination will continue to apply.",
      ],
    },
    {
      heading: "Governing law and changes",
      body: [
        "These Terms are governed by the laws applicable at the operator's principal place of business, without regard to conflict of law rules. We may update these Terms; the updated version will be posted on this page with a new effective date. Continued use after changes take effect means you accept the revised Terms.",
      ],
    },
  ];
  return (
    <LegalPage
      title="Terms of Service"
      description="Terms and conditions for using PDF Master's online document conversion and PDF management tools."
      path="/terms"
      crumbLabel="Terms of Service"
      updated="December 2026"
      sections={sections}
    />
  );
}

export function CookiesPage() {
  const sections: LegalSection[] = [
    {
      heading: "What are cookies?",
      body: [
        "Cookies are small text files stored by your browser. PDF Master deliberately keeps its use of cookies and local storage minimal so the service works without tracking you across other websites.",
      ],
    },
    {
      heading: "What we store",
      body: [
        "Essential local storage: if you sign in, your authentication token is stored in your browser's local storage so you stay signed in. This is strictly necessary for the account feature and is removed when you sign out.",
        "Security and rate limiting: our servers may set short-lived technical cookies or rely on request metadata to protect forms against abuse and to limit excessive requests.",
        "No advertising cookies: we do not use advertising trackers or third-party marketing cookies. If we ever introduce analytics, we will ask for consent where required and describe it here.",
      ],
    },
    {
      heading: "Third-party services",
      body: [
        "Where a deployment uses third-party payment processing for paid plans, the payment provider may set its own cookies on its checkout pages in accordance with its own policies. Conversion tools themselves do not embed social media trackers or advertisements.",
      ],
    },
    {
      heading: "Managing storage",
      body: [
        "You can clear local storage and cookies through your browser settings at any time. Clearing the authentication token signs you out. Blocking essential storage may prevent account features from working, but you can still use all conversion tools anonymously.",
      ],
    },
  ];
  return (
    <LegalPage
      title="Cookie Policy"
      description="How PDF Master uses cookies and local storage, and how you can control them."
      path="/cookies"
      crumbLabel="Cookie Policy"
      updated="December 2026"
      sections={sections}
    />
  );
}

/* -------------------------------------------------------------------------- */
/* Not found                                                                   */
/* -------------------------------------------------------------------------- */

export function NotFoundPage() {
  return (
    <>
      <Seo
        title="Page Not Found – PDF Master"
        description="The page you are looking for does not exist. Browse the PDF Master tools instead."
        path="/404"
        noindex
      />
      <div className="container-page flex flex-col items-center py-24 text-center">
        <p className="text-7xl font-extrabold text-brand-600">404</p>
        <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">We couldn't find that page</h1>
        <p className="mt-3 max-w-md text-base leading-7 text-slate-600">
          The link may be broken or the page may have moved. Here are some helpful places to start:
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link to="/" className="btn-primary">Back to homepage</Link>
          <Link to="/tools" className="btn-secondary">Browse all PDF tools</Link>
        </div>
        <div className="mt-12 grid w-full max-w-3xl gap-3 sm:grid-cols-3">
          {TOOLS.slice(0, 6).map((tool) => (
            <Link
              key={tool.slug}
              to={`/${tool.slug}`}
              className="card px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-brand-200 hover:text-brand-700"
            >
              {tool.name}
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
