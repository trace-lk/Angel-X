const mongoose = require("mongoose");
const Investor = require("../models/Investor");
const { investmentDomains } = require("../config/registrationOptions");
const AdminActivity = require("../models/AdminActivity");

const getInvestors = async (req, res) => {
    try {
        const investors = await Investor.find()
            .populate("user", "email account_status role")
            .populate("cohort", "cohort_name year")
            .sort({ createdAt: -1 });
        return res.json({ success: true, data: investors });
    } catch (error) {
        console.error("Failed to retrieve investors:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve investors" });
    }
};

const getInvestorDirectory = async (req, res) => getInvestors(req, res);

const getInvestorById = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid investor ID" });
        }
        const investor = await Investor.findById(req.params.id)
            .populate("user", "email account_status role")
            .populate("cohort", "cohort_name year");
        if (!investor) return res.status(404).json({ success: false, message: "Investor not found" });

        const isOwner = String(investor.user?._id) === String(req.user.id);
        const isAdmin = req.user.role === "TRACE ADMIN";
        if (!isOwner && !isAdmin) {
            return res.status(404).json({ success: false, message: "Investor not found" });
        }
        return res.json({ success: true, data: investor });
    } catch (error) {
        console.error("Failed to retrieve investor:", error);
        return res.status(500).json({ success: false, message: "Failed to retrieve investor" });
    }
};

const updateInvestorAdmin = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ success: false, message: "Invalid investor ID" });
        }
        const allowed = [
            "full_name", "organization", "designation", "official_email", "phone", "linkedin_url",
            "location", "country", "city", "bio", "investment_experience",
            "has_prior_investment_experience", "investment_domains", "investment_domain_other",
            "preferred_sectors", "preferred_sector_other", "investment_stages", "investment_stage_other",
            "investment_ticket_size", "investment_ticket_size_other",
            "investment_range_min", "investment_range_max", "investment_capacity", "minimum_deal_amount",
            "geographic_interests", "geographic_interest_other", "areas_of_expertise", "expertise_other",
            "strategic_contributions", "strategic_support_other", "registration_confirmations", "nda_status",
            "visibility",
        ];
        const updates = Object.fromEntries(Object.entries(req.body).filter(([field]) => allowed.includes(field)));
        for (const field of ["investment_ticket_size_other", "investment_range_min", "investment_range_max", "investment_capacity", "minimum_deal_amount"]) {
            if (updates[field] === "" || updates[field] === null) delete updates[field];
        }
        if (Array.isArray(updates.investment_domains) &&
            updates.investment_domains.some((domain) => !investmentDomains.includes(domain))) {
            return res.status(400).json({ success: false, message: "Select valid investment domains" });
        }
        if (updates.linkedin_url !== undefined && String(updates.linkedin_url).trim() &&
            !/^https?:\/\/(www\.)?linkedin\.com\/in\/[A-Za-z0-9_%/-]+\/?$/i.test(String(updates.linkedin_url).trim())) {
            return res.status(400).json({ success: false, message: "A valid LinkedIn profile URL is required" });
        }
        if (updates.investment_capacity !== undefined &&
            (!Number.isFinite(Number(updates.investment_capacity)) || Number(updates.investment_capacity) < 3000000)) {
            return res.status(400).json({ success: false, message: "Investment capacity must meet the LKR 3,000,000 programme guideline" });
        }
        for (const field of ["investment_range_min", "investment_range_max", "minimum_deal_amount"]) {
            if (updates[field] !== undefined &&
                (!Number.isFinite(Number(updates[field])) || Number(updates[field]) < 0)) {
                return res.status(400).json({ success: false, message: `Invalid value for ${field.replace(/_/g, " ")}` });
            }
        }
        if (updates.investment_range_min !== undefined && updates.investment_range_max !== undefined &&
            Number(updates.investment_range_min) > Number(updates.investment_range_max)) {
            return res.status(400).json({ success: false, message: "Minimum investment range cannot exceed the maximum" });
        }
        if (updates.minimum_deal_amount !== undefined && updates.investment_capacity !== undefined &&
            Number(updates.minimum_deal_amount) > Number(updates.investment_capacity)) {
            return res.status(400).json({ success: false, message: "Minimum deal amount cannot exceed available investment capacity" });
        }
        const currentInvestor = await Investor.findById(req.params.id);
        if (!currentInvestor) return res.status(404).json({ success: false, message: "Investor not found" });
        const effectiveCapacity = updates.investment_capacity === undefined
            ? Number(currentInvestor.investment_capacity || 0)
            : Number(updates.investment_capacity);
        const effectiveMinimumDeal = updates.minimum_deal_amount === undefined
            ? Number(currentInvestor.minimum_deal_amount || 0)
            : Number(updates.minimum_deal_amount);
        if ((updates.minimum_deal_amount !== undefined || updates.investment_capacity !== undefined) &&
            effectiveMinimumDeal > effectiveCapacity) {
            return res.status(400).json({ success: false, message: "Minimum deal amount cannot exceed available investment capacity" });
        }
        const investor = await Investor.findByIdAndUpdate(req.params.id, updates, {
            new: true,
            runValidators: true,
        });
        if (!investor) return res.status(404).json({ success: false, message: "Investor not found" });
        await AdminActivity.create({
            admin: req.user.id,
            action: "UPDATED_INVESTOR",
            details: `${investor.full_name}${updates.nda_status ? `: NDA ${updates.nda_status.toLowerCase()}` : ""}`,
            related_id: investor._id,
        });
        return res.json({ success: true, message: "Investor updated successfully", data: investor });
    } catch (error) {
        return res.status(400).json({ success: false, message: "Investor update failed", error: error.message });
    }
};

module.exports = { getInvestors, getInvestorDirectory, getInvestorById, updateInvestorAdmin };
