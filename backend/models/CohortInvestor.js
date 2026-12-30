const mongoose = require("mongoose");

const cohortInvestorSchema = new mongoose.Schema(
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
        record_type: {
            type: String,
            enum: ["MASTER", "NDA_ONLY"],
            default: "MASTER",
        },
        full_name: { type: String, trim: true, required: true },
        submission_email: { type: String, trim: true },
        contact_email: { type: String, trim: true },
        phone: { type: String, trim: true },
        organization_designation: { type: String, trim: true },
        linkedin_url: { type: String, trim: true },
        investment_interests: { type: String, trim: true },
        investment_stages: { type: String, trim: true },
        average_ticket_size: { type: String, trim: true },
        strategic_contributions: { type: String, trim: true },
        nda_signed: { type: Boolean, default: false },
        nda_source_file: { type: String, trim: true },
        nda_source_record_number: Number,
    },
    { timestamps: true }
);

cohortInvestorSchema.index({ cohort_year: 1, source_record_number: 1 });
cohortInvestorSchema.index({ cohort_year: 1, nda_signed: 1 });

module.exports = mongoose.model("CohortInvestor", cohortInvestorSchema);
