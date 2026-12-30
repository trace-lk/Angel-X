const industryDomains = require("../../shared/industryDomains.json");

const investmentStages = ["Pre-Seed", "Seed", "Series A / Growth", "Other"];
const investmentDomains = industryDomains;
const preferredSectors = [
    "Deep-Tech & AI",
    "MedTech & BioTech",
    "FinTech",
    "AgriTech",
    "Sustainability & CleanTech",
    "EdTech",
    "HealthTech",
    "SaaS & Enterprise Solutions",
    "E-commerce & Retail",
    "Mobility & Transport",
    "Other",
];
const areasOfExpertise = [
    "Business Strategy",
    "Sales & Marketing",
    "Finance & Investment",
    "Technology & Product Development",
    "Operations & Management",
    "Legal & Compliance",
    "Human Resources & Executive Hiring",
    "Corporate Governance",
    "International Business & Expansion",
    "Other",
];
const strategicContributions = [
    "Sales & Marketing",
    "Cross-border Expansion & Global Market Access",
    "Corporate Partnerships & B2B Customer Introductions",
    "Technical Mentorship & Product Scaling Strategy",
    "Executive Hiring",
    "Governance & Board Leadership",
    "Financial Advisory",
    "Business Strategy & Operational Support",
    "Industry Networking",
    "None – Financial Investment Only",
    "Other",
];
const geographicInterests = [
    "Sri Lanka",
    "South Asia",
    "Southeast Asia",
    "Middle East",
    "Europe",
    "North America",
    "Africa",
    "Global",
    "Other",
];
const ticketSizes = [
    "LKR 3–5 Million",
    "LKR 5–10 Million",
    "LKR 10–30 Million",
    "Above LKR 30 Million",
    "Other",
];

module.exports = {
    industryDomains,
    investmentDomains,
    investmentStages,
    preferredSectors,
    areasOfExpertise,
    strategicContributions,
    geographicInterests,
    ticketSizes,
};
