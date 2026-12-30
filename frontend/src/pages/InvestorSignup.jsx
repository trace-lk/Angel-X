import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Clock, Pencil } from "lucide-react";
import { Card } from "@/components/Card";
import { AuthBrandPanel } from "@/components/AuthBrandPanel";
import { Input } from "@/components/Input";
import { Textarea } from "@/components/Textarea";
import { Button } from "@/components/Button";
import { Alert } from "@/components/Alert";
import { Checkbox } from "@/components/Checkbox";
import { Select } from "@/components/Select";
import { MultiSelectDropdown } from "@/components/MultiSelectDropdown";
import { registerInvestor } from "@/api/auth";
import { getErrorMessage } from "@/lib/api";
import {
  countryOptions,
  expertiseOptions,
  geographicInterestOptions,
  investmentStageOptions,
  industryDomains,
  preferredSectorOptions,
  strategicSupportOptions,
  ticketSizeOptions,
  applyCountryCallingCode,
} from "@/data/registrationOptions";

const initialForm = {
  email: "",
  password: "",
  confirmPassword: "",
  full_name: "",
  organization: "",
  designation: "",
  phone: "",
  linkedin_url: "",
  country: "",
  city: "",
  bio: "",
  investment_domains: [],
  investment_domain_other: "",
  preferred_sectors: [],
  preferred_sector_other: "",
  investment_stages: [],
  investment_stage_other: "",
  investment_ticket_size: "",
  investment_ticket_size_other: "",
  investment_range_min: "",
  investment_range_max: "",
  investment_capacity: "",
  areas_of_expertise: [],
  expertise_other: "",
  strategic_contributions: [],
  strategic_support_other: "",
  has_prior_investment_experience: "",
  investment_experience: "",
  geographic_interests: [],
  geographic_interest_other: "",
};

const phonePattern = /^\+[1-9]\d{7,14}$/;
const cleanPhone = (value) => value.replace(/[()\s.-]/g, "");
const toggleValue = (values, value, checked) => checked
  ? [...new Set([...values, value])]
  : values.filter((item) => item !== value);
const formatMoney = (value) => value
  ? `LKR ${Number(value).toLocaleString("en-LK")}`
  : "Not provided";

const ReviewGroup = ({ title, rows, onEdit }) => (
  <section className="rounded-xl border border-slate-200 p-4">
    <div className="mb-3 flex items-center justify-between gap-3">
      <h3 className="font-semibold text-slate-900">{title}</h3>
      <button type="button" onClick={onEdit} className="inline-flex items-center gap-1 text-xs font-medium text-primary-700 hover:text-primary-900">
        <Pencil className="size-3.5"/> Edit
      </button>
    </div>
    <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs font-medium text-slate-400">{label}</dt>
          <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm text-slate-700">{value || "Not provided"}</dd>
        </div>
      ))}
    </dl>
  </section>
);

export const InvestorSignup = () => {
  const [form, setForm] = useState(initialForm);
  const [confirmations, setConfirmations] = useState({
    accuracy: false,
    terms_privacy: false,
    nda_acknowledged: false,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const updateSelections = (field, value, checked) => update(field, toggleValue(form[field], value, checked));
  const editSection = (sectionId) => {
    setReviewing(false);
    window.setTimeout(() => document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  };

  const validateForm = () => {
    if (form.password.length < 8) return "Password must contain at least 8 characters.";
    if (form.password !== form.confirmPassword) return "Passwords do not match.";
    if (!phonePattern.test(cleanPhone(form.phone))) return "Enter a valid phone number including its country code.";
    if (!/^https?:\/\/(www\.)?linkedin\.com\/in\/[A-Za-z0-9_%/-]+\/?$/i.test(form.linkedin_url.trim())) {
      return "Enter a valid LinkedIn profile URL.";
    }
    if (!form.investment_capacity || !Number.isFinite(Number(form.investment_capacity)) || Number(form.investment_capacity) < 3000000) {
      return "Available investment capacity must meet the LKR 3,000,000 minimum guideline.";
    }
    for (const field of ["investment_range_min", "investment_range_max"]) {
      if (form[field] && (!Number.isFinite(Number(form[field])) || Number(form[field]) <= 0)) {
        return "Investment amount values must be positive numbers.";
      }
    }
    if (form.investment_range_min && form.investment_range_max &&
      Number(form.investment_range_max) < Number(form.investment_range_min)) {
      return "Maximum investment amount cannot be lower than the minimum.";
    }
    const otherFields = [
      ["investment_domains", "investment_domain_other", "investment domain"],
      ["preferred_sectors", "preferred_sector_other", "industry or technology"],
      ["investment_stages", "investment_stage_other", "investment stage"],
      ["areas_of_expertise", "expertise_other", "expertise"],
      ["strategic_contributions", "strategic_support_other", "strategic support"],
      ["geographic_interests", "geographic_interest_other", "geographic preference"],
    ];
    for (const [selectionField, otherField, label] of otherFields) {
      if (form[selectionField].includes("Other") && !form[otherField].trim()) {
        return `Specify the other ${label}.`;
      }
    }
    if (form.investment_ticket_size === "Other" &&
      (!form.investment_ticket_size_other || Number(form.investment_ticket_size_other) <= 0)) {
      return "Enter a positive average investment ticket amount.";
    }
    if (form.strategic_contributions.includes("None – Financial Investment Only") &&
      form.strategic_contributions.length > 1) {
      return "Financial-only support cannot be selected with other support options.";
    }
    return "";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }
    setError("");
    if (!reviewing) {
      setReviewing(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setLoading(true);
    try {
      await registerInvestor({
        ...form,
        phone: cleanPhone(form.phone),
        investment_capacity: Number(form.investment_capacity),
        investment_range_min: form.investment_range_min ? Number(form.investment_range_min) : undefined,
        investment_range_max: form.investment_range_max ? Number(form.investment_range_max) : undefined,
        investment_ticket_size_other: form.investment_ticket_size === "Other"
          ? Number(form.investment_ticket_size_other)
          : undefined,
        registration_confirmations: confirmations,
      });
      setSubmitted(true);
    } catch (submitError) {
      setError(getErrorMessage(submitError, "Registration failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <Card className="w-full max-w-2xl p-8 text-center sm:p-10">
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-warning-50 text-warning-700">
          <Clock className="size-7"/>
        </div>
        <h1 className="mt-5 text-2xl font-bold text-slate-900">Application Submitted</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Thank you for applying to TRACE Angel X. Your application has been submitted successfully and is pending review by the TRACE team. You will be notified once your application has been reviewed.
        </p>
        <Link to="/login" className="mt-6 block"><Button fullWidth>Go to Login</Button></Link>
      </Card>
    );
  }

  const reviewGroups = [
    {
      title: "Professional Information",
      section: "professional-information",
      rows: [
        ["Full Name", form.full_name],
        ["Organization", form.organization],
        ["Designation", form.designation],
        ["Phone", form.phone],
        ["LinkedIn", form.linkedin_url],
        ["Country", form.country],
        ["City", form.city],
        ["Short Bio", form.bio],
      ],
    },
    {
      title: "Investment Focus",
      section: "investment-focus",
      rows: [
        ["Industry Domains", [...form.investment_domains, form.investment_domain_other && `Other: ${form.investment_domain_other}`].filter(Boolean).join(", ")],
        ["Industries / Technologies", [...form.preferred_sectors, form.preferred_sector_other && `Other: ${form.preferred_sector_other}`].filter(Boolean).join(", ")],
        ["Preferred Investment Stages", [...form.investment_stages, form.investment_stage_other && `Other: ${form.investment_stage_other}`].filter(Boolean).join(", ")],
      ],
    },
    {
      title: "Investment Capacity",
      section: "investment-capacity",
      rows: [
        ["Average Ticket Size", form.investment_ticket_size === "Other"
          ? `Other - ${formatMoney(form.investment_ticket_size_other)}`
          : form.investment_ticket_size],
        ["Minimum per Deal", formatMoney(form.investment_range_min)],
        ["Maximum per Deal", formatMoney(form.investment_range_max)],
        ["Available Capacity", formatMoney(form.investment_capacity)],
      ],
    },
    {
      title: "Expertise & Strategic Support",
      section: "expertise-support",
      rows: [
        ["Areas of Expertise", [...form.areas_of_expertise, form.expertise_other && `Other: ${form.expertise_other}`].filter(Boolean).join(", ")],
        ["Strategic Support", [...form.strategic_contributions, form.strategic_support_other && `Other: ${form.strategic_support_other}`].filter(Boolean).join(", ")],
      ],
    },
    {
      title: "Previous Investment Experience",
      section: "investment-experience",
      rows: [
        ["Previously Invested", form.has_prior_investment_experience],
        ["Experience Details", form.investment_experience],
      ],
    },
    {
      title: "Geographic Preferences",
      section: "geographic-preferences",
      rows: [["Preferred Markets", [...form.geographic_interests, form.geographic_interest_other && `Other: ${form.geographic_interest_other}`].filter(Boolean).join(", ")]],
    },
  ];

  return (
    <Card className="auth-light-card relative overflow-hidden w-full max-w-4xl rounded-3xl p-6 sm:p-9">
      <AuthBrandPanel
        eyebrow="TRACE Angel X · Investor Registration"
        title="Join as an Angel"
        subtitle="Tell TRACE about your investment focus, capacity, and expertise to apply for TRACE Angel X."
      />
      {error && <Alert tone="danger" className="mt-5">{error}</Alert>}

      <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        {!reviewing ? (
          <>
            <section id="account-information" className="scroll-mt-6 space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Account Information</h2>
                <p className="text-sm text-slate-500">Create the account you will use to access the TRACE Angel X platform.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Email Address" type="email" required autoComplete="email" value={form.email} onChange={(event) => update("email", event.target.value)}/>
                <Input label="Password" type="password" required minLength={8} autoComplete="new-password" hint="At least 8 characters" value={form.password} onChange={(event) => update("password", event.target.value)}/>
                <Input label="Confirm Password" type="password" required minLength={8} autoComplete="new-password" value={form.confirmPassword} onChange={(event) => update("confirmPassword", event.target.value)} onBlur={() => {
                  if (form.confirmPassword && form.password !== form.confirmPassword) setError("Passwords do not match.");
                  else setError("");
                }}/>
              </div>
            </section>

            <section id="professional-information" className="scroll-mt-6 space-y-4 border-t border-slate-100 pt-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Professional Information</h2>
                <p className="text-sm text-slate-500">Tell us about yourself and your professional background.</p>
              </div>
              <Input label="Full Name" required autoComplete="name" value={form.full_name} onChange={(event) => update("full_name", event.target.value)}/>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Organization" value={form.organization} onChange={(event) => update("organization", event.target.value)}/>
                <Input label="Designation" value={form.designation} onChange={(event) => update("designation", event.target.value)}/>
                <div>
                  <Input label="Country" list="investor-country-options" required autoComplete="country-name" value={form.country} onChange={(event) => {
                    update("country", event.target.value);
                    update("phone", applyCountryCallingCode(event.target.value, form.phone));
                  }}/>
                  <datalist id="investor-country-options">{countryOptions.map((country) => <option key={country} value={country}/>)}</datalist>
                </div>
                <Input label="City" value={form.city} onChange={(event) => update("city", event.target.value)}/>
                <Input label="Phone Number" type="tel" required autoComplete="tel" placeholder="+94 77 123 4567" value={form.phone} onChange={(event) => update("phone", event.target.value)}/>
                <Input label="LinkedIn Profile" type="url" required placeholder="https://www.linkedin.com/in/your-profile" value={form.linkedin_url} onChange={(event) => update("linkedin_url", event.target.value)}/>
              </div>
              <Textarea label="Short Bio" value={form.bio} onChange={(event) => update("bio", event.target.value)}/>
            </section>

            <section id="investment-focus" className="scroll-mt-6 space-y-4 border-t border-slate-100 pt-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Angel Profile - Investment Focus</h2>
                <p className="text-sm text-slate-500">Choose the broad domains and the specific industries or technologies you want to back.</p>
              </div>
              <MultiSelectDropdown label="Which industry domains are you interested in investing in?" options={industryDomains} value={form.investment_domains} onChange={(value) => update("investment_domains", value)}/>
              {form.investment_domains.includes("Other") && <Input label="Specify Other Domain" required value={form.investment_domain_other} onChange={(event) => update("investment_domain_other", event.target.value)}/>}
              <MultiSelectDropdown label="Which specific industries or technologies are you most interested in backing?" options={preferredSectorOptions} value={form.preferred_sectors} onChange={(value) => update("preferred_sectors", value)}/>
              {form.preferred_sectors.includes("Other") && <Input label="Specify Other Industry or Technology" required value={form.preferred_sector_other} onChange={(event) => update("preferred_sector_other", event.target.value)}/>}
              <MultiSelectDropdown label="What stage of startup growth aligns best with your investment mandate?" options={investmentStageOptions} value={form.investment_stages} onChange={(value) => update("investment_stages", value)}/>
              {form.investment_stages.includes("Other") && <Input label="Specify Other Investment Stage" required value={form.investment_stage_other} onChange={(event) => update("investment_stage_other", event.target.value)}/>}
            </section>

            <section id="investment-capacity" className="scroll-mt-6 space-y-4 border-t border-slate-100 pt-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Investment Capacity</h2>
                <p className="text-sm text-slate-500">Share your typical deal size and currently available investment capital.</p>
              </div>
              <Select label="What is your average investment ticket size per deal?" required value={form.investment_ticket_size} onChange={(event) => update("investment_ticket_size", event.target.value)} placeholder="Select an average ticket size" options={ticketSizeOptions.map((option) => ({ label: option, value: option }))}/>
              {form.investment_ticket_size === "Other" && <Input label="Specify Average Ticket Size (LKR)" type="number" min="0.01" step="any" required value={form.investment_ticket_size_other} onChange={(event) => update("investment_ticket_size_other", event.target.value)}/>}
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Minimum Investment Amount per Deal (LKR)" type="number" min="0.01" step="any" value={form.investment_range_min} onChange={(event) => update("investment_range_min", event.target.value)}/>
                <Input label="Maximum Investment Amount per Deal (LKR)" type="number" min="0.01" step="any" value={form.investment_range_max} onChange={(event) => update("investment_range_max", event.target.value)}/>
              </div>
              <Input label="Currently Available Investment Capacity (LKR)" type="number" min="3000000" step="any" required hint="Minimum guideline: LKR 3,000,000. This is the total capital available for startup investments, not necessarily the amount committed to a single deal." value={form.investment_capacity} onChange={(event) => update("investment_capacity", event.target.value)}/>
            </section>

            <section id="expertise-support" className="scroll-mt-6 space-y-4 border-t border-slate-100 pt-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Expertise & Strategic Support</h2>
                <p className="text-sm text-slate-500">Tell us what you can contribute beyond financial capital.</p>
              </div>
              <MultiSelectDropdown label="What are your areas of professional expertise?" options={expertiseOptions} value={form.areas_of_expertise} onChange={(value) => update("areas_of_expertise", value)}/>
              {form.areas_of_expertise.includes("Other") && <Input label="Specify Other Expertise" required value={form.expertise_other} onChange={(event) => update("expertise_other", event.target.value)}/>}
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-slate-700">How can you actively support portfolio companies?</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {strategicSupportOptions.map((option) => (
                    <Checkbox
                      key={option}
                      label={option}
                      checked={form.strategic_contributions.includes(option)}
                      onChange={(event) => {
                        const checked = event.target.checked;
                        if (option === "None – Financial Investment Only" && checked) {
                          update("strategic_contributions", [option]);
                        } else {
                          updateSelections("strategic_contributions", option, checked);
                        }
                      }}
                    />
                  ))}
                </div>
              </fieldset>
              {form.strategic_contributions.includes("Other") && <Input label="Specify Other Strategic Support" required value={form.strategic_support_other} onChange={(event) => update("strategic_support_other", event.target.value)}/>}
            </section>

            <section id="investment-experience" className="scroll-mt-6 space-y-4 border-t border-slate-100 pt-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Previous Investment Experience</h2>
                <p className="text-sm text-slate-500">Share whether you have invested in startups or early-stage businesses.</p>
              </div>
              <Select label="Have you previously invested in startups or early-stage businesses?" required value={form.has_prior_investment_experience} onChange={(event) => update("has_prior_investment_experience", event.target.value)} placeholder="Select Yes or No" options={[
                { label: "Yes", value: "Yes" },
                { label: "No", value: "No" },
              ]}/>
              {form.has_prior_investment_experience === "Yes" && (
                <Textarea
                  label="Briefly describe your previous investment experience"
                  placeholder="Mention startups, industries, investment stages, or your experience as an Angel, if applicable."
                  value={form.investment_experience}
                  onChange={(event) => update("investment_experience", event.target.value)}
                />
              )}
            </section>

            <section id="geographic-preferences" className="scroll-mt-6 space-y-4 border-t border-slate-100 pt-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Geographic Preferences</h2>
                <p className="text-sm text-slate-500">Choose the countries or geographical markets where you are interested in investing.</p>
              </div>
              <MultiSelectDropdown label="Preferred investment markets" options={geographicInterestOptions} value={form.geographic_interests} onChange={(value) => update("geographic_interests", value)}/>
              {form.geographic_interests.includes("Other") && <Input label="Specify Other Geographic Market" required value={form.geographic_interest_other} onChange={(event) => update("geographic_interest_other", event.target.value)}/>}
            </section>

            <section className="space-y-3 border-t border-slate-100 pt-6">
              <h2 className="text-lg font-semibold text-slate-900">Review & Confirm</h2>
              <Checkbox required label="I confirm that the information provided is accurate." checked={confirmations.accuracy} onChange={(event) => setConfirmations((current) => ({ ...current, accuracy: event.target.checked }))}/>
              <Checkbox required label="I agree to TRACE's Terms & Conditions and Privacy Policy." checked={confirmations.terms_privacy} onChange={(event) => setConfirmations((current) => ({ ...current, terms_privacy: event.target.checked }))}/>
              <div>
                <Checkbox required label="I agree to sign and comply with the TRACE Angel X Non-Disclosure Agreement (NDA)." checked={confirmations.nda_acknowledged} onChange={(event) => setConfirmations((current) => ({ ...current, nda_acknowledged: event.target.checked }))}/>
                <p className="ml-7 mt-1 text-xs text-slate-500">This acknowledgement is not a signed NDA. TRACE will share any required NDA through Documents for you to review and sign.</p>
              </div>
            </section>

            <div className="flex justify-end border-t border-slate-100 pt-5">
              <Button type="submit"><CheckCircle2 className="size-4"/> Submit</Button>
            </div>
          </>
        ) : (
          <>
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Review Your Application</h2>
              <p className="mt-1 text-sm text-slate-500">Check the information below. Use Edit to return to a section before submitting.</p>
            </div>
            <ReviewGroup title="Account Information" onEdit={() => editSection("account-information")} rows={[
              ["Email Address", form.email],
            ]}/>
            {reviewGroups.map((group) => (
              <ReviewGroup key={group.title} title={group.title} rows={group.rows} onEdit={() => editSection(group.section)}/>
            ))}
            <section className="space-y-3 rounded-xl border border-slate-200 p-4">
              <h3 className="font-semibold text-slate-900">Required Confirmations</h3>
              <Checkbox required label="I confirm that the information provided is accurate." checked={confirmations.accuracy} onChange={(event) => setConfirmations((current) => ({ ...current, accuracy: event.target.checked }))}/>
              <Checkbox required label="I agree to TRACE's Terms & Conditions and Privacy Policy." checked={confirmations.terms_privacy} onChange={(event) => setConfirmations((current) => ({ ...current, terms_privacy: event.target.checked }))}/>
              <div>
                <Checkbox required label="I agree to sign and comply with the TRACE Angel X Non-Disclosure Agreement (NDA)." checked={confirmations.nda_acknowledged} onChange={(event) => setConfirmations((current) => ({ ...current, nda_acknowledged: event.target.checked }))}/>
                <p className="ml-7 mt-1 text-xs text-slate-500">This acknowledgement is not a signed NDA. TRACE will share any required NDA through Documents for you to review and sign.</p>
              </div>
            </section>
            <div className="flex flex-col-reverse justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row">
              <Button type="button" variant="secondary" onClick={() => setReviewing(false)}>Back to Application</Button>
              <Button type="submit" loading={loading} disabled={loading}><CheckCircle2 className="size-4"/> Submit Angel Application</Button>
            </div>
          </>
        )}
      </form>
    </Card>
  );
};
