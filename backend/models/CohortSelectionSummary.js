const mongoose = require("mongoose");

const cohortSelectionSummarySchema = new mongoose.Schema(
    {
        cohort_year: {
            type: Number,
            required: true,
            unique: true,
        },
        round_1_count: { type: Number, default: 0, min: 0 },
        round_2_count: { type: Number, default: 0, min: 0 },
        mini_pitch_count: { type: Number, default: 0, min: 0 },
        final_investor_pitch_count: { type: Number, default: 0, min: 0 },
    },
    { timestamps: true }
);

module.exports = mongoose.model("CohortSelectionSummary", cohortSelectionSummarySchema);
