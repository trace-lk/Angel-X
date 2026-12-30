const mongoose = require("mongoose");
const Cohort = require("../models/Cohort");
const Startup = require("../models/Startup");
const Investor = require("../models/Investor");
const User = require("../models/User");

const getMyCohorts = async (req, res) => {
    try {
        let filter = {};

        if (req.user.role === "STARTUP") {
            const startup = await Startup.findOne({ user: req.user.id }).select("_id");
            filter = startup ? { startups: startup._id } : { _id: null };
        } else if (req.user.role === "INVESTOR") {
            const investor = await Investor.findOne({ user: req.user.id });
            filter = investor ? { investors: investor._id } : { _id: null };
        }

        const cohorts = await Cohort.find(filter).sort({ year: -1 });

        return res.json({ success: true, data: cohorts });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve cohorts" });
    }
};

const getMyCohortById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ success: false, message: "Invalid cohort ID" });
        }

        const cohort = await Cohort.findById(id);

        if (!cohort) {
            return res.status(404).json({ success: false, message: "Cohort not found" });
        }

        if (req.user.role === "TRACE ADMIN") {
            const adminCohort = await cohort.populate(["startups", "investors"]);
            return res.json({ success: true, data: adminCohort });
        }

        let isMember = false;
        let currentProfileId;

        if (req.user.role === "STARTUP") {
            const startup = await Startup.findOne({ user: req.user.id });
            currentProfileId = startup?._id;
            isMember = startup && cohort.startups.some((profileId) => String(profileId) === String(startup._id));
        } else if (req.user.role === "INVESTOR") {
            const investor = await Investor.findOne({ user: req.user.id });
            currentProfileId = investor?._id;
            isMember = investor && cohort.investors.some((profileId) => String(profileId) === String(investor._id));
        }

        if (!isMember) {
            return res.status(403).json({ success: false, message: "You do not have access to this cohort" });
        }

        const approvedStartupUsers = await User.find({
            role: "STARTUP",
            account_status: "APPROVED",
        }).distinct("_id");
        const [startups, investorCount] = await Promise.all([
            Startup.find({
                _id: req.user.role === "STARTUP"
                    ? { $in: cohort.startups, $ne: currentProfileId }
                    : { $in: cohort.startups },
                user: { $in: approvedStartupUsers },
                ...(req.user.role === "INVESTOR" ? {
                    investor_visibility_consent: true,
                    investor_directory_visibility: { $in: ["ANGEL_X_CURATED", "BOTH"] },
                    evaluation_status: "PITCHING_SELECTED",
                    startup_name: { $exists: true, $ne: "" },
                    industry: { $exists: true, $ne: "" },
                    description: { $exists: true, $ne: "" },
                    product_service: { $exists: true, $ne: "" },
                    startup_stage: { $exists: true },
                    readiness_category: { $in: ["PRODUCT_SERVICE_READY", "BUSINESS_READY", "OPERATING_GROWTH_READY", "PRODUCT_LAUNCH_READY"] },
                } : {}),
            }).select(req.user.role === "STARTUP"
                ? "startup_name logo_url industry product_service_name description product_service"
                : "startup_name industry"),
            Investor.countDocuments({ _id: { $in: cohort.investors } }),
        ]);
        const visibleStartups = req.user.role === "STARTUP"
            ? startups.map((startup) => ({
                startup_name: startup.startup_name,
                cohort_year: cohort.year,
                logo_url: startup.logo_url || null,
                domain: startup.industry || null,
                about_product: [...new Set([
                    startup.product_service_name,
                    startup.description,
                    startup.product_service,
                ].map((value) => String(value || "").trim()).filter(Boolean))].join("\n\n") || null,
            }))
            : startups;
        return res.json({
            success: true,
            data: {
                ...cohort.toObject(),
                startups: visibleStartups,
                investors: [],
                investor_count: investorCount,
                member_profile_id: currentProfileId,
            },
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve cohort" });
    }
};

module.exports = {
    getMyCohorts,
    getMyCohortById,
};
