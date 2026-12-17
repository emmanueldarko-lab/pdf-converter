import { useEffect, useState } from "react";
import { ArrowRight, Check, Crown, HelpCircle, Sparkles, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { Seo } from "../components/common/Seo";
import { Breadcrumbs } from "../components/common/Breadcrumbs";
import { FaqAccordion } from "../components/common/FaqAccordion";
import { useAuth } from "../contexts/AuthContext";
import { api, ApiError } from "../services/api";
import { formatPrice } from "../utils/format";
import type { Plan, ToolFaq } from "../types";

const FALLBACK_PLANS: Plan[] = [
  {
    code: "free",
    name: "Free",
    description: "Everything you need for everyday documents.",
    price_cents: 0,
    currency: "USD",
    interval: "month",
    features: [
      "All core PDF tools",
      "Files up to 25 MB",
      "20 conversions per day",
      "No registration required",
      "Automatic file deletion",
    ],
    max_upload_mb: 25,
    daily_limit: 20,
  },
  {
    code: "pro",
    name: "Pro",
    description: "For power users and teams with large documents.",
    price_cents: 900,
    currency: "USD",
    interval: "month",
    features: [
      "Everything in Free",
      "Files up to 100 MB",
      "500 conversions per day",
      "Priority processing queue",
      "Batch conversion",
      "Advanced OCR options",
      "Conversion history",
    ],
    max_upload_mb: 100,
    daily_limit: 500,
  },
];

const PRICING_FAQS: ToolFaq[] = [
  {
    question: "Is the Free plan really free?",
    answer:
      "Yes. You can use every core tool without paying and without creating an account. The Free plan includes files up to 25 MB, PDFs up to 500 pages and 20 conversions per day.",
  },
  {
    question: "Do I need an account to use the tools?",
    answer:
      "No. Registration is optional. A free account adds a personal dashboard with conversion history, usage statistics and account settings.",
  },
  {
    question: "What does the Pro plan include?",
    answer:
      "Pro increases uploads to 100 MB per file, raises the daily limit to 500 conversions and adds priority processing, batch options and advanced OCR. Pro is designed for frequent users and teams.",
  },
  {
    question: "How do I upgrade to Pro?",
    answer:
      "Sign in, open this page and select Get Pro. If online payments are enabled on this deployment you are taken to a secure checkout. If payments are not configured yet, the page tells you clearly instead of taking a fake payment.",
  },
  {
    question: "Can I cancel at any time?",
    answer:
      "Yes. When billing is enabled, Pro is a monthly subscription that you can cancel at any time. Your account returns to the Free plan at the end of the billing period.",
  },
];

export function PricingPage() {
  const [plans, setPlans] = useState<Plan[]>(FALLBACK_PLANS);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    let active = true;
    api
      .get<Plan[]>("/plans")
      .then((data) => {
        if (active && data.length > 0) setPlans(data);
      })
      .catch(() => {
        /* keep fallback plans */
      });
    return () => {
      active = false;
    };
  }, []);

  const handleUpgrade = async () => {
    setCheckoutError(null);
    setCheckoutLoading(true);
    try {
      const result = await api.post<{ checkout_url: string }>("/billing/checkout", { plan_code: "pro" });
      window.location.href = result.checkout_url;
    } catch (error) {
      setCheckoutError(
        error instanceof ApiError
          ? error.message
          : "Could not start checkout. Please try again in a moment.",
      );
    } finally {
      setCheckoutLoading(false);
    }
  };

  return (
    <>
      <Seo
        title="Pricing – Free PDF Tools and Pro Plan | PDF Master"
        description="Use PDF Master for free or upgrade to Pro for larger uploads, higher daily limits, priority processing and advanced OCR. Transparent pricing, no hidden fees."
        path="/pricing"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: PRICING_FAQS.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: { "@type": "Answer", text: faq.answer },
          })),
        }}
      />
      <div className="container-page py-8 lg:py-12">
        <Breadcrumbs items={[{ label: "Pricing" }]} />
        <div className="mx-auto max-w-2xl text-center">
          <span className="chip">Simple pricing</span>
          <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">Free for everyday documents. Pro for heavy workloads.</h1>
          <p className="mt-3 text-base leading-7 text-slate-600">
            Start converting for free — no account required. Upgrade when you need bigger files, higher limits and
            priority processing.
          </p>
        </div>

        <div className="mx-auto mt-10 grid max-w-4xl gap-6 md:grid-cols-2">
          {plans.map((plan) => {
            const isPro = plan.code === "pro";
            const isCurrent = user?.plan === plan.code;
            return (
              <div
                key={plan.code}
                className={`card relative flex flex-col p-7 ${isPro ? "border-brand-300 shadow-md ring-1 ring-brand-200" : ""}`}
              >
                {isPro && (
                  <span className="absolute right-6 top-6 inline-flex items-center gap-1 rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    Best value
                  </span>
                )}
                <div className="flex items-center gap-3">
                  <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${isPro ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700"}`}>
                    {isPro ? <Crown className="h-5 w-5" aria-hidden="true" /> : <Zap className="h-5 w-5" aria-hidden="true" />}
                  </span>
                  <div>
                    <h2 className="text-xl font-bold">{plan.name}</h2>
                    <p className="text-sm text-slate-500">{plan.description}</p>
                  </div>
                </div>

                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold">{formatPrice(plan.price_cents, plan.currency)}</span>
                  {plan.price_cents > 0 && <span className="text-sm text-slate-500">/{plan.interval}</span>}
                </div>

                <ul className="mt-6 flex-1 space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-sm text-slate-700">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                      {feature}
                    </li>
                  ))}
                </ul>

                <div className="mt-7">
                  {isPro ? (
                    user ? (
                      isCurrent ? (
                        <span className="btn-secondary w-full cursor-default">Your current plan</span>
                      ) : (
                        <button type="button" onClick={handleUpgrade} disabled={checkoutLoading} className="btn-primary w-full">
                          {checkoutLoading ? "Opening checkout…" : "Get Pro"}
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )
                    ) : (
                      <Link to="/register" className="btn-primary w-full">
                        Create a free account to upgrade
                      </Link>
                    )
                  ) : (
                    <Link to="/tools" className="btn-secondary w-full">
                      Start converting free
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {checkoutError && (
          <div className="mx-auto mt-6 max-w-2xl rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
            {checkoutError}
          </div>
        )}

        <p className="mx-auto mt-6 max-w-2xl text-center text-xs leading-5 text-slate-500">
          Prices are shown in USD. Online payment is only available when billing is configured for this deployment;
          until then you are never asked for payment details.
        </p>

        <section className="mx-auto mt-16 max-w-3xl">
          <h2 className="text-center text-2xl font-bold">Pricing questions</h2>
          <div className="mt-6">
            <FaqAccordion items={PRICING_FAQS} />
          </div>
          <div className="mt-8 flex items-center justify-center gap-2 text-sm text-slate-500">
            <HelpCircle className="h-4 w-4" aria-hidden="true" />
            Need help? Visit the <Link to="/help" className="font-semibold text-brand-700 hover:text-brand-800">Help Centre</Link>.
          </div>
        </section>
      </div>
    </>
  );
}
