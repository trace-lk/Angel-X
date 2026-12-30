const mongoose = require("mongoose");
const industryDomains = require("../../shared/industryDomains.json");

const startupSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            unique: true,
        },

        startup_name: {
            type: String,
            required: true,
            trim: true,
        },

        founder_name: String,
        founder_designation: String,
        co_founders: [String],
        registered_business_name: String,
        company_registration_number: String,
        official_email: String,
        phone: String,
        website: String,
        linkedin_url: String,
        logo_url: String,
        location: String,
        country: String,
        city: String,
        industry: { type: String, enum: industryDomains },
        industry_other: String,
        product_service_name: String,
        description: String,
        problem: String,
        solution: String,
        product_service: String,
        estimated_unit_cost: Number,
        expected_selling_price: Number,
        product_status: String,
        business_operating_duration: String,
        detailed_business_description: String,
        intellectual_property_status: String,
        current_challenges: String,
        future_business_plans: String,
        pitch_deck_url: String,
        pitch_video_url: String,
        business_plan_url: String,
        supporting_document_urls: [String],
        target_market: String,
        business_model: String,
        competitors: String,
        current_achievements: String,
        demo_url: String,
        startup_stage: {
            type: String,
            enum: [
                "IDEA",
                "POC_READY",
                "MVP_READY",
                "PRODUCT_READY",
                "MARKET_READY",
                "UP_AND_RUNNING",
                "SCALING",
            ],
        },

        investment_seeking: {
            type: Boolean,
            default: false,
        },

        investment_amount: Number,
        equity_percentage: Number,
        equity_negotiable: {
            type: Boolean,
            default: false,
        },
        previous_investment: Number,
        // A founder's report is separate from TRACE's investment ledger.
        investment_success: {
            type: new mongoose.Schema({
                summary: { type: String, trim: true, maxlength: 1000 },
                reported_at: { type: Date, required: true },
            }, { _id: false }),
            select: false,
        },
        funding_stage: String,
        revenue_ytd: Number,
        investment_use: String,
        funding_requirements: String,
        readiness_category: {
            type: String,
            enum: [
                "PRODUCT_SERVICE_READY",
                "BUSINESS_READY",
                "OPERATING_GROWTH_READY",
                "PRODUCT_LAUNCH_READY",
            ],
        },
        programme_sources: {
            type: [String],
            default: ["ANGEL_X"],
        },
        investor_directory_visibility: {
            type: String,
            enum: ["HIDDEN", "TRACE_NETWORK", "ANGEL_X_CURATED", "BOTH"],
            default: "HIDDEN",
        },
        investor_visibility_consent: {
            type: Boolean,
            default: false,
        },
        registration_confirmations: {
            accuracy: { type: Boolean, default: false },
            terms_privacy: { type: Boolean, default: false },
            application_review_acknowledged: { type: Boolean, default: false },
            nda_acknowledged: { type: Boolean, default: false },
        },
        nda_status: {
            type: String,
            enum: ["PENDING", "SIGNED"],
            default: "PENDING",
        },
        equity_visibility_approved: {
            type: Boolean,
            default: false,
        },
        investment_amount_visibility_approved: {
            type: Boolean,
            default: false,
        },
        pitch_visibility_approved: {
            type: Boolean,
            default: false,
        },
        approved_pitch_deck: String,
        evaluation_status: {
            type: String,
            enum: [
                "APPLICATION_RECEIVED",
                "UNDER_REVIEW",
                "ADDITIONAL_INFORMATION_REQUIRED",
                "EVALUATION_COMPLETED",
                "SHORTLISTED",
                "ADDITIONAL_PITCH_INVITED",
                "PITCHING_SELECTED",
                "NOT_SELECTED",
            ],
            default: "APPLICATION_RECEIVED",
        },
        pitch_status: {
            type: String,
            enum: ["NOT_SUBMITTED", "SUBMITTED", "REVISION_REQUIRED", "APPROVED"],
            default: "NOT_SUBMITTED",
        },
        selection_stages: {
            type: [{
                type: String,
                enum: ["ROUND_1", "ROUND_2", "MINI_PITCH", "ANGEL_X_FINALIST"],
            }],
            default: [],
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

startupSchema.index({ investor_directory_visibility: 1, evaluation_status: 1, industry: 1 });
startupSchema.index({ programme_sources: 1, investor_directory_visibility: 1 });

module.exports = mongoose.model("Startup", startupSchema);
