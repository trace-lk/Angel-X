const mongoose = require("mongoose");
const Startup = require("../models/Startup");
const Investor = require("../models/Investor");
const { industryDomains } = require("../config/registrationOptions");
const CohortApplication = require("../models/CohortApplication");
const User = require("../models/User");
const ConnectionRequest = require("../models/ConnectionRequest");
const Cohort = require("../models/Cohort");

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const normalizeStartupName = (value) => String(value || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
const investmentRanges = {
    UNDER_3M: { min: null, max: 3_000_000, maxInclusive: false },
    "3_5M": { min: 3_000_000, minInclusive: true, max: 5_000_000, maxInclusive: false },
    "5_10M": { min: 5_000_000, minInclusive: true, max: 10_000_000, maxInclusive: false },
    "10_30M": { min: 10_000_000, minInclusive: true, max: 30_000_000, maxInclusive: true },
    ABOVE_30M: { min: 30_000_000, minInclusive: false, max: null },
};
const investmentAmountFilters = {
    UNDER_3M: { $gte: 0, $lt: 3_000_000 },
    "3_5M": { $gte: 3_000_000, $lt: 5_000_000 },
    "5_10M": { $gte: 5_000_000, $lt: 10_000_000 },
    "10_30M": { $gte: 10_000_000, $lte: 30_000_000 },
    ABOVE_30M: { $gt: 30_000_000 },
};
const investmentAmountMatchesRange = (value, rangeKey) => {
    if (!Object.prototype.hasOwnProperty.call(investmentRanges, rangeKey)) return false;
    const range = investmentRanges[rangeKey];
    const text = String(value ?? "").replace(/,/g, "").trim().toLowerCase();
    const numbers = text.match(/\d+(?:\.\d+)?/g)?.map(Number) || [];
    if (!numbers.length || numbers.some((amount) => !Number.isFinite(amount))) return false;
    const multiplier = /million|mn|\d\s*m\b/i.test(text)
        ? 1_000_000
        : /thousand|\d\s*k\b/i.test(text) ? 1_000 : 1;
    const amountMin = Math.min(...numbers) * multiplier;
    const amountMax = Math.max(...numbers) * multiplier;
    const matchesLowerBound = range.min === null ||
        (range.minInclusive ? amountMax >= range.min : amountMax > range.min);
    const matchesUpperBound = range.max === null ||
        (range.maxInclusive ? amountMin <= range.max : amountMin < range.max);
    return matchesLowerBound && matchesUpperBound;
};
const safeExternalUrl = (value) => /^https?:\/\/\S+$/i.test(String(value || "").trim())
    ? String(value).trim()
    : undefined;

const publicStartup = (startup, category, connectionStatus) => {
    const data = {
        _id: startup._id,
        record_type: "STARTUP_PROFILE",
        startup_name: startup.startup_name,
        logo_url: startup.logo_url,
        industry: startup.industry,
        industry_other: startup.industry_other,
        location: startup.location,
        country: startup.country,
        city: startup.city,
        registered_business_name: startup.registered_business_name,
        description: startup.description,
        problem: startup.problem,
        solution: startup.solution,
        product_service_name: startup.product_service_name,
        product_service: startup.product_service,
        product_status: startup.product_status,
        business_operating_duration: startup.business_operating_duration,
        detailed_business_description: startup.detailed_business_description,
        intellectual_property_status: startup.intellectual_property_status,
        current_challenges: startup.current_challenges,
        future_business_plans: startup.future_business_plans,
        target_market: startup.target_market,
        business_model: startup.business_model,
        competitors: startup.competitors,
        current_achievements: startup.current_achievements,
        demo_url: safeExternalUrl(startup.demo_url),
        website: safeExternalUrl(startup.website),
        linkedin_url: safeExternalUrl(startup.linkedin_url),
        investment_use: startup.investment_use,
        startup_stage: startup.startup_stage,
        readiness_category: startup.readiness_category,
        investment_seeking: startup.investment_seeking,
        funding_stage: startup.funding_stage,
        programme_sources: startup.programme_sources,
        cohort_year: startup.cohort?.year,
        directory_category: category,
        evaluation_status: category === "ANGEL_X_CURATED" ? startup.evaluation_status : undefined,
        selection_stages: category === "ANGEL_X_CURATED" ? startup.selection_stages || [] : undefined,
        connection_request_allowed: Boolean(
            startup.investor_visibility_consent &&
            ["ANGEL_X_CURATED", "TRACE_NETWORK", "BOTH"].includes(startup.investor_directory_visibility)
        ),
        contact_access_status: connectionStatus || null,
    };

    if (startup.equity_visibility_approved) {
        data.equity_percentage = startup.equity_percentage;
    }
    if (startup.investment_amount_visibility_approved) {
        data.investment_amount = startup.investment_amount;
    }
    if (connectionStatus === "ACCEPTED") {
        data.founder_name = startup.founder_name;
        data.official_email = startup.official_email || startup.user?.email;
        data.phone = startup.phone;
    }

    return data;
};

const publicCohortApplication = (application, contactAccessStatus = null) => {
    const data = {
        _id: application._id,
        record_type: "COHORT_APPLICATION",
        startup_name: application.business_name,
        description: application.elevator_pitch,
        website_or_social: safeExternalUrl(application.website_or_social),
        investment_sought_lkr: application.investment_sought_lkr,
        equity_offered_percent: application.equity_offered_percent,
        gross_sales_revenue_ytd_a: application.gross_sales_revenue_ytd_a,
        gross_sales_revenue_ytd_b: application.gross_sales_revenue_ytd_b,
        use_of_funds_and_vision: application.use_of_funds_and_vision,
        investment_seeking: Boolean(application.investment_sought_lkr),
        cohort_year: application.cohort_year,
        selection_stages: application.selection_stages || [],
        directory_category: "ANGEL_X_CURATED",
        evaluation_status: application.selection_stages?.includes("ANGEL_X_FINALIST") ? "PITCHING_SELECTED" : undefined,
        connection_request_allowed: true,
        contact_access_status: contactAccessStatus,
    };
    if (contactAccessStatus === "ACCEPTED") {
        data.founder_name = application.lead_name;
        data.official_email = application.contact_email || application.submission_email;
        data.phone = application.phone;
    }
    return data;
};

const startupPeerSummary = (startup, contactAccessStatus = null) => {
    const data = {
        _id: startup._id,
        record_type: "STARTUP_PROFILE",
        startup_name: startup.startup_name,
        logo_url: startup.logo_url || null,
        industry: startup.industry || null,
        cohort_year: startup.cohort?.year || null,
        about_product: [...new Set([
            startup.product_service_name,
            startup.product_service,
            startup.description,
        ].map((value) => String(value || "").trim()).filter(Boolean))].join("\n\n") || null,
        directory_category: "ANGEL_X_CURATED",
        contact_access_status: contactAccessStatus,
    };
    return data;
};

const cohortApplicationPeerSummary = (application, startupProfile, contactAccessStatus = null) => {
    const data = {
        _id: application._id,
        record_type: "COHORT_APPLICATION",
        startup_name: application.business_name,
        logo_url: startupProfile?.logo_url || null,
        industry: startupProfile?.industry || null,
        cohort_year: application.cohort_year,
        about_product: [application.elevator_pitch, startupProfile?.product_service]
            .map((value) => String(value || "").trim())
            .filter(Boolean)
            .join("\n\n") || null,
        directory_category: "ANGEL_X_CURATED",
        contact_access_status: contactAccessStatus,
    };
    return data;
};

const visibleFilter = (category) => {
    if (category === "ANGEL_X_CURATED") {
        return {
            investor_directory_visibility: { $in: ["ANGEL_X_CURATED", "BOTH"] },
            investor_visibility_consent: true,
            evaluation_status: "PITCHING_SELECTED",
        };
    }
    return {
        investor_directory_visibility: { $in: ["TRACE_NETWORK", "BOTH"] },
        investor_visibility_consent: true,
    };
};

const isEligible = async (startup, category) => {
    if (category === "ANGEL_X_CURATED") {
        return Boolean(startup?.startup_name?.trim());
    }
    if (
        !startup || !startup.investor_visibility_consent || !startup.startup_name?.trim() ||
        !startup.industry?.trim() || !startup.description?.trim() || !startup.product_service?.trim() ||
        !startup.startup_stage ||
        !["PRODUCT_SERVICE_READY", "BUSINESS_READY", "OPERATING_GROWTH_READY", "PRODUCT_LAUNCH_READY"].includes(startup.readiness_category)
    ) return false;
    return ["TRACE_NETWORK", "BOTH"].includes(startup.investor_directory_visibility);
};

const getStartups = async (req, res) => {
    try {
        const startups = await Startup.find()
            .select("+investment_success")
            .populate("user", "email account_status role")
            .populate("cohort", "cohort_name year")
            .sort({ createdAt: -1 });
        return res.json({ success: true, data: startups });
    } catch (error) {
        console.error("Failed to retrieve startups:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve startups" });
    }
};

const getStartupApplicantDirectory = async (req, res) => {
    try {
        const currentStartup = await Startup.findOne({ user: req.user.id }).select("_id cohort").lean();
        if (!currentStartup?.cohort) return res.json({ success: true, data: [] });
        const approvedStartupUsers = await User.find({
            role: "STARTUP",
            account_status: "APPROVED",
            _id: { $ne: req.user.id },
        }).distinct("_id");
        const startupProfiles = await Startup.find({
            user: { $in: approvedStartupUsers },
            cohort: currentStartup.cohort,
            _id: { $ne: currentStartup._id },
        })
            .select("startup_name logo_url industry product_service_name description product_service cohort")
            .populate("cohort", "year")
            .sort({ startup_name: 1 })
            .lean();
        const data = startupProfiles.map((startup) => ({
                startup_name: startup.startup_name,
                cohort_year: startup.cohort?.year || null,
                logo_url: startup.logo_url || null,
                domain: startup.industry || null,
                about_product: [...new Set([
                    startup.product_service_name,
                    startup.description,
                    startup.product_service,
                ].map((value) => String(value || "").trim()).filter(Boolean))].join("\n\n") || null,
            })).sort((left, right) =>
            Number(right.cohort_year || 0) - Number(left.cohort_year || 0) ||
            left.startup_name.localeCompare(right.startup_name)
        );
        return res.json({ success: true, data });
    } catch (error) {
        console.error("Failed to retrieve startup applicant directory:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve startup directory" });
    }
};

const getStartupDirectory = async (req, res) => {
    try {
        const category = req.query.category === "ANGEL_X_CURATED" ? "ANGEL_X_CURATED" : "TRACE_NETWORK";
        if (req.user.role === "INVESTOR" && category !== "ANGEL_X_CURATED") {
            const investor = await Investor.findOne({ user: req.user.id }).select("nda_status").lean();
            if (investor?.nda_status !== "SIGNED") {
                return res.status(403).json({ success: false, message: "Sign the TRACE NDA to access the startup directory" });
            }
        } else if (category !== "ANGEL_X_CURATED") {
            return res.status(403).json({ success: false, message: "Startups can view the Angel X curated directory only" });
        }
        const asString = (value) => (typeof value === "string" ? value.trim() : "");
        const industry = asString(req.query.industry);
        const startup_stage = asString(req.query.startup_stage);
        const source = asString(req.query.source);
        const location = asString(req.query.location);
        const readiness_category = asString(req.query.readiness_category);
        const search = asString(req.query.search);
        const selectionStage = asString(req.query.selection_stage);
        const cohortYear = req.query.cohort_year ? Number(req.query.cohort_year) : null;
        const investmentRange = req.user.role === "INVESTOR" ? asString(req.query.investment_range) : undefined;
        const startupViewer = req.user.role === "STARTUP";
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));
        if (investmentRange && !Object.prototype.hasOwnProperty.call(investmentRanges, investmentRange)) {
            return res.status(400).json({ success: false, message: "Invalid investment range" });
        }
        const selectionStages = ["ALL_APPLICATIONS", "ROUND_1", "ROUND_2", "MINI_PITCH", "ANGEL_X_FINALIST"];
        if (selectionStage && !selectionStages.includes(selectionStage)) {
            return res.status(400).json({ success: false, message: "Invalid Angel X selection stage" });
        }
        if (cohortYear !== null && (!Number.isInteger(cohortYear) || cohortYear < 2000 || cohortYear > 2200)) {
            return res.status(400).json({ success: false, message: "Invalid cohort year" });
        }
        const [registeredCohortYears, applicationCohortYears] = await Promise.all([
            Cohort.distinct("year"),
            CohortApplication.distinct("cohort_year"),
        ]);
        const availableCohortYears = [...new Set([...registeredCohortYears, ...applicationCohortYears]
            .map(Number).filter(Number.isInteger))].sort((left, right) => right - left);
        const approvedUserFilter = { role: "STARTUP", account_status: "APPROVED" };
        if (startupViewer) approvedUserFilter._id = { $ne: req.user.id };
        const approvedUsers = await User.find(approvedUserFilter).distinct("_id");
        const filter = {
            user: { $in: approvedUsers },
            ...(category === "ANGEL_X_CURATED" ? {} : visibleFilter(category)),
            startup_name: { $exists: true, $ne: "" },
            ...(category === "ANGEL_X_CURATED" ? {} : {
                industry: { $exists: true, $ne: "" },
                description: { $exists: true, $ne: "" },
                product_service: { $exists: true, $ne: "" },
                startup_stage: { $exists: true, $ne: "" },
                readiness_category: { $in: ["PRODUCT_SERVICE_READY", "BUSINESS_READY", "OPERATING_GROWTH_READY", "PRODUCT_LAUNCH_READY"] },
            }),
        };
        const curatedProfileFilter = category === "ANGEL_X_CURATED"
            ? { ...filter, evaluation_status: "PITCHING_SELECTED" }
            : { ...filter };

        if (industry) filter.industry = industry;
        if (startup_stage) filter.startup_stage = startup_stage;
        if (source) filter.programme_sources = source;
        if (location) filter.location = new RegExp(escapeRegex(location), "i");
        if (readiness_category) filter.readiness_category = readiness_category;
        if (investmentRange) {
            filter.investment_seeking = true;
            filter.investment_amount_visibility_approved = true;
            filter.investment_amount = investmentAmountFilters[investmentRange];
        }
        if (search) {
            const searchPattern = new RegExp(escapeRegex(search), "i");
            filter.$or = [
                { startup_name: searchPattern },
                { industry: searchPattern },
                { product_service: searchPattern },
            ];
        }

        if (category === "ANGEL_X_CURATED" && (
            startupViewer || (selectionStage && selectionStage !== "ANGEL_X_FINALIST")
        )) {
            const applicationFilter = startupViewer || selectionStage === "ALL_APPLICATIONS"
                ? {}
                : { selection_stages: selectionStage };
            const searchPattern = search ? new RegExp(escapeRegex(search), "i") : null;
            const peerProfileFilter = startupViewer
                ? { user: { $in: approvedUsers }, startup_name: { $exists: true, $ne: "" } }
                : {
                    user: { $in: approvedUsers },
                    startup_name: { $exists: true, $ne: "" },
                };
            if (!startupViewer) {
                if (selectionStage !== "ALL_APPLICATIONS") {
                    peerProfileFilter.selection_stages = selectionStage;
                }
            }
            if (startupViewer && industry) peerProfileFilter.industry = industry;
            const applicationsQuery = CohortApplication.find(cohortYear
                ? { ...applicationFilter, cohort_year: cohortYear }
                : applicationFilter)
                .select(startupViewer
                    ? "business_name elevator_pitch cohort_year"
                    : "business_name elevator_pitch website_or_social investment_sought_lkr equity_offered_percent gross_sales_revenue_ytd_a gross_sales_revenue_ytd_b use_of_funds_and_vision cohort_year selection_stages")
                .sort({ cohort_year: -1, business_name: 1 })
                .lean();
            const profilesQuery = Startup.find(peerProfileFilter);
            if (startupViewer) {
                profilesQuery.select("startup_name logo_url industry cohort product_service_name product_service description");
            }
            const [applications, profiles] = await Promise.all([
                applicationsQuery,
                profilesQuery.populate("cohort", "cohort_name year").sort({ startup_name: 1 }).lean(),
            ]);
            const profilesByKey = new Map(profiles.map((startup) => [
                `${startup.cohort?.year || ""}:${normalizeStartupName(startup.startup_name)}`,
                startup,
            ]));
            const matchingProfiles = profiles.filter((startup) => !searchPattern || [
                    startup.startup_name,
                    startup.industry,
                    startup.product_service_name,
                    startup.product_service,
                    startup.description,
                ].some((value) => searchPattern.test(value || "")))
                .filter((startup) => !industry || startup.industry === industry)
                .filter((startup) => !startup_stage || startup.startup_stage === startup_stage)
                .filter((startup) => !location || new RegExp(escapeRegex(location), "i").test(startup.location || ""))
                .filter((startup) => !readiness_category || startup.readiness_category === readiness_category)
                .filter((startup) => !investmentRange || (
                    startup.investment_seeking &&
                    startup.investment_amount_visibility_approved &&
                    investmentAmountMatchesRange(startup.investment_amount, investmentRange)
                ))
                .filter((startup) => !cohortYear || Number(startup.cohort?.year) === cohortYear);
            const profilesToDeduplicate = matchingProfiles;
            const profileKeys = new Set(profilesToDeduplicate.map((startup) =>
                `${startup.cohort?.year || ""}:${normalizeStartupName(startup.startup_name)}`
            ));
            const applicationEntries = applications.filter((application) => {
                const profile = profilesByKey.get(`${application.cohort_year}:${normalizeStartupName(application.business_name)}`);
                if (profileKeys.has(`${application.cohort_year}:${normalizeStartupName(application.business_name)}`)) return false;
                if (!profile && (industry || startup_stage || location || readiness_category)) return false;
                if (profile && industry && profile.industry !== industry) return false;
                if (profile && startup_stage && profile.startup_stage !== startup_stage) return false;
                if (profile && location && !new RegExp(escapeRegex(location), "i").test(profile.location || "")) return false;
                if (profile && readiness_category && profile.readiness_category !== readiness_category) return false;
                if (investmentRange && !investmentAmountMatchesRange(application.investment_sought_lkr, investmentRange)) return false;
                if (searchPattern && ![
                    application.business_name,
                    application.elevator_pitch,
                    profile?.startup_name,
                    profile?.industry,
                    profile?.product_service,
                ].some((value) => searchPattern.test(value || ""))) return false;
                return true;
            }).map((application) => {
                const profile = profilesByKey.get(`${application.cohort_year}:${normalizeStartupName(application.business_name)}`);
                return startupViewer
                    ? cohortApplicationPeerSummary(application, profile)
                    : publicCohortApplication(application);
            });
            const entries = [
                ...matchingProfiles.map((startup) => startupViewer
                    ? startupPeerSummary(startup)
                    : publicStartup(startup, category)),
                ...applicationEntries,
            ].sort((a, b) => Number(b.cohort_year || 0) - Number(a.cohort_year || 0) || a.startup_name.localeCompare(b.startup_name));
            const total = entries.length;
            return res.json({
                success: true,
                data: entries.slice((page - 1) * limit, page * limit),
                pagination: { page, limit, total, pages: Math.ceil(total / limit) },
                cohort_years: availableCohortYears,
            });
        }

        if (category === "ANGEL_X_CURATED") {
            const canIncludeCohortApplications = !industry &&
                !startup_stage &&
                !location &&
                !readiness_category &&
                (!source || source === "ANGEL_X");
            const applicationFilter = { selection_stages: "ANGEL_X_FINALIST" };
            if (cohortYear) applicationFilter.cohort_year = cohortYear;
            const searchPattern = search ? new RegExp(escapeRegex(search), "i") : null;
            const locationPattern = location ? new RegExp(escapeRegex(location), "i") : null;
            if (search) {
                applicationFilter.$or = [
                    { business_name: searchPattern },
                    { elevator_pitch: searchPattern },
                ];
            }
            const [startupProfiles, cohortApplications] = await Promise.all([
                Startup.find(curatedProfileFilter).populate("cohort", "cohort_name year").sort({ startup_name: 1 }).lean(),
                canIncludeCohortApplications
                    ? CohortApplication.find(applicationFilter)
                        .select("business_name elevator_pitch website_or_social investment_sought_lkr equity_offered_percent gross_sales_revenue_ytd_a gross_sales_revenue_ytd_b use_of_funds_and_vision cohort_year")
                        .sort({ business_name: 1 })
                        .lean()
                    : [],
            ]);
            const matchingStartupProfiles = startupProfiles.filter((startup) => {
                if (cohortYear && Number(startup.cohort?.year) !== cohortYear) return false;
                if (industry && startup.industry !== industry) return false;
                if (startup_stage && startup.startup_stage !== startup_stage) return false;
                if (source && !(startup.programme_sources || []).includes(source)) return false;
                if (locationPattern && !locationPattern.test(startup.location || "")) return false;
                if (readiness_category && startup.readiness_category !== readiness_category) return false;
                if (searchPattern && ![
                    startup.startup_name,
                    startup.industry,
                    startup.product_service,
                ].some((value) => searchPattern.test(value || ""))) return false;
                if (investmentRange && (
                    !startup.investment_seeking ||
                    !startup.investment_amount_visibility_approved ||
                    !investmentAmountMatchesRange(startup.investment_amount, investmentRange)
                )) return false;
                return true;
            });
            const applicationDetails = [
                "elevator_pitch",
                "website_or_social",
                "investment_sought_lkr",
                "equity_offered_percent",
                "gross_sales_revenue_ytd_a",
                "gross_sales_revenue_ytd_b",
                "use_of_funds_and_vision",
            ];
            const applicationCompleteness = (application) => applicationDetails
                .filter((field) => String(application[field] || "").trim()).length;
            const applicationsByStartup = new Map();
            for (const application of cohortApplications) {
                const key = `${application.cohort_year}:${normalizeStartupName(application.business_name)}`;
                const current = applicationsByStartup.get(key);
                if (!current || applicationCompleteness(application) > applicationCompleteness(current)) {
                    applicationsByStartup.set(key, application);
                }
            }
            const profileKeys = new Set(startupProfiles.map((startup) =>
                `${startup.cohort?.year || ""}:${normalizeStartupName(startup.startup_name)}`
            ));
            const profilesByKey = new Map(startupProfiles.map((startup) => [
                `${startup.cohort?.year || ""}:${normalizeStartupName(startup.startup_name)}`,
                startup,
            ]));
            const curatedEntries = [
                ...matchingStartupProfiles.map((startup) => startupViewer
                    ? startupPeerSummary(startup)
                    : publicStartup(startup, category)),
                ...Array.from(applicationsByStartup.values())
                    .filter((application) => !profileKeys.has(
                        `${application.cohort_year}:${normalizeStartupName(application.business_name)}`
                    ))
                    .filter((application) =>
                        !investmentRange || investmentAmountMatchesRange(application.investment_sought_lkr, investmentRange)
                    )
                    .map((application) => startupViewer
                        ? cohortApplicationPeerSummary(
                            application,
                            profilesByKey.get(`${application.cohort_year}:${normalizeStartupName(application.business_name)}`)
                        )
                        : publicCohortApplication(application)),
            ].sort((a, b) => {
                const cohortDifference = Number(b.cohort_year || 0) - Number(a.cohort_year || 0);
                return cohortDifference || a.startup_name.localeCompare(b.startup_name);
            });
            const total = curatedEntries.length;
            const startups = curatedEntries.slice((page - 1) * limit, page * limit);
            return res.json({
                success: true,
                data: startups,
                pagination: { page, limit, total, pages: Math.ceil(total / limit) },
                cohort_years: availableCohortYears,
            });
        }

        const [total, startups] = await Promise.all([
            Startup.countDocuments(filter),
            Startup.find(filter)
                .populate("cohort", "cohort_name year")
                .sort({ startup_name: 1 })
                .skip((page - 1) * limit)
                .limit(limit),
        ]);
        return res.json({
            success: true,
            data: startups.map((startup) => publicStartup(startup, category)),
            pagination: { page, limit, total, pages: Math.ceil(total / limit) },
            cohort_years: availableCohortYears,
        });
    } catch (error) {
        console.error("Failed to retrieve startup directory:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve startup directory" });
    }
};

const getStartupById = async (req, res) => {
    try {
        const category = req.query.category === "ANGEL_X_CURATED" ? "ANGEL_X_CURATED" : "TRACE_NETWORK";
        if (req.user.role === "INVESTOR" && category !== "ANGEL_X_CURATED") {
            const investor = await Investor.findOne({ user: req.user.id }).select("nda_status").lean();
            if (investor?.nda_status !== "SIGNED") {
                return res.status(403).json({ success: false, message: "Sign the TRACE NDA to access startup profiles" });
            }
        }
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid startup ID" });
        }
        if (req.user.role === "STARTUP" && category !== "ANGEL_X_CURATED") {
            return res.status(403).json({ success: false, message: "Startups can view Angel X curated startup profiles only" });
        }
        const startup = await Startup.findById(id).populate("user", "account_status role email").populate("cohort", "cohort_name year");
        if (!startup) {
            if (["INVESTOR", "STARTUP"].includes(req.user.role) && category === "ANGEL_X_CURATED") {
                const application = await CohortApplication.findOne({
                    _id: id,
                })
                    .select("business_name elevator_pitch website_or_social investment_sought_lkr equity_offered_percent gross_sales_revenue_ytd_a gross_sales_revenue_ytd_b use_of_funds_and_vision cohort_year selection_stages lead_name contact_email submission_email phone")
                    .lean();
                if (application) {
                    const existingRequest = await ConnectionRequest.findOne({
                        requester: req.user.id,
                        cohort_application: application._id,
                    }).sort({ createdAt: -1 }).select("status");
                    return res.json({
                        success: true,
                        data: req.user.role === "STARTUP"
                            ? cohortApplicationPeerSummary(application, null, existingRequest?.status)
                            : publicCohortApplication(application, existingRequest?.status),
                    });
                }
            }
            return res.status(404).json({ success: false, message: "Startup not found" });
        }

        const isAdmin = req.user.role === "TRACE ADMIN";
        const isOwner = String(startup.user?._id) === String(req.user.id);
        if (isAdmin) return res.json({ success: true, data: startup });
        if (isOwner) return res.json({ success: true, data: startup });

        if (!["INVESTOR", "STARTUP"].includes(req.user.role) || startup.user?.account_status !== "APPROVED") {
            return res.status(404).json({ success: false, message: "Startup not found" });
        }

        if (!(await isEligible(startup, category))) {
            return res.status(404).json({ success: false, message: "Startup not found" });
        }

        const request = await ConnectionRequest.findOne({
            requester: req.user.id,
            target: startup.user._id,
        }).sort({ createdAt: -1 }).select("status investor_consent startup_consent");
        const approved = request?.status === "ACCEPTED" &&
            request.investor_consent === true &&
            request.startup_consent === true;

        return res.json({
            success: true,
            data: req.user.role === "STARTUP"
                ? startupPeerSummary(startup, approved ? "ACCEPTED" : request?.status)
                : publicStartup(startup, category, approved ? "ACCEPTED" : request?.status),
        });
    } catch (error) {
        console.error("Failed to retrieve startup:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve startup" });
    }
};

const updateStartupAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid startup ID" });
        }

        const allowed = [
            "startup_name", "founder_name", "founder_designation", "co_founders",
            "registered_business_name", "company_registration_number",
            "official_email", "phone", "website", "linkedin_url", "logo_url", "location",
            "country", "city", "industry", "industry_other", "product_service_name",
            "description", "problem", "solution", "product_service", "estimated_unit_cost",
            "expected_selling_price", "target_market",
            "business_model", "competitors", "current_achievements", "demo_url", "startup_stage",
            "investment_seeking", "investment_amount", "equity_percentage", "equity_negotiable",
            "previous_investment", "funding_stage", "revenue_ytd", "investment_use",
            "funding_requirements", "readiness_category", "programme_sources",
            "product_status", "business_operating_duration", "detailed_business_description",
            "intellectual_property_status", "current_challenges", "future_business_plans",
            "business_plan_url", "supporting_document_urls",
            "investor_directory_visibility",
            "equity_visibility_approved", "investment_amount_visibility_approved",
            "evaluation_status", "pitch_status",
        ];
        const updates = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
        if (updates.industry !== undefined && !industryDomains.includes(updates.industry)) {
            return res.status(400).json({ success: false, message: "Select a valid startup domain" });
        }
        const visibility = updates.investor_directory_visibility;
        if (updates.country !== undefined || updates.city !== undefined) {
            const existing = await Startup.findById(id).select("country city");
            if (existing) {
                updates.location = [
                    updates.city !== undefined ? updates.city : existing.city,
                    updates.country !== undefined ? updates.country : existing.country,
                ].filter(Boolean).join(", ");
            }
        }
        if (updates.industry !== undefined && updates.industry !== "Other") {
            updates.industry_other = undefined;
        }
        const existingStartup = visibility && visibility !== "HIDDEN"
            ? await Startup.findById(id).select("investor_visibility_consent")
            : null;
        if (visibility && visibility !== "HIDDEN" && !existingStartup?.investor_visibility_consent) {
            return res.status(400).json({
                success: false,
                message: "Explicit startup consent is required before investor-directory visibility is enabled",
            });
        }
        const startup = await Startup.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
        if (!startup) return res.status(404).json({ success: false, message: "Startup not found" });
        return res.json({ success: true, message: "Startup updated successfully", data: startup });
    } catch (error) {
        return res.status(400).json({ success: false, message: "Startup update failed", error: error.message });
    }
};

module.exports = {
    getStartups,
    getStartupApplicantDirectory,
    getStartupDirectory,
    getStartupById,
    updateStartupAdmin,
};
