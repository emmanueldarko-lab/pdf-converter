import { Link } from "react-router-dom";
import { Logo } from "../common/Logo";
import { SITE_URL } from "../common/Seo";
import { TOOLS } from "../../data/tools";

const shareUrl = encodeURIComponent(SITE_URL);
const shareText = encodeURIComponent("PDF Master – convert, edit and manage your documents online.");

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455zM5.337 7.433a2.062 2.062 0 1 1 0-4.124 2.062 2.062 0 0 1 0 4.124zM7.119 20.452H3.555V9h3.564zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0z" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047v-2.66c0-3.026 1.792-4.697 4.533-4.697 1.312 0 2.686.235 2.686.235v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.265h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
    </svg>
  );
}

const SOCIAL = [
  { label: "Share on X", href: `https://twitter.com/intent/tweet?url=${shareUrl}&text=${shareText}`, Icon: XIcon },
  {
    label: "Share on LinkedIn",
    href: `https://www.linkedin.com/sharing/share-offsite/?url=${shareUrl}`,
    Icon: LinkedInIcon,
  },
  {
    label: "Share on Facebook",
    href: `https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`,
    Icon: FacebookIcon,
  },
];

export function Footer() {
  return (
    <footer className="mt-20 bg-slate-900 text-slate-300">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-5">
        <div className="sm:col-span-2 lg:col-span-2">
          <Logo variant="light" showTagline />
          <p className="mt-5 max-w-sm text-sm leading-6 text-slate-400">
            PDF Master is an all-in-one online PDF conversion and document management platform.
            Convert, organise and protect your files in seconds — no software installation required.
          </p>
          <div className="mt-6 flex items-center gap-2">
            {SOCIAL.map(({ label, href, Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={label}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-slate-300 transition hover:bg-brand-600 hover:text-white"
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white">Popular tools</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {TOOLS.slice(0, 6).map((tool) => (
              <li key={tool.slug}>
                <Link to={`/${tool.slug}`} className="text-slate-400 transition hover:text-white">
                  {tool.name}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/tools" className="font-medium text-brand-400 transition hover:text-brand-300">
                All PDF tools →
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white">Company</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/about" className="text-slate-400 hover:text-white">About Us</Link></li>
            <li><Link to="/contact" className="text-slate-400 hover:text-white">Contact</Link></li>
            <li><Link to="/pricing" className="text-slate-400 hover:text-white">Pricing</Link></li>
            <li><Link to="/blog" className="text-slate-400 hover:text-white">Resources</Link></li>
            <li><Link to="/help" className="text-slate-400 hover:text-white">Help Centre</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-white">Legal</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li><Link to="/privacy" className="text-slate-400 hover:text-white">Privacy Policy</Link></li>
            <li><Link to="/terms" className="text-slate-400 hover:text-white">Terms of Service</Link></li>
            <li><Link to="/cookies" className="text-slate-400 hover:text-white">Cookie Policy</Link></li>
            <li><a href="/sitemap.xml" className="text-slate-400 hover:text-white">Sitemap</a></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} PDF Master. All rights reserved.</p>
          <p>Built for people who work with documents every day.</p>
        </div>
      </div>
    </footer>
  );
}
