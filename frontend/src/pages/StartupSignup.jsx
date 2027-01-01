import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Pencil, Upload, X } from "lucide-react";
import { Card } from "@/components/Card";
import { AuthBrandPanel } from "@/components/AuthBrandPanel";
import { Input } from "@/components/Input";
import { Textarea } from "@/components/Textarea";
import { Select } from "@/components/Select";
import { Button } from "@/components/Button";
import { Alert } from "@/components/Alert";
import { Checkbox } from "@/components/Checkbox";
import { registerStartup } from "@/api/auth";
import { getErrorMessage } from "@/lib/api";
import { applyCountryCallingCode, countryOptions, industryDomains } from "@/data/registrationOptions";

const initialForm = {
  email: "", password: "", confirmPassword: "", founder_name: "", founder_designation: "",
  phone: "", co_founders: "", readiness_category: "", startup_name: "",
  registered_business_name: "", company_registration_number: "", website: "", industry: "",
  industry_other: "", country: "", city: "", product_service_name: "", description: "",
  problem: "", product_service: "", startup_stage: "",
  estimated_unit_cost: "", expected_selling_price: "", business_operating_duration: "",
  revenue_ytd: "", previous_investment: "", current_achievements: "",
  investment_amount: "", equity_percentage: "", equity_negotiable: false, investment_use: "",
};

const productStages = [
  { value: "IDEA", label: "Idea - Concept stage, validating the problem" },
  { value: "POC_READY", label: "POC Ready - Proof of concept completed" },
  { value: "MVP_READY", label: "MVP Ready - Minimum viable product developed" },
  { value: "PRODUCT_READY", label: "Product Ready - Full product developed and tested" },
  { value: "MARKET_READY", label: "Market Ready - Ready to enter the market" },
];
const businessStages = [
  { value: "UP_AND_RUNNING", label: "Up & Running - Operating with early customers" },
  { value: "SCALING", label: "Scaling - Growing revenue and business operations" },
];
const operatingDurations = [
  "Less than 6 months",
  "6-12 months",
  "1-2 years",
  "2-5 years",
  "More than 5 years",
];
const cleanPhone = (value) => value.replace(/[()\s.-]/g, "");
const phonePattern = /^\+[1-9]\d{7,14}$/;
const formatMoney = (value) => value ? `LKR ${Number(value).toLocaleString("en-LK")}` : "Not provided";

const ReviewGroup = ({ title, rows, onEdit }) => (
  <section className="rounded-xl border border-slate-200 p-4">
    <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold text-slate-900">{title}</h3>
      <button type="button" onClick={onEdit} className="inline-flex items-center gap-1 text-xs font-medium text-primary-700"><Pencil className="size-3.5" /> Edit</button>
    </div>
    <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-2">{rows.map(([label, value]) => (
      <div key={label}><dt className="text-xs font-medium text-slate-400">{label}</dt><dd className="mt-0.5 whitespace-pre-wrap text-sm text-slate-700">{value || "Not provided"}</dd></div>
    ))}</dl>
  </section>
);

export const StartupSignup = () => {
  const [form, setForm] = useState(initialForm);
  const [logo, setLogo] = useState(null);
  const [step, setStep] = useState("account");
  const [reviewing, setReviewing] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [journeyError, setJourneyError] = useState("");
  const [confirmations, setConfirmations] = useState({
    accuracy: false, terms_privacy: false, application_review_acknowledged: false,
    nda_acknowledged: false, investor_visibility_consent: false,
  });
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const logoPreview = useMemo(() => logo ? URL.createObjectURL(logo) : "", [logo]);
  useEffect(() => () => { if (logoPreview) URL.revokeObjectURL(logoPreview); }, [logoPreview]);

  const validateCommon = () => {
    if (!form.email || !form.founder_name || !form.phone) return "Complete all required account and founder fields.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return "Enter a valid email address.";
    if (form.password.length < 8) return "Password must contain at least 8 characters.";
    if (form.password !== form.confirmPassword) return "Passwords do not match.";
    if (!phonePattern.test(cleanPhone(form.phone))) return "Enter a valid phone number including its country code.";
    return "";
  };
  const validateForm = () => {
    const accountError = validateCommon();
    if (accountError) return accountError;
    if (!["PRODUCT_SERVICE_READY", "BUSINESS_READY"].includes(form.readiness_category)) return "Select your startup journey.";
    if (!form.startup_name || !form.industry || !form.country || !form.product_service_name || !form.description || !form.problem || !form.product_service) return "Complete all required startup and product fields.";
    if (form.industry === "Other" && !form.industry_other.trim()) return "Specify the other startup domain.";
    if (!industryDomains.includes(form.industry)) return "Select a valid startup domain.";
    if (!form.startup_stage) return "Select your current startup stage.";
    if (form.readiness_category === "PRODUCT_SERVICE_READY") {
      if (!["IDEA", "POC_READY", "MVP_READY", "PRODUCT_READY", "MARKET_READY"].includes(form.startup_stage)) return "Select a valid product readiness stage.";
    } else {
      if (!["UP_AND_RUNNING", "SCALING"].includes(form.startup_stage)) return "Select a valid operating business stage.";
      if (!form.business_operating_duration) return "Select how long your business has been operating.";
    }
    if (!form.investment_amount || Number(form.investment_amount) <= 0 || !form.investment_use.trim()) return "Enter a positive investment amount and describe the intended use of funds.";
    if (form.equity_percentage !== "" && (!Number.isFinite(Number(form.equity_percentage)) || Number(form.equity_percentage) < 0 || Number(form.equity_percentage) > 100)) return "Equity offered must be between 0 and 100 percent.";
    for (const field of ["estimated_unit_cost", "expected_selling_price", "revenue_ytd", "previous_investment"]) {
      if (form[field] !== "" && (!Number.isFinite(Number(form[field])) || Number(form[field]) < 0)) return "Enter valid non-negative monetary values.";
    }
    return "";
  };

  const next = (nextStep) => {
    setError("");
    const formElement = document.querySelector("[data-registration-form]");
    const invalidFields = Array.from(formElement?.querySelectorAll("input, select, textarea") || [])
      .filter((field) => !field.checkValidity());
    invalidFields.forEach((field) => {
      field.focus();
      field.blur();
    });
    if (invalidFields.length) return;
    if (nextStep === "common" && !form.readiness_category) { setJourneyError("Select your startup journey."); return; }
    setJourneyError("");
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!reviewing) {
      setReviewing(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const validationError = validateForm();
    if (validationError) { setError(validationError); setReviewing(false); setStep("account"); return; }
    if (!confirmations.accuracy || !confirmations.terms_privacy ||
      !confirmations.application_review_acknowledged || !confirmations.nda_acknowledged) {
      setError("Confirm accuracy, terms and privacy, application review, and NDA onboarding before submission.");
      return;
    }
    setLoading(true);
    try {
      const payload = new FormData();
      const values = {
        email: form.email.trim(), password: form.password, confirmPassword: form.confirmPassword,
        founder_name: form.founder_name.trim(), founder_designation: form.founder_designation,
        phone: cleanPhone(form.phone), co_founders: form.co_founders, startup_name: form.startup_name.trim(),
        registered_business_name: form.registered_business_name, company_registration_number: form.company_registration_number,
        website: form.website, industry: form.industry, industry_other: form.industry === "Other" ? form.industry_other : "",
        country: form.country, city: form.city, product_service_name: form.product_service_name.trim(),
        description: form.description.trim(), problem: form.problem.trim(), product_service: form.product_service.trim(),
        readiness_category: form.readiness_category, startup_stage: form.startup_stage,
        investment_seeking: "true",
        investment_amount: form.investment_amount,
        equity_percentage: form.equity_percentage,
        equity_negotiable: String(form.equity_negotiable),
        investment_use: form.investment_use.trim(),
        investor_visibility_consent: String(confirmations.investor_visibility_consent),
        accuracy_confirmed: String(confirmations.accuracy), terms_privacy_confirmed: String(confirmations.terms_privacy),
        application_review_acknowledged: String(confirmations.application_review_acknowledged),
        nda_acknowledged: String(confirmations.nda_acknowledged),
      };
      if (form.readiness_category === "PRODUCT_SERVICE_READY") {
        values.estimated_unit_cost = form.estimated_unit_cost;
        values.expected_selling_price = form.expected_selling_price;
      } else {
        values.business_operating_duration = form.business_operating_duration;
        values.revenue_ytd = form.revenue_ytd;
        values.previous_investment = form.previous_investment;
        values.current_achievements = form.current_achievements;
      }
      Object.entries(values).forEach(([key, value]) => payload.append(key, value));
      if (logo) payload.append("startup_logo", logo);
      await registerStartup(payload);
      setSubmitted(true);
    } catch (submitError) {
      setError(getErrorMessage(submitError, "Registration failed. Please try again."));
    } finally { setLoading(false); }
  };

  if (submitted) return (
    <Card className="w-full max-w-2xl p-8 text-center sm:p-10">
      <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-warning-50 text-warning-700"><Clock className="size-7" /></div>
      <h1 className="mt-5 text-2xl font-bold text-slate-900">Application Submitted</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600">Thank you for applying to TRACE Angel X. Your startup application has been submitted successfully and is pending review. TRACE will notify you once it has been reviewed.</p>
      <Link to="/login" className="mt-6 block"><Button fullWidth>Go to Login</Button></Link>
    </Card>
  );

  const isProduct = form.readiness_category === "PRODUCT_SERVICE_READY";
  const progress = reviewing ? 5 : ({ account: 1, journey: 2, common: 3, path: 4, confirm: 5 })[step];
  const reviewGroups = [
    { title: "Account & Founder Information", rows: [["Account Email", form.email], ["Lead Founder", form.founder_name], ["Profession / Designation", form.founder_designation], ["Contact Number", form.phone], ["Co-founders", form.co_founders]] },
    { title: "Startup & Product Information", rows: [["Startup / Brand Name", form.startup_name], ["Registered Business Name", form.registered_business_name], ["Company Registration Number", form.company_registration_number], ["Product / Service Name", form.product_service_name], ["Startup Domain", form.industry === "Other" ? `Other: ${form.industry_other}` : form.industry], ["Startup Logo", logo?.name || "Not uploaded"], ["Website", form.website], ["Location", [form.city, form.country].filter(Boolean).join(", ")], ["Elevator Pitch", form.description], ["Problem", form.problem], ["Product / Service Description", form.product_service]] },
    {
      title: "Investment Journey", rows: isProduct
        ? [["Journey", "Product / Service Ready - seeking investment to launch"], ["Development Stage", form.startup_stage], ["Estimated Unit Cost", formatMoney(form.estimated_unit_cost)], ["Expected Selling Price", formatMoney(form.expected_selling_price)], ["Investment Sought", formatMoney(form.investment_amount)], ["Equity Offered", form.equity_percentage ? `${form.equity_percentage}%${form.equity_negotiable ? " (negotiable)" : ""}` : "Not provided"], ["Launch Plan & Intended Use", form.investment_use]]
        : [["Journey", "Business Ready - seeking investment to grow"], ["Current Startup Stage", form.startup_stage], ["Operating Duration", form.business_operating_duration], ["Gross Sales YTD", formatMoney(form.revenue_ytd)], ["Previous Investment", formatMoney(form.previous_investment)], ["Current Achievements", form.current_achievements], ["Investment Sought", formatMoney(form.investment_amount)], ["Equity Offered", form.equity_percentage ? `${form.equity_percentage}%${form.equity_negotiable ? " (negotiable)" : ""}` : "Not provided"], ["Expansion Plan & Intended Use", form.investment_use]]
    },
  ];

  return (
    <Card className="auth-glass-card w-full max-w-4xl rounded-3xl p-6 sm:p-9">
      <AuthBrandPanel
        eyebrow="TRACE Angel X · Startup Registration"
        title={reviewing ? "Review Your Startup Application" : "Join as a Startup"}
        subtitle={reviewing ? "Check your details before submitting." : "Tell TRACE about your startup and your journey to investment."}
      />
      {!reviewing && <div className="mt-5"><div className="mb-2 flex justify-between text-xs font-medium text-slate-500"><span>Application progress</span><span>{progress} of 5</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-primary-600 transition-all" style={{ width: `${progress * 20}%` }} /></div></div>}
      {error && <Alert tone="danger" className="mt-5">{error}</Alert>}
      <form data-registration-form noValidate onSubmit={handleSubmit} className="mt-6 space-y-6">
        {!reviewing ? (
          <>
            {step === "account" && <section className="space-y-4">
              <div><h2 className="text-lg font-semibold text-slate-900">1. Account & Founder Information</h2><p className="text-sm text-slate-500">Create your account and provide your primary contact details.</p></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Email Address" type="email" required autoComplete="email" value={form.email} onChange={(e) => update("email", e.target.value)} />
                <Input label="Password" type="password" required minLength={8} autoComplete="new-password" hint="At least 8 characters" value={form.password} onChange={(e) => update("password", e.target.value)} />
                <Input label="Confirm Password" type="password" required minLength={8} autoComplete="new-password" value={form.confirmPassword} validate={(value) => value && value !== form.password ? "Passwords do not match." : ""} onChange={(e) => update("confirmPassword", e.target.value)} />
                <Input label="Full Name of Lead Founder / Entrepreneur" required value={form.founder_name} onChange={(e) => update("founder_name", e.target.value)} />
                <Input label="Current Profession / Designation" value={form.founder_designation} onChange={(e) => update("founder_designation", e.target.value)} />
                <div>
                  <Input label="Country" list="startup-country-options" required autoComplete="country-name" value={form.country} onChange={(e) => {
                    update("country", e.target.value);
                    update("phone", applyCountryCallingCode(e.target.value, form.phone));
                  }} />
                  <datalist id="startup-country-options">{countryOptions.map((country) => <option key={country} value={country} />)}</datalist>
                </div>
                <Input label="City" value={form.city} onChange={(e) => update("city", e.target.value)} />
                <Input label="Contact Number" type="tel" required placeholder="+94 77 123 4567" value={form.phone} validate={(value) => value && !phonePattern.test(cleanPhone(value)) ? "Enter a valid phone number including its country code." : ""} onChange={(e) => update("phone", e.target.value)} />
                <Input label="Co-founder Names" hint="Enter names separated by commas" value={form.co_founders} onChange={(e) => update("co_founders", e.target.value)} />
              </div>
              <div className="flex justify-end border-t border-slate-100 pt-5"><Button type="button" onClick={() => next("journey")}>Continue <ArrowRight className="size-4" /></Button></div>
            </section>}

            {step === "journey" && <section className="space-y-5">
              <div><h2 className="text-lg font-semibold text-slate-900">2. Which best describes your current startup journey?</h2><p className="text-sm text-slate-500">Choose the option that fits your current business situation.</p></div>
              <div className="grid gap-4 md:grid-cols-2">
                {[
                  ["PRODUCT_SERVICE_READY", "My product/service is ready, and I need investment to launch.", "I have developed a product, prototype, MVP or service that is ready or nearly ready for the market, but I need investment to launch commercially.", "Technology product, mobile app, manufactured product or developed service."],
                  ["BUSINESS_READY", "My business is up and running, and I need investment to grow.", "I already have an operating business, customers or commercial activities, and I am looking for investment to expand, increase revenue or scale operations.", "Paying customers, sales revenue, production expansion or new-market entry."],
                ].map(([value, title, description, examples]) => (
                  <button type="button" key={value} onClick={() => { update("readiness_category", value); setJourneyError(""); }} className={`rounded-2xl border p-5 text-left transition ${form.readiness_category === value ? "border-primary-500 bg-primary-50 ring-2 ring-primary-100" : "border-slate-200 hover:border-primary-300"}`}>
                    <span className="block text-base font-semibold text-slate-900">{title}</span><span className="mt-2 block text-sm leading-6 text-slate-600">{description}</span><span className="mt-3 block text-xs text-slate-500">Examples: {examples}</span>
                  </button>
                ))}
              </div>
              {journeyError && <p className="text-xs text-danger-600">{journeyError}</p>}
              <div className="flex justify-between border-t border-slate-100 pt-5"><Button type="button" variant="secondary" onClick={() => setStep("account")}><ArrowLeft className="size-4" /> Back</Button><Button type="button" onClick={() => next("common")}>Continue <ArrowRight className="size-4" /></Button></div>
            </section>}

            {step === "common" && <section className="space-y-4">
              <div><h2 className="text-lg font-semibold text-slate-900">3. Common Startup & Product Information</h2><p className="text-sm text-slate-500">Tell us about your company and the product or service for which you are seeking investment.</p></div>
              <Input
                label="Startup / Business Name"
                required
                hint="Enter the name your startup or business is commonly known by. If you have not established a separate brand, enter the name you currently use for your venture."
                value={form.startup_name}
                onChange={(e) => update("startup_name", e.target.value)}
              />
              <Input label="Registered Business / Company Name" hint="Official legal name, if applicable." value={form.registered_business_name} onChange={(e) => update("registered_business_name", e.target.value)} />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Company Registration Number" value={form.company_registration_number} onChange={(e) => update("company_registration_number", e.target.value)} />
                <Input label="Startup Website / Official Online Presence (Optional)" type="url" placeholder="https://" hint="Leave blank if your startup does not have a website or official social page." value={form.website} onChange={(e) => update("website", e.target.value)} />
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <div className="flex items-center gap-4">{logoPreview ? <img src={logoPreview} alt="Startup logo preview" className="size-20 rounded-lg object-contain" /> : <div className="flex size-20 items-center justify-center rounded-lg border border-dashed border-slate-300 text-slate-400"><Upload className="size-6" /></div>}
                  <div className="min-w-0 flex-1"><Input label="Startup Logo" type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" hint="Optional. PNG, JPG, JPEG or WEBP; up to 15 MB." onChange={(e) => { const selected = e.target.files?.[0] || null; if (selected && selected.size > 15 * 1024 * 1024) { setError("Startup logo must be 15 MB or smaller."); e.target.value = ""; return; } setError(""); setLogo(selected); }} />{logo && <button type="button" onClick={() => setLogo(null)} className="mt-2 inline-flex items-center gap-1 text-xs text-danger-600"><X className="size-3" />Remove logo</button>}</div>
                </div>
              </div>
              <div><Input label="Startup Domain" list="startup-domain-options" required value={form.industry} validate={(value) => value && !industryDomains.includes(value) ? "Select a valid startup domain." : ""} onChange={(e) => update("industry", e.target.value)} /><datalist id="startup-domain-options">{industryDomains.map((domain) => <option key={domain} value={domain} />)}</datalist></div>
              {form.industry === "Other" && <Input label="Specify Other Startup Domain" required value={form.industry_other} onChange={(e) => update("industry_other", e.target.value)} />}
              <Input
                label="Product / Service Name"
                required
                hint="Enter the specific product, service or solution for which you are seeking investment. If it has the same name as your startup, you can enter the same name."
                value={form.product_service_name}
                onChange={(e) => update("product_service_name", e.target.value)}
              />
              <Textarea label="One-Line Elevator Pitch" required value={form.description} onChange={(e) => update("description", e.target.value)} />
              <Textarea label="What problem does your product or service solve?" required value={form.problem} onChange={(e) => update("problem", e.target.value)} />
              <Textarea label="Briefly describe your product or service and how it works" required value={form.product_service} onChange={(e) => update("product_service", e.target.value)} />
              <div className="flex justify-between border-t border-slate-100 pt-5"><Button type="button" variant="secondary" onClick={() => setStep("journey")}><ArrowLeft className="size-4" /> Back</Button><Button type="button" onClick={() => next("path")}>Continue <ArrowRight className="size-4" /></Button></div>
            </section>}

            {step === "path" && <section className="space-y-4">
              {isProduct ? (
                <>
                  <div><h2 className="text-lg font-semibold text-slate-900">4. Let's Find Investment to Launch Your Product</h2><p className="text-sm text-slate-500">Tell us about your product's development progress and the investment needed to launch commercially.</p></div>
                  <Select label="What is the current development stage of your product/service?" required value={form.startup_stage} onChange={(e) => update("startup_stage", e.target.value)} placeholder="Select development stage" options={productStages} />
                  <div className="grid gap-4 sm:grid-cols-2"><Input label="Estimated Unit / Service Delivery Cost (LKR)" type="number" min="0.01" step="any" hint="Optional" value={form.estimated_unit_cost} onChange={(e) => update("estimated_unit_cost", e.target.value)} /><Input label="Expected Selling Price (LKR)" type="number" min="0.01" step="any" hint="Optional" value={form.expected_selling_price} onChange={(e) => update("expected_selling_price", e.target.value)} /></div>
                </>
              ) : (
                <>
                  <div><h2 className="text-lg font-semibold text-slate-900">4. Let's Find Investment to Grow Your Business</h2><p className="text-sm text-slate-500">Tell us about your operating business and the investment needed to expand.</p></div>
                  <Select label="Current Startup Stage" required value={form.startup_stage} onChange={(e) => update("startup_stage", e.target.value)} placeholder="Select current stage" options={businessStages} />
                  <Select label="How long has your business been operating?" required value={form.business_operating_duration} onChange={(e) => update("business_operating_duration", e.target.value)} placeholder="Select operating duration" options={operatingDurations.map((value) => ({ label: value, value }))} />
                  <div className="grid gap-4 sm:grid-cols-2"><Input label="Gross Sales Revenue - Year to Date (LKR)" type="number" min="0" step="any" hint="Optional" value={form.revenue_ytd} onChange={(e) => update("revenue_ytd", e.target.value)} /><Input label="Previous Investment Received (LKR)" type="number" min="0" step="any" hint="Optional" value={form.previous_investment} onChange={(e) => update("previous_investment", e.target.value)} /></div>
                  <Textarea label="Briefly describe your current business achievements or traction" hint="Mention customers, sales, partnerships, market presence or other achievements." value={form.current_achievements} onChange={(e) => update("current_achievements", e.target.value)} />
                </>
              )}
              <Input label="Investment Amount Seeking (LKR)" type="number" min="0.01" step="any" required value={form.investment_amount} onChange={(e) => update("investment_amount", e.target.value)} />
              <Input label="Equity Offered (%)" type="number" min="0" max="100" step="0.01" hint="Optional" value={form.equity_percentage} onChange={(e) => update("equity_percentage", e.target.value)} />
              <Checkbox label="Equity percentage is negotiable" checked={form.equity_negotiable} onChange={(e) => update("equity_negotiable", e.target.checked)} />
              <Textarea label={isProduct ? "Launch Plan & Intended Use of Investment" : "Business Expansion Plan & Intended Use of Investment"} required hint={isProduct ? "Explain how the investment will complete production, launch the product, enter the market or acquire initial customers." : "Explain how investment will support production, marketing, hiring, technology, market expansion or working capital."} value={form.investment_use} onChange={(e) => update("investment_use", e.target.value)} />
              <div className="flex justify-between border-t border-slate-100 pt-5"><Button type="button" variant="secondary" onClick={() => setStep("common")}><ArrowLeft className="size-4" /> Back</Button><Button type="button" onClick={() => next("confirm")}>Continue <ArrowRight className="size-4" /></Button></div>
            </section>}

            {step === "confirm" && <section className="space-y-3">
              <h2 className="text-lg font-semibold text-slate-900">5. Review & Confirm</h2>
              <Checkbox required label="I confirm that the information provided is accurate." checked={confirmations.accuracy} onChange={(e) => setConfirmations((c) => ({ ...c, accuracy: e.target.checked }))} />
              <Checkbox required label="I agree to TRACE's Terms & Conditions and Privacy Policy." checked={confirmations.terms_privacy} onChange={(e) => setConfirmations((c) => ({ ...c, terms_privacy: e.target.checked }))} />
              <Checkbox required label="I understand that TRACE will review my application before approval." checked={confirmations.application_review_acknowledged} onChange={(e) => setConfirmations((c) => ({ ...c, application_review_acknowledged: e.target.checked }))} />
              <Checkbox required label="I agree to sign and comply with the TRACE Angel X Non-Disclosure Agreement (NDA)." checked={confirmations.nda_acknowledged} onChange={(e) => setConfirmations((c) => ({ ...c, nda_acknowledged: e.target.checked }))} />
              <p className="-mt-2 ml-7 text-xs text-slate-500">This acknowledgement is not a signed NDA. TRACE will arrange NDA signing separately.</p>
              <div className="rounded-lg border border-primary-100 bg-primary-50 p-3"><Checkbox label="I consent to my startup profile and submitted business information being visible to verified Angels after TRACE approval." checked={confirmations.investor_visibility_consent} onChange={(e) => setConfirmations((c) => ({ ...c, investor_visibility_consent: e.target.checked }))} /></div>
              <div className="flex justify-between border-t border-slate-100 pt-5"><Button type="button" variant="secondary" onClick={() => setStep("path")}><ArrowLeft className="size-4" /> Back</Button><Button type="submit"><CheckCircle2 className="size-4" /> Submit</Button></div>
            </section>}
          </>
        ) : (
          <>
            {logoPreview && <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-4"><img src={logoPreview} alt="Startup logo preview" className="size-16 rounded-lg object-contain" /><span className="text-sm text-slate-600">Startup logo: {logo?.name}</span></div>}
            {reviewGroups.map((group, index) => <ReviewGroup key={group.title} title={group.title} rows={group.rows} onEdit={() => { setReviewing(false); setStep(index === 0 ? "account" : index === 1 ? "common" : "path"); }} />)}
            <section className="space-y-3 rounded-xl border border-slate-200 p-4">
              <h3 className="font-semibold text-slate-900">Required Confirmations</h3>
              <Checkbox required label="I confirm that the information provided is accurate." checked={confirmations.accuracy} onChange={(e) => setConfirmations((c) => ({ ...c, accuracy: e.target.checked }))} />
              <Checkbox required label="I agree to TRACE's Terms & Conditions and Privacy Policy." checked={confirmations.terms_privacy} onChange={(e) => setConfirmations((c) => ({ ...c, terms_privacy: e.target.checked }))} />
              <Checkbox required label="I understand that TRACE will review my application before approval." checked={confirmations.application_review_acknowledged} onChange={(e) => setConfirmations((c) => ({ ...c, application_review_acknowledged: e.target.checked }))} />
              <Checkbox required label="I agree to sign and comply with the TRACE Angel X Non-Disclosure Agreement (NDA)." checked={confirmations.nda_acknowledged} onChange={(e) => setConfirmations((c) => ({ ...c, nda_acknowledged: e.target.checked }))} />
              <Checkbox label="I consent to my startup profile and submitted business information being visible to verified Angels after TRACE approval." checked={confirmations.investor_visibility_consent} onChange={(e) => setConfirmations((c) => ({ ...c, investor_visibility_consent: e.target.checked }))} />
            </section>
            <div className="flex flex-col-reverse justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row"><Button type="button" variant="secondary" onClick={() => setReviewing(false)}>Back to Application</Button><Button type="submit" loading={loading}>Submit Startup Application</Button></div>
          </>
        )}
      </form>
    </Card>
  );
};
