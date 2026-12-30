const mongoose = require("mongoose");

const cohortApplicationSchema = new mongoose.Schema(
    {
        cohort_year: {
            type: Number,
            required: true,
        },
        source_key: {
            type: String,
            required: true,
            unique: true,
        },
        source_file: {
            type: String,
            required: true,
        },
        source_record_number: {
            type: Number,
            required: true,
        },
        submission_email: { type: String, trim: true },
        journey_status: { type: String, trim: true },
        lead_name: { type: String, trim: true },
        job_title: { type: String, trim: true },
        contact_email: { type: String, trim: true },
        phone: { type: String, trim: true },
        business_name: { type: String, trim: true },
        website_or_social: { type: String, trim: true },
        elevator_pitch: { type: String, trim: true },
        demo_video_url: { type: String, trim: true },
        investment_sought_lkr: { type: String, trim: true },
        equity_offered_percent: { type: String, trim: true },
        gross_sales_revenue_ytd_a: { type: String, trim: true },
        gross_sales_revenue_ytd_b: { type: String, trim: true },
        use_of_funds_and_vision: { type: String, trim: true },
        selection_stages: {
            type: [{
                type: String,
                enum: ["ROUND_1", "ROUND_2", "MINI_PITCH", "ANGEL_X_FINALIST"],
            }],
            default: [],
        },
    },
    { timestamps: true }
);

cohortApplicationSchema.index({ cohort_year: 1, source_record_number: 1 });

module.exports = mongoose.model("CohortApplication", cohortApplicationSchema);
