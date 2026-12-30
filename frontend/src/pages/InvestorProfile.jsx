import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Pencil, X, MapPin, Network, ArrowUpRight, BriefcaseBusiness, Layers3, Handshake, TrendingUp } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Card, CardBody, CardHeader } from "@/components/Card";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { Textarea } from "@/components/Textarea";
import { Select } from "@/components/Select";
import { Checkbox } from "@/components/Checkbox";
import { MultiSelectDropdown } from "@/components/MultiSelectDropdown";
import { FileUpload } from "@/components/FileUpload";
import { PageLoader } from "@/components/Spinner";
import { ProtectedImage } from "@/components/ProtectedImage";
import { getMyProfile, updateInvestorProfile } from "@/api/profile";
import { getErrorMessage } from "@/lib/api";
import { formatCurrency } from "@/lib/format";
import {
  countryOptions,
  applyCountryCallingCode,
  expertiseOptions,
  geographicInterestOptions,
  investmentStageOptions,
  industryDomains,
  preferredSectorOptions,
  strategicSupportOptions,
  ticketSizeOptions,
} from "@/data/registrationOptions";

const formFromInvestor = (investor) => ({
  ...investor,
  investment_domains: investor.investment_domains || [],
  preferred_sectors: investor.preferred_sectors || [],
  investment_stages: investor.investment_stages || [],
  investment_range_min: investor.investment_range_min || "",
  investment_range_max: investor.investment_range_max || "",
  areas_of_expertise: investor.areas_of_expertise || [],
  strategic_contributions: investor.strategic_contributions || [],
  geographic_interests: investor.geographic_interests || [],
  has_prior_investment_experience: investor.has_prior_investment_experience ??
    Boolean(investor.investment_experience),
});

const displaySelections = (values = [], otherValue) => {
  const selections = [...values];
  if (selections.includes("Other") && otherValue) {
    return selections.map((value) => value === "Other" ? `Other: ${otherValue}` : value).join(", ");
  }
  return selections.join(", ");
};

const Field = ({ label, value }) => (
  <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
    <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-800">{value || "—"}</p>
  </div>
);

const FeatureCard = ({ icon: Icon, title, value }) => (
  <article className="group flex min-h-56 flex-col rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
    <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-violet-100 text-violet-700"><Icon className="size-7"/></div>
    <h3 className="text-lg font-bold text-slate-950">{title}</h3>
    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">{value || "Details coming soon."}</p>
    <span className="mt-auto flex size-10 items-center justify-center rounded-full border border-violet-100 text-violet-600"><ArrowUpRight className="size-5"/></span>
  </article>
);

export const InvestorProfile = () => {
  const [investor, setInvestor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [form, setForm] = useState({});
  useEffect(() => {
    getMyProfile()
      .then((response) => {
        setInvestor(response.data);
        setForm(formFromInvestor(response.data));
      })
      .finally(() => setLoading(false));
  }, []);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const toggleSelection = (field, option, checked) => {
    const current = form[field] || [];
    if (field === "strategic_contributions" && option === "None – Financial Investment Only" && checked) {
      update(field, [option]);
      return;
    }
    update(field, checked
      ? [...new Set([...current, option])]
      : current.filter((value) => value !== option));
  };
  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        full_name: form.full_name,
        organization: form.organization,
        designation: form.designation,
        phone: form.phone,
        linkedin_url: form.linkedin_url,
        country: form.country,
        city: form.city,
        location: [form.city, form.country].filter(Boolean).join(", "),
        bio: form.bio,
        has_prior_investment_experience: Boolean(form.has_prior_investment_experience),
        investment_experience: form.has_prior_investment_experience ? form.investment_experience : "",
        investment_domains: form.investment_domains,
        investment_domain_other: form.investment_domain_other,
        preferred_sectors: form.preferred_sectors,
        preferred_sector_other: form.preferred_sector_other,
        investment_stages: form.investment_stages,
        investment_stage_other: form.investment_stage_other,
        investment_ticket_size: form.investment_ticket_size,
        investment_ticket_size_other: form.investment_ticket_size === "Other" ? form.investment_ticket_size_other : "",
        investment_range_min: form.investment_range_min ?? "",
        investment_range_max: form.investment_range_max ?? "",
        investment_capacity: form.investment_capacity,
        areas_of_expertise: form.areas_of_expertise,
        expertise_other: form.expertise_other,
        strategic_contributions: form.strategic_contributions,
        strategic_support_other: form.strategic_support_other,
        geographic_interests: form.geographic_interests,
        geographic_interest_other: form.geographic_interest_other,
      };
      let updatePayload = payload;
      if (photoFile) {
        updatePayload = new FormData();
        Object.entries(payload).forEach(([key, value]) => {
          updatePayload.append(key, Array.isArray(value) ? JSON.stringify(value) : String(value ?? ""));
        });
        updatePayload.append("profile_photo", photoFile);
      }
      const response = await updateInvestorProfile(updatePayload);
      const updated = { ...response.data, user: investor.user };
      setInvestor(updated);
      window.dispatchEvent(new CustomEvent("profile-updated", { detail: updated }));
      setForm(formFromInvestor(response.data));
      setPhotoFile(null);
      setEditing(false);
      toast.success("Profile updated successfully");
    } catch (error) {
      toast.error(getErrorMessage(error, "Failed to update profile"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader/>;
  if (!investor) return null;

  if (editing) {
    return (
      <div>
        <PageHeader title="Edit Angel Profile" action={<Button variant="secondary" onClick={() => {
          setForm(formFromInvestor(investor));
          setPhotoFile(null);
          setEditing(false);
        }}><X className="size-4"/> Cancel</Button>}/>
        <form onSubmit={handleSave} className="space-y-6">
          <Card>
            <CardHeader title="Professional Information"/>
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2 rounded-2xl border border-violet-100 bg-violet-50/40 p-4">
                <FileUpload label="Angel profile photo" accept="image/png,image/jpeg,image/webp" hint="PNG, JPG, or WEBP · Up to 15 MB" value={photoFile} onChange={setPhotoFile}/>
                {investor.profile_photo_url && !photoFile && <p className="mt-2 text-xs text-slate-500">A photo is already saved. Upload another photo to replace it.</p>}
              </div>
              <Input label="Full Name" required value={form.full_name || ""} onChange={(event) => update("full_name", event.target.value)}/>
              <Input label="Organization" value={form.organization || ""} onChange={(event) => update("organization", event.target.value)}/>
              <Input label="Designation" value={form.designation || ""} onChange={(event) => update("designation", event.target.value)}/>
              <div>
                <Input label="Country" list="investor-profile-countries" required value={form.country || ""} onChange={(event) => {
                  update("country", event.target.value);
                  update("phone", applyCountryCallingCode(event.target.value, form.phone));
                }}/>
                <datalist id="investor-profile-countries">{countryOptions.map((country) => <option key={country} value={country}/>)}</datalist>
              </div>
              <Input label="City" value={form.city || ""} onChange={(event) => update("city", event.target.value)}/>
              <Input label="Phone Number" type="tel" required placeholder="+94 77 123 4567" value={form.phone || ""} onChange={(event) => update("phone", event.target.value)}/>
              <Input label="LinkedIn Profile" type="url" required value={form.linkedin_url || ""} onChange={(event) => update("linkedin_url", event.target.value)}/>
              <Textarea label="Short Bio" className="sm:col-span-2" value={form.bio || ""} onChange={(event) => update("bio", event.target.value)}/>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Investment Focus"/>
            <CardBody className="space-y-5">
              <MultiSelectDropdown label="Industry domains" options={industryDomains} value={form.investment_domains} onChange={(value) => update("investment_domains", value)}/>
              {form.investment_domains.includes("Other") && <Input label="Other domain" required value={form.investment_domain_other || ""} onChange={(event) => update("investment_domain_other", event.target.value)}/>}
              <MultiSelectDropdown label="Industries / Technologies" options={preferredSectorOptions} value={form.preferred_sectors} onChange={(value) => update("preferred_sectors", value)}/>
              {form.preferred_sectors.includes("Other") && <Input label="Other industry or technology" required value={form.preferred_sector_other || ""} onChange={(event) => update("preferred_sector_other", event.target.value)}/>}
              <MultiSelectDropdown label="Preferred investment stages" options={investmentStageOptions} value={form.investment_stages} onChange={(value) => update("investment_stages", value)}/>
              {form.investment_stages.includes("Other") && <Input label="Other investment stage" required value={form.investment_stage_other || ""} onChange={(event) => update("investment_stage_other", event.target.value)}/>}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Investment Capacity"/>
            <CardBody className="grid gap-4 sm:grid-cols-2">
              <Select label="Average investment ticket size" required value={form.investment_ticket_size || ""} onChange={(event) => update("investment_ticket_size", event.target.value)} placeholder="Select a ticket size" options={ticketSizeOptions.map((option) => ({ label: option, value: option }))}/>
              {form.investment_ticket_size === "Other" && <Input label="Other average ticket size (LKR)" type="number" min="0.01" step="any" required value={form.investment_ticket_size_other ?? ""} onChange={(event) => update("investment_ticket_size_other", event.target.value)}/>}
              <Input label="Minimum investment per deal (LKR)" type="number" min="0.01" step="any" value={form.investment_range_min ?? ""} onChange={(event) => update("investment_range_min", event.target.value)}/>
              <Input label="Maximum investment per deal (LKR)" type="number" min="0.01" step="any" value={form.investment_range_max ?? ""} onChange={(event) => update("investment_range_max", event.target.value)}/>
              <Input label="Available investment capacity (LKR)" type="number" min="3000000" step="any" required hint="Minimum guideline: LKR 3,000,000." value={form.investment_capacity ?? ""} onChange={(event) => update("investment_capacity", event.target.value)}/>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Expertise & Strategic Support"/>
            <CardBody className="space-y-5">
              <MultiSelectDropdown label="Areas of professional expertise" options={expertiseOptions} value={form.areas_of_expertise} onChange={(value) => update("areas_of_expertise", value)}/>
              {form.areas_of_expertise.includes("Other") && <Input label="Other expertise" required value={form.expertise_other || ""} onChange={(event) => update("expertise_other", event.target.value)}/>}
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-slate-700">Strategic support for portfolio companies</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {strategicSupportOptions.map((option) => (
                    <Checkbox key={option} label={option} checked={form.strategic_contributions.includes(option)} onChange={(event) => toggleSelection("strategic_contributions", option, event.target.checked)}/>
                  ))}
                </div>
              </fieldset>
              {form.strategic_contributions.includes("Other") && <Input label="Other strategic support" required value={form.strategic_support_other || ""} onChange={(event) => update("strategic_support_other", event.target.value)}/>}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Previous Investment Experience & Geographic Preferences"/>
            <CardBody className="space-y-5">
              <Select label="Have you previously invested in startups or early-stage businesses?" required value={form.has_prior_investment_experience ? "Yes" : "No"} onChange={(event) => update("has_prior_investment_experience", event.target.value === "Yes")} options={[
                { label: "Yes", value: "Yes" },
                { label: "No", value: "No" },
              ]}/>
              {form.has_prior_investment_experience && <Textarea label="Briefly describe your previous investment experience" value={form.investment_experience || ""} onChange={(event) => update("investment_experience", event.target.value)}/>}
              <MultiSelectDropdown label="Preferred investment countries or geographical markets" options={geographicInterestOptions} value={form.geographic_interests} onChange={(value) => update("geographic_interests", value)}/>
              {form.geographic_interests.includes("Other") && <Input label="Other geographic market" required value={form.geographic_interest_other || ""} onChange={(event) => update("geographic_interest_other", event.target.value)}/>}
            </CardBody>
          </Card>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => {
              setForm(formFromInvestor(investor));
              setPhotoFile(null);
              setEditing(false);
            }}>Cancel</Button>
            <Button type="submit" loading={saving}>Save Changes</Button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="My Profile" action={<Button onClick={() => setEditing(true)}><Pencil className="size-4"/> Edit Profile</Button>}/>
      <div className="space-y-6">
        <section className="grid items-center gap-8 rounded-3xl bg-gradient-to-br from-violet-50 via-white to-slate-50 p-6 sm:p-10 lg:grid-cols-[1fr_1.05fr] lg:gap-12">
          <div>
            <p className="mb-3 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.24em] text-violet-600">Welcome to my profile <span className="h-px w-14 bg-violet-300"/></p>
            <h2 className="text-4xl font-black leading-tight tracking-tight text-slate-950 sm:text-6xl">{investor.full_name || "Angel profile"}</h2>
            <div className="mt-5 inline-flex flex-wrap items-center gap-x-4 gap-y-2 rounded-full bg-violet-100/70 px-4 py-2.5 text-sm font-medium text-slate-800">
              <span className="inline-flex items-center gap-2"><MapPin className="size-4 text-violet-700"/>{[investor.city, investor.country || investor.location].filter(Boolean).join(", ") || "Location not provided"}</span>
              {investor.organization && <span className="hidden h-5 w-px bg-violet-200 sm:block"/>}
              {investor.organization && <span>{investor.organization}</span>}
            </div>
            {(investor.designation || investor.bio) && <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">{investor.designation}{investor.designation && investor.bio ? " · " : ""}{investor.bio}</p>}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {investor.linkedin_url && <a href={/^https?:\/\//i.test(investor.linkedin_url) ? investor.linkedin_url : `https://${investor.linkedin_url}`} target="_blank" rel="noreferrer" className="flex size-11 items-center justify-center rounded-xl border border-violet-100 bg-white text-slate-600 shadow-sm hover:text-violet-700" aria-label="LinkedIn profile"><Network className="size-5"/></a>}
              {investor.organization && <span className="flex size-11 items-center justify-center rounded-xl border border-violet-100 bg-white text-slate-600 shadow-sm" title={investor.organization}><BriefcaseBusiness className="size-5"/></span>}
            </div>
          </div>
          <div className="relative h-64 overflow-hidden rounded-2xl bg-slate-200 shadow-lg sm:h-80 lg:h-96">
            {investor.profile_photo_url ? <ProtectedImage src={investor.profile_photo_url} alt={`${investor.full_name || "Angel"} profile photo`} className="h-full w-full object-cover"/> : <img src="/trace-hero.jpg" alt="TRACE Angel community" className="h-full w-full object-cover"/>}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/45 to-transparent"/>
            {investor.investment_ticket_size && <span className="absolute bottom-4 left-4 rounded-full border border-white/30 bg-white/90 px-4 py-2 text-xs font-bold text-violet-800">Typical ticket: {investor.investment_ticket_size}</span>}
          </div>
        </section>

        <section className="border-t border-slate-200 pt-7">
          <p className="mb-2 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.24em] text-violet-600">Featured <span className="h-px w-14 bg-violet-300"/></p>
          <h2 className="mb-5 text-3xl font-semibold tracking-tight text-slate-950">Investment Profile</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <FeatureCard icon={Layers3} title="Investment Focus" value={displaySelections(investor.investment_domains, investor.investment_domain_other) || displaySelections(investor.preferred_sectors, investor.preferred_sector_other)}/>
            <FeatureCard icon={TrendingUp} title="Investment Stages" value={displaySelections(investor.investment_stages, investor.investment_stage_other)}/>
            <FeatureCard icon={BriefcaseBusiness} title="Capacity" value={investor.investment_capacity ? `Available capacity: ${formatCurrency(investor.investment_capacity)}` : investor.investment_ticket_size}/>
            <FeatureCard icon={Handshake} title="Strategic Support" value={displaySelections(investor.strategic_contributions, investor.strategic_support_other) || displaySelections(investor.areas_of_expertise, investor.expertise_other)}/>
          </div>
        </section>

        <Card className="overflow-hidden rounded-3xl border-slate-200/80">
          <CardHeader title="Professional Information" subtitle="Contact and background" className="bg-slate-50/70"/>
          <CardBody className="grid gap-3 sm:grid-cols-2">
            <Field label="Account Email" value={investor.user?.email}/>
            <Field label="Full Name" value={investor.full_name}/>
            <Field label="Organization" value={investor.organization}/>
            <Field label="Designation" value={investor.designation}/>
            <Field label="Phone Number" value={investor.phone}/>
            <Field label="LinkedIn Profile" value={investor.linkedin_url}/>
            <Field label="Country" value={investor.country || investor.location}/>
            <Field label="City" value={investor.city}/>
            <div className="sm:col-span-2"><Field label="Short Bio" value={investor.bio}/></div>
          </CardBody>
        </Card>

        <Card className="overflow-hidden rounded-3xl border-slate-200/80">
          <CardHeader title="Investment Focus" subtitle="Sectors and stages of interest" className="bg-slate-50/70"/>
          <CardBody className="grid gap-3 sm:grid-cols-2">
            <Field label="Industry Domains" value={displaySelections(investor.investment_domains, investor.investment_domain_other)}/>
            <Field label="Industries / Technologies" value={displaySelections(investor.preferred_sectors, investor.preferred_sector_other)}/>
            <Field label="Preferred Investment Stages" value={displaySelections(investor.investment_stages, investor.investment_stage_other)}/>
          </CardBody>
        </Card>

        <Card className="overflow-hidden rounded-3xl border-slate-200/80">
          <CardHeader title="Investment Capacity" subtitle="Typical ticket and available capital" className="bg-slate-50/70"/>
          <CardBody className="grid gap-3 sm:grid-cols-2">
            <Field label="Average Ticket Size" value={investor.investment_ticket_size === "Other" && investor.investment_ticket_size_other
              ? `Other - ${formatCurrency(investor.investment_ticket_size_other)}`
              : investor.investment_ticket_size}/>
            <Field label="Minimum Investment per Deal" value={investor.investment_range_min
              ? formatCurrency(investor.investment_range_min)
              : investor.minimum_deal_amount ? formatCurrency(investor.minimum_deal_amount) : undefined}/>
            <Field label="Maximum Investment per Deal" value={investor.investment_range_max ? formatCurrency(investor.investment_range_max) : undefined}/>
            <Field label="Available Investment Capacity" value={investor.investment_capacity ? formatCurrency(investor.investment_capacity) : undefined}/>
          </CardBody>
        </Card>

        <Card className="overflow-hidden rounded-3xl border-slate-200/80">
          <CardHeader title="Expertise & Strategic Support" subtitle="Ways you can support portfolio companies" className="bg-slate-50/70"/>
          <CardBody className="grid gap-3 sm:grid-cols-2">
            <Field label="Areas of Expertise" value={displaySelections(investor.areas_of_expertise, investor.expertise_other)}/>
            <Field label="Strategic Support" value={displaySelections(investor.strategic_contributions, investor.strategic_support_other)}/>
          </CardBody>
        </Card>

        <Card className="overflow-hidden rounded-3xl border-slate-200/80">
          <CardHeader title="Previous Investment Experience & Geographic Preferences" subtitle="Track record and preferred markets" className="bg-slate-50/70"/>
          <CardBody className="grid gap-3 sm:grid-cols-2">
            <Field label="Previously Invested" value={investor.has_prior_investment_experience ? "Yes" : investor.has_prior_investment_experience === false ? "No" : undefined}/>
            <Field label="Experience Details" value={investor.investment_experience}/>
            <Field label="Preferred Markets" value={displaySelections(investor.geographic_interests, investor.geographic_interest_other)}/>
            <Field label="Application Status" value={investor.user?.account_status?.replaceAll("_", " ")}/>
            <Field label="NDA Signing Status" value={investor.nda_status === "SIGNED" ? "Signed" : "Pending - check Documents for an NDA to sign"}/>
          </CardBody>
        </Card>
      </div>
    </div>
  );
};
