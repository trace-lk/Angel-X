const mongoose = require("mongoose");
const investmentDomains = require("../../shared/industryDomains.json");

const investorSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
        },

        full_name: {
            type: String,
            required: true,
        },
        
        organization: String,
        designation: String,
        official_email: String,
        phone: String,
        linkedin_url: String,
        profile_photo_url: String,
        location: String,
        country: String,
        city: String,
        bio: String,
        investment_experience: String,
        has_prior_investment_experience: Boolean,
        investment_domains: [{ type: String, enum: investmentDomains }],
        investment_domain_other: String,
        preferred_sectors: [String],
        preferred_sector_other: String,
        investment_stages: [String],
        investment_stage_other: String,
        investment_ticket_size: String,
        investment_ticket_size_other: Number,
        investment_range_min: Number,
        investment_range_max: Number,
        investment_capacity: Number,
        minimum_deal_amount: Number,
        geographic_interests: [String],
        geographic_interest_other: String,
        areas_of_expertise: [String],
        expertise_other: String,
        strategic_contributions: [String],
        strategic_support_other: String,
        registration_confirmations: {
            accuracy: { type: Boolean, default: false },
            terms_privacy: { type: Boolean, default: false },
            nda_acknowledged: { type: Boolean, default: false },
        },
        nda_status: {
            type: String,
            enum: ["PENDING", "SIGNED"],
            default: "PENDING",
        },
        visibility: {
            type: String,
            enum: ["PRIVATE", "INTRODUCTION", "PROGRAMME"],
            default: "PRIVATE",
        },
        cohort: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Cohort",
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("Investor", investorSchema);
