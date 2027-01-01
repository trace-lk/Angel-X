const Startup = require("../models/Startup");
const Investor = require("../models/Investor");
const { industryDomains, investmentDomains } = require("../config/registrationOptions");

const hasValidHttpUrl = (value) => {
    if (!value) return true;
    try {
        return ["http:", "https:"].includes(new URL(String(value).trim()).protocol);
    } catch {
        return false;
    }
};

const STARTUP_EDITABLE_FIELDS = [
    "startup_name", "founder_name", "founder_designation", "co_founders",
    "registered_business_name", "company_registration_number",
    "official_email", "phone", "website", "linkedin_url", "location",
    "country", "city", "industry", "industry_other", "product_service_name",
    "description", "problem", "solution", "product_service", "estimated_unit_cost",
    "expected_selling_price", "product_status", "business_operating_duration",
    "detailed_business_description", "intellectual_property_status",
    "current_challenges", "future_business_plans", "business_plan_url",
    "supporting_document_urls", "target_market", "business_model", "competitors",
    "current_achievements", "demo_url", "startup_stage", "investment_seeking",
    "investment_amount", "equity_percentage", "equity_negotiable",
    "previous_investment", "funding_stage", "revenue_ytd", "investment_use",
    "funding_requirements", "readiness_category", "investor_visibility_consent",
];

const INVESTOR_EDITABLE_FIELDS = [
    "full_name", "organization", "designation", "official_email", "phone",
    "linkedin_url", "location", "country", "city", "bio", "investment_experience",
    "has_prior_investment_experience", "investment_domains", "investment_domain_other",
    "preferred_sectors", "preferred_sector_other", "investment_stages", "investment_stage_other",
    "investment_ticket_size", "investment_ticket_size_other", "investment_range_min",
    "investment_range_max", "investment_capacity", "minimum_deal_amount",
    "geographic_interests", "geographic_interest_other", "areas_of_expertise",
    "expertise_other", "strategic_contributions", "strategic_support_other",
];

const pickAllowedFields = (source, allowedFields) => {
    const picked = {};
    for (const field of allowedFields) {
        if (Object.prototype.hasOwnProperty.call(source, field) && source[field] !== undefined) {
            picked[field] = source[field];
        }
    }
    return picked;
};

const getMyProfile = async (req, res) => {
    try{
        if (req.user.role === "STARTUP") {
            const startup = await Startup.findOne ({
                user: req.user.id,
            }).populate("user", "email account_status role");

            return res.json({
                success: true,
                data: startup,
            });
        }

        if (req.user.role === "INVESTOR") {
            const investor = await Investor.findOne ({
                user: req.user.id,
            }).populate("user", "email account_status role");

            return res.json({
                success: true,
                data: investor,
            });
        }

        return res.status(400).json({
            success: false,
            message: "Profile not available",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve profile",
        });
    }
};

const createStartupProfile = async (req, res) => {
    try {
        const existing = await Startup.findOne({ user: req.user.id });

        if (existing) {
            return res.status(409).json({
                success: false,
                message: "Startup profile already exists",
            });
        }

        const startupData = {
            ...pickAllowedFields(req.body, STARTUP_EDITABLE_FIELDS),
            user: req.user.id,
            nda_status: "PENDING",
            investment_success: undefined,
            programme_sources: ["ANGEL_X"],
            investor_directory_visibility: "HIDDEN",
            evaluation_status: "APPLICATION_RECEIVED",
            pitch_status: "NOT_SUBMITTED",
            equity_visibility_approved: false,
            investment_amount_visibility_approved: false,
            pitch_visibility_approved: false,
        };

        const startup = await Startup.create(startupData);

        return res.status(201).json({
            success: true,
            message: "Startup profile created successfully",
            data: startup,
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Failed to create startup profile",
            error: error.message,
        });
    }
};

const updateStartupProfile = async (req, res) => {
    try{
        const startup = await Startup.findOne({
            user: req.user.id,
        });

        if (!startup) {
            return res.status(404).json({
                success: false,
                message: "Startup profile not found",
            });
        }

        if (req.file) {
            startup.logo_url = `/uploads/${req.file.filename}`;
        }

        for (const field of ["co_founders", "supporting_document_urls"]) {
            if (typeof req.body[field] === "string") {
                try {
                    req.body[field] = JSON.parse(req.body[field]);
                } catch {
                    // Keep plain text values compatible with existing profile edits.
                }
            }
        }

        const editableFields = STARTUP_EDITABLE_FIELDS;
        for (const urlField of ["website", "linkedin_url", "demo_url", "business_plan_url"]) {
            if (Object.prototype.hasOwnProperty.call(req.body, urlField)) {
                const rawUrl = String(req.body[urlField] || "").trim();
                if (rawUrl && !hasValidHttpUrl(rawUrl)) {
                    return res.status(400).json({ success: false, message: `Enter a valid http(s) URL for ${urlField.replace(/_/g, " ")}` });
                }
            }
        }
        if (Array.isArray(req.body.supporting_document_urls)) {
            if (req.body.supporting_document_urls.some((u) => String(u || "").trim() && !hasValidHttpUrl(u))) {
                return res.status(400).json({ success: false, message: "Supporting document URLs must be valid http(s) URLs" });
            }
        }
        const startupMoneyFields = ["investment_amount", "equity_percentage", "previous_investment", "revenue_ytd", "estimated_unit_cost", "expected_selling_price"];
        for (const field of startupMoneyFields) {
            if (!Object.prototype.hasOwnProperty.call(req.body, field)) continue;
            if (String(req.body[field]).trim() === "") {
                startup[field] = undefined;
                continue;
            }
            const value = Number(req.body[field]);
            const allowsZero = ["equity_percentage", "previous_investment", "revenue_ytd"].includes(field);
            if (!Number.isFinite(value) || value < 0 || (!allowsZero && value === 0) ||
                (field === "equity_percentage" && value > 100)) {
                return res.status(400).json({ success: false, message: `Invalid value for ${field.replace(/_/g, " ")}` });
            }
            startup[field] = value;
        }
        for (const field of editableFields) {
            if (Object.prototype.hasOwnProperty.call(req.body, field) &&
                !startupMoneyFields.includes(field)) {
                startup[field] = req.body[field];
            }
        }
        if (req.body.industry !== undefined && !industryDomains.includes(req.body.industry)) {
            return res.status(400).json({ success: false, message: "Select a valid startup domain" });
        }
        if (req.body.industry === "Other" && !String(req.body.industry_other || "").trim()) {
            return res.status(400).json({ success: false, message: "Specify the other startup domain" });
        }
        if (req.body.industry !== undefined && req.body.industry !== "Other") startup.industry_other = undefined;
        if (Object.prototype.hasOwnProperty.call(req.body, "website")) {
            startup.website = String(req.body.website || "").trim() || undefined;
        }
        if (req.body.country !== undefined || req.body.city !== undefined) {
            startup.location = [startup.city, startup.country].filter(Boolean).join(", ");
        }
        if (req.body.investment_seeking === false || req.body.investment_seeking === "false") {
            startup.investment_amount = undefined;
            startup.equity_percentage = undefined;
            startup.equity_negotiable = false;
            startup.investment_use = undefined;
            startup.funding_requirements = undefined;
        }
        if (["PRODUCT_SERVICE_READY", "PRODUCT_LAUNCH_READY"].includes(startup.readiness_category)) {
            startup.revenue_ytd = undefined;
            startup.previous_investment = undefined;
            startup.business_operating_duration = undefined;
        } else if (["BUSINESS_READY", "OPERATING_GROWTH_READY"].includes(startup.readiness_category)) {
            startup.estimated_unit_cost = undefined;
            startup.expected_selling_price = undefined;
            startup.product_status = undefined;
        }

        await startup.save();

        res.json({
            success: true,
            message: "Startup profile updated",
            data: startup,
        });
    } catch (error) {  
        res.status(500).json({
            success: false,
            message: "Failed to update startup profile",
            error: error.message,
        });
    }
};

 const createInvestorProfile = async (req, res) => {
        try {
            const existing = await Investor.findOne({ user: req.user.id });

            if (existing) {
                return res.status(409).json({
                    success: false,
                    message: "Angel profile already exists",
                });
            }

            const investorData = {
                ...pickAllowedFields(req.body, INVESTOR_EDITABLE_FIELDS),
                user: req.user.id,
                nda_status: "PENDING",
                visibility: "PRIVATE",
            };

            const investor = await Investor.create(investorData);

            return res.status(201).json({
                success: true,
                message: "Angel profile created successfully",
                data: investor,
            });
        } catch (error) {
            return res.status(500).json({
                success: false,
                message: "Failed to create Angel profile",
                error: error.message,
            });
        }
    };

const updateInvestorProfile = async (req, res) => {
    try{
        if (req.body.linkedin_url !== undefined &&
            !/^https?:\/\/(www\.)?linkedin\.com\/in\/[A-Za-z0-9_%/-]+\/?$/i.test(String(req.body.linkedin_url).trim())) {
            return res.status(400).json({
                success: false,
                message: "A valid LinkedIn profile URL is required",
            });
        }
        if (req.body.investment_capacity !== undefined &&
            (!Number.isFinite(Number(req.body.investment_capacity)) || Number(req.body.investment_capacity) < 3000000)) {
            return res.status(400).json({
                success: false,
                message: "Investment capacity must meet the LKR 3,000,000 programme guideline",
            });
        }
        const investor = await Investor.findOne({
            user: req.user.id,
        });

        if (!investor){
            return res.status(404).json({
                success: false,
                message: "Angel profile not found",
            });
        }
        if (req.file) {
            if (!["image/png", "image/jpeg", "image/webp"].includes(req.file.mimetype)) {
                return res.status(400).json({ success: false, message: "Angel photo must be a PNG, JPG, or WEBP image" });
            }
            investor.profile_photo_url = `/uploads/${req.file.filename}`;
        }
        const arrayFields = [
            "investment_domains", "preferred_sectors", "investment_stages",
            "areas_of_expertise", "strategic_contributions", "geographic_interests",
        ];
        for (const field of arrayFields) {
            if (typeof req.body[field] !== "string") continue;
            try {
                const parsed = JSON.parse(req.body[field]);
                if (!Array.isArray(parsed)) throw new Error("not an array");
                req.body[field] = parsed;
            } catch {
                return res.status(400).json({ success: false, message: `Invalid ${field.replace(/_/g, " ")} value` });
            }
        }
        if (Array.isArray(req.body.investment_domains) &&
            req.body.investment_domains.some((domain) => !investmentDomains.includes(domain))) {
            return res.status(400).json({ success: false, message: "Select valid investment domains" });
        }
        const effectiveCapacity = req.body.investment_capacity === undefined
            ? Number(investor.investment_capacity)
            : Number(req.body.investment_capacity);
        const effectiveMinimum = req.body.investment_range_min === undefined
            ? Number(investor.investment_range_min || 0)
            : Number(req.body.investment_range_min || 0);
        const effectiveMaximum = req.body.investment_range_max === undefined
            ? Number(investor.investment_range_max || 0)
            : Number(req.body.investment_range_max || 0);
        const effectiveLinkedIn = req.body.linkedin_url === undefined ? investor.linkedin_url : req.body.linkedin_url;
        if (!/^https?:\/\/(www\.)?linkedin\.com\/in\/[A-Za-z0-9_%/-]+\/?$/i.test(String(effectiveLinkedIn || "").trim())) {
            return res.status(400).json({ success: false, message: "A valid LinkedIn profile URL is required" });
        }
        if (!Number.isFinite(effectiveCapacity) || effectiveCapacity < 3000000) {
            return res.status(400).json({ success: false, message: "Investment capacity must meet the LKR 3,000,000 programme guideline" });
        }
        if (effectiveMinimum && effectiveMaximum && effectiveMaximum < effectiveMinimum) {
            return res.status(400).json({
                success: false,
                message: "Maximum investment amount cannot be lower than the minimum",
            });
        }

        const editableFields = INVESTOR_EDITABLE_FIELDS;
        const investorMoneyFields = ["investment_range_min", "investment_range_max", "investment_capacity", "investment_ticket_size_other"];
        for (const field of investorMoneyFields) {
            if (!Object.prototype.hasOwnProperty.call(req.body, field)) continue;
            if (String(req.body[field]).trim() === "") {
                if (field === "investment_capacity") {
                    return res.status(400).json({ success: false, message: "Available investment capacity is required" });
                }
                investor[field] = undefined;
                continue;
            }
            const value = Number(req.body[field]);
            if (!Number.isFinite(value) || value <= 0 || (field === "investment_capacity" && value < 3000000)) {
                return res.status(400).json({ success: false, message: `Invalid value for ${field.replace(/_/g, " ")}` });
            }
            investor[field] = value;
        }
        if (req.body.phone !== undefined && !/^\+[1-9]\d{7,14}$/.test(String(req.body.phone).replace(/[()\s.-]/g, ""))) {
            return res.status(400).json({ success: false, message: "Enter a valid phone number including its country code" });
        }
        for (const field of editableFields) {
            if (Object.prototype.hasOwnProperty.call(req.body, field) && !investorMoneyFields.includes(field)) {
                investor[field] = req.body[field];
            }
        }
        if (investor.strategic_contributions?.includes("None – Financial Investment Only") &&
            investor.strategic_contributions.length > 1) {
            return res.status(400).json({ success: false, message: "Financial-only support cannot be combined with other options" });
        }
        const customFields = [
            ["investment_domains", "investment_domain_other"],
            ["preferred_sectors", "preferred_sector_other"],
            ["investment_stages", "investment_stage_other"],
            ["areas_of_expertise", "expertise_other"],
            ["strategic_contributions", "strategic_support_other"],
            ["geographic_interests", "geographic_interest_other"],
        ];
        for (const [selectionField, otherField] of customFields) {
            if (!Array.isArray(investor[selectionField])) continue;
            if (investor[selectionField].includes("Other") && !String(investor[otherField] || "").trim()) {
                return res.status(400).json({ success: false, message: `Specify the custom value for ${otherField.replace(/_/g, " ")}` });
            }
            if (!investor[selectionField].includes("Other")) investor[otherField] = undefined;
        }
        if (req.body.investment_ticket_size !== undefined &&
            !["LKR 3–5 Million", "LKR 5–10 Million", "LKR 10–30 Million", "Above LKR 30 Million", "Other"].includes(req.body.investment_ticket_size)) {
            return res.status(400).json({ success: false, message: "Select a valid average investment ticket size" });
        }
        if (investor.investment_ticket_size === "Other" &&
            (!investor.investment_ticket_size_other || Number(investor.investment_ticket_size_other) <= 0)) {
            return res.status(400).json({ success: false, message: "Specify a positive other average ticket size" });
        }
        if (req.body.has_prior_investment_experience === false) {
            investor.investment_experience = undefined;
        }
        if (req.body.country !== undefined || req.body.city !== undefined) {
            investor.location = [investor.city, investor.country].filter(Boolean).join(", ");
        }

        await investor.save();

        res.json({
            success: true,
            message: "Angel profile updated",
            data: investor,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update Angel profile",
            error: error.message,
        });
    }
};

module.exports = {
    getMyProfile,
    createStartupProfile,
    updateStartupProfile,
    createInvestorProfile,
    updateInvestorProfile,
};
