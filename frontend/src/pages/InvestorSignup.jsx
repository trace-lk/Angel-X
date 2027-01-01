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
  geographicInterestOptions,
  investmentStageOptions,
  preferredSectorOptions,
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
  preferred_sectors: [],
  preferred_sector_other: "",
  investment_stages: [],
  investment_stage_other: "",
  investment_ticket_size: "",
  investment_ticket_size_other: "",
  has_prior_investment_experience: "",
  investment_experience: "",
  geographic_interests: [],
  geographic_interest_other: "",
};

const phonePattern = /^\+[1-9]\d{7,14}$/;
const cleanPhone = (value) => value.replace(/[()\s.-]/g, "");
const countWords = (value) => value.trim().split(/\s+/).filter(Boolean).length;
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
  const [fieldErrors, setFieldErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const getFieldError = (field, values = form) => {
    if (field.startsWith("confirmation_")) {
      const key = field.slice("confirmation_".length);
      return confirmations[key] ? "" : "This confirmation is required.";
    }
    if (["email", "password", "confirmPassword", "full_name", "country", "phone", "investment_ticket_size", "has_prior_investment_experience"].includes(field) && !String(values[field] || "").trim()) return "This field is required.";
    if (field === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) return "Enter a valid email address.";
    if (field === "password" && values.password.length < 8) return "Password must contain at least 8 characters.";
    if (field === "confirmPassword" && values.password !== values.confirmPassword) return "Passwords do not match.";
    if (field === "phone" && !phonePattern.test(cleanPhone(values.phone))) return "Enter a valid phone number including its country code.";
    if (field === "bio" && countWords(values.bio) < 20) return "Enter a short bio of at least 20 words.";
    if (field === "investment_ticket_size_other" && values.investment_ticket_size === "Other" && (!values.investment_ticket_size_other || !Number.isFinite(Number(values.investment_ticket_size_other)) || Number(values.investment_ticket_size_other) <= 0)) return "Enter a positive average investment ticket amount.";
    if (field === "preferred_sector_other" && values.preferred_sectors.includes("Other") && !values.preferred_sector_other.trim()) return "Specify the other industry or technology.";
    if (field === "investment_stage_other" && values.investment_stages.includes("Other") && !values.investment_stage_other.trim()) return "Specify the other investment stage.";
    if (field === "geographic_interest_other" && values.geographic_interests.includes("Other") && !values.geographic_interest_other.trim()) return "Specify the other geographic preference.";
    return "";
  };
  const update = (field, value) => {
    const updatedForm = { ...form, [field]: value };
    setForm((current) => ({ ...current, [field]: value }));
    if (touched[field]) setFieldErrors((current) => ({ ...current, [field]: getFieldError(field, updatedForm) }));
    if (field === "password" && touched.confirmPassword) setFieldErrors((current) => ({ ...current, confirmPassword: getFieldError("confirmPassword", updatedForm) }));
  };
  const updateConfirmation = (field, checked) => {
    setConfirmations((current) => ({ ...current, [field]: checked }));
    if (touched[`confirmation_${field}`]) setFieldErrors((current) => ({ ...current, [`confirmation_${field}`]: checked ? "" : "This confirmation is required." }));
  };
  const handleFieldBlur = (event) => {
    const { name } = event.target;
    if (!name) return;
    setTouched((current) => ({ ...current, [name]: true }));
    setFieldErrors((current) => ({ ...current, [name]: getFieldError(name) }));
  };
  const editSection = (sectionId) => {
    setReviewing(false);
    window.setTimeout(() => document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
  };

  const validateForm = () => {
    const fields = ["email", "password", "confirmPassword", "full_name", "country", "phone", "bio", "investment_ticket_size", "investment_ticket_size_other", "preferred_sector_other", "investment_stage_other", "has_prior_investment_experience", "geographic_interest_other"];
    const nextErrors = Object.fromEntries(fields.map((field) => [field, getFieldError(field)]).filter(([, message]) => message));
    for (const [key, checked] of Object.entries(confirmations)) if (!checked) nextErrors[`confirmation_${key}`] = "This confirmation is required.";
    setFieldErrors(nextErrors);
    setTouched((current) => ({ ...current, ...Object.fromEntries(fields.map((field) => [field, true])), ...Object.fromEntries(Object.keys(confirmations).map((field) => [`confirmation_${field}`, true])) }));
    return Object.keys(nextErrors).length > 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (validateForm()) return;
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
        investment_ticket_size_other: form.investment_ticket_size === "Other"
          ? Number(form.investment_ticket_size_other)
          : undefined,
        registration_confirmations: confirmations,
      });
      setSubmitted(true);
    } catch (submitError) {
      const message = getErrorMessage(submitError, "Registration failed. Please try again.");
      if (message === "Select whether you have previous investment experience") {
        setFieldErrors((current) => ({ ...current, has_prior_investment_experience: message }));
        setTouched((current) => ({ ...current, has_prior_investment_experience: true }));
        setReviewing(false);
        window.setTimeout(() => document.getElementById("investment-experience")?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
      } else {
        setError(message);
      }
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
        ["Industries / Technologies", [...form.preferred_sectors, form.preferred_sector_other && `Other: ${form.preferred_sector_other}`].filter(Boolean).join(", ")],
        ["Preferred Investment Stages", [...form.investment_stages, form.investment_stage_other && `Other: ${form.investment_stage_other}`].filter(Boolean).join(", ")],
      ],
    },
    {
      title: "Investment Ticket Size",
      section: "investment-capacity",
      rows: [
        ["Average Ticket Size", form.investment_ticket_size === "Other"
          ? `Other - ${formatMoney(form.investment_ticket_size_other)}`
          : form.investment_ticket_size],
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
        subtitle="Tell TRACE about the industries, stages, and markets you are interested in backing."
      />
      {error && <Alert tone="danger" className="mt-5">{error}</Alert>}

      <form noValidate onSubmit={handleSubmit} onBlur={handleFieldBlur} className="mt-6 space-y-6">
        {!reviewing ? (
          <>
            <section id="account-information" className="scroll-mt-6 space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Account Information</h2>
                <p className="text-sm text-slate-500">Create the account you will use to access the TRACE Angel X platform.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input name="email" label="Email Address" type="email" required autoComplete="email" value={form.email} error={fieldErrors.email} onChange={(event) => update("email", event.target.value)}/>
                <Input name="password" label="Password" type="password" required minLength={8} autoComplete="new-password" hint="At least 8 characters" value={form.password} error={fieldErrors.password} onChange={(event) => update("password", event.target.value)}/>
                <Input name="confirmPassword" label="Confirm Password" type="password" required minLength={8} autoComplete="new-password" value={form.confirmPassword} error={fieldErrors.confirmPassword} validate={(value) => value && value !== form.password ? "Passwords do not match." : ""} onChange={(event) => update("confirmPassword", event.target.value)}/>
              </div>
            </section>

            <section id="professional-information" className="scroll-mt-6 space-y-4 border-t border-slate-100 pt-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Professional Information</h2>
                <p className="text-sm text-slate-500">Tell us about yourself and your professional background.</p>
              </div>
              <Input name="full_name" label="Full Name" required autoComplete="name" value={form.full_name} error={fieldErrors.full_name} onChange={(event) => update("full_name", event.target.value)}/>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Organization" value={form.organization} onChange={(event) => update("organization", event.target.value)}/>
                <Input label="Designation" value={form.designation} onChange={(event) => update("designation", event.target.value)}/>
                <div>
                  <Input name="country" label="Country" list="investor-country-options" required autoComplete="country-name" value={form.country} error={fieldErrors.country} onChange={(event) => {
                    update("country", event.target.value);
                    update("phone", applyCountryCallingCode(event.target.value, form.phone));
                  }}/>
                  <datalist id="investor-country-options">{countryOptions.map((country) => <option key={country} value={country}/>)}</datalist>
                </div>
                <Input label="City" value={form.city} onChange={(event) => update("city", event.target.value)}/>
                <Input name="phone" label="Phone Number" type="tel" required autoComplete="tel" placeholder="+94 77 123 4567" value={form.phone} error={fieldErrors.phone} validate={(value) => value && !phonePattern.test(cleanPhone(value)) ? "Enter a valid phone number including its country code." : ""} onChange={(event) => update("phone", event.target.value)}/>
                <Input label="LinkedIn Profile" type="text" placeholder="https://www.linkedin.com/in/your-profile" value={form.linkedin_url} onChange={(event) => update("linkedin_url", event.target.value)}/>
              </div>
              <Textarea name="bio" label="Short Bio" required hint="At least 20 words." value={form.bio} error={fieldErrors.bio} validate={(value) => countWords(value) < 20 ? "Enter a short bio of at least 20 words." : ""} onChange={(event) => update("bio", event.target.value)}/>
            </section>

            <section id="investment-focus" className="scroll-mt-6 space-y-4 border-t border-slate-100 pt-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Angel Profile - Investment Focus</h2>
                <p className="text-sm text-slate-500">Choose the industries or technologies and startup stages you want to back.</p>
              </div>
              <MultiSelectDropdown label="Which specific industries or technologies are you most interested in backing?" options={preferredSectorOptions} value={form.preferred_sectors} onChange={(value) => update("preferred_sectors", value)}/>
              {form.preferred_sectors.includes("Other") && <Input name="preferred_sector_other" label="Specify Other Industry or Technology" required value={form.preferred_sector_other} error={fieldErrors.preferred_sector_other} onChange={(event) => update("preferred_sector_other", event.target.value)}/>}
              <MultiSelectDropdown label="What stage of startup growth aligns best with your investment mandate?" options={investmentStageOptions} value={form.investment_stages} onChange={(value) => update("investment_stages", value)}/>
              {form.investment_stages.includes("Other") && <Input name="investment_stage_other" label="Specify Other Investment Stage" required value={form.investment_stage_other} error={fieldErrors.investment_stage_other} onChange={(event) => update("investment_stage_other", event.target.value)}/>}
            </section>

            <section id="investment-capacity" className="scroll-mt-6 space-y-4 border-t border-slate-100 pt-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Investment Ticket Size</h2>
                <p className="text-sm text-slate-500">Share your average investment ticket size per deal.</p>
              </div>
              <Select name="investment_ticket_size" label="What is your average investment ticket size per deal?" required value={form.investment_ticket_size} error={fieldErrors.investment_ticket_size} onChange={(event) => update("investment_ticket_size", event.target.value)} placeholder="Select an average ticket size" options={ticketSizeOptions.map((option) => ({ label: option, value: option }))}/>
              {form.investment_ticket_size === "Other" && <Input name="investment_ticket_size_other" label="Specify Average Ticket Size (LKR)" type="number" min="0.01" step="any" required value={form.investment_ticket_size_other} error={fieldErrors.investment_ticket_size_other} onChange={(event) => update("investment_ticket_size_other", event.target.value)}/>}
            </section>
            <section id="investment-experience" className="scroll-mt-6 space-y-4 border-t border-slate-100 pt-6">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Previous Investment Experience</h2>
                <p className="text-sm text-slate-500">Share whether you have invested in startups or early-stage businesses.</p>
              </div>
              <Select name="has_prior_investment_experience" label="Have you previously invested in startups or early-stage businesses?" required value={form.has_prior_investment_experience} error={fieldErrors.has_prior_investment_experience} onChange={(event) => update("has_prior_investment_experience", event.target.value)} placeholder="Select Yes or No" options={[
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
              {form.geographic_interests.includes("Other") && <Input name="geographic_interest_other" label="Specify Other Geographic Market" required value={form.geographic_interest_other} error={fieldErrors.geographic_interest_other} onChange={(event) => update("geographic_interest_other", event.target.value)}/>}
            </section>

            <section className="space-y-3 border-t border-slate-100 pt-6">
              <h2 className="text-lg font-semibold text-slate-900">Review & Confirm</h2>
              <Checkbox name="confirmation_accuracy" error={fieldErrors.confirmation_accuracy} required label="I confirm that the information provided is accurate." checked={confirmations.accuracy} onChange={(event) => updateConfirmation("accuracy", event.target.checked)}/>
              <Checkbox name="confirmation_terms_privacy" error={fieldErrors.confirmation_terms_privacy} required label="I agree to TRACE's Terms & Conditions and Privacy Policy." checked={confirmations.terms_privacy} onChange={(event) => updateConfirmation("terms_privacy", event.target.checked)}/>
              <div>
                <Checkbox name="confirmation_nda_acknowledged" error={fieldErrors.confirmation_nda_acknowledged} required label="I agree to sign and comply with the TRACE Angel X Non-Disclosure Agreement (NDA)." checked={confirmations.nda_acknowledged} onChange={(event) => updateConfirmation("nda_acknowledged", event.target.checked)}/>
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
              <Checkbox name="confirmation_accuracy" error={fieldErrors.confirmation_accuracy} required label="I confirm that the information provided is accurate." checked={confirmations.accuracy} onChange={(event) => updateConfirmation("accuracy", event.target.checked)}/>
              <Checkbox name="confirmation_terms_privacy" error={fieldErrors.confirmation_terms_privacy} required label="I agree to TRACE's Terms & Conditions and Privacy Policy." checked={confirmations.terms_privacy} onChange={(event) => updateConfirmation("terms_privacy", event.target.checked)}/>
              <div>
                <Checkbox name="confirmation_nda_acknowledged" error={fieldErrors.confirmation_nda_acknowledged} required label="I agree to sign and comply with the TRACE Angel X Non-Disclosure Agreement (NDA)." checked={confirmations.nda_acknowledged} onChange={(event) => updateConfirmation("nda_acknowledged", event.target.checked)}/>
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
