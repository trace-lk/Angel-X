const mongoose = require("mongoose");

const investmentSchema = new mongoose.Schema(
    {
        startup: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Startup",
            required: true,
        },

        investor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Investor",
        },

        cohort: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Cohort",
        },

        investment_stage: {
            type: String,
            enum: ["DISCUSSION", "NEGOTIATION", "AGREEMENT", "COMPLETED", "ACTIVE", "CLOSED"],
            default: "DISCUSSION",
        },
        amount: { type: Number, min: 0 },
        amount_committed: { type: Number, min: 0 },
        amount_invested: { type: Number, min: 0 },
        round_stage: String,
        investment_status: {
            type: String,
            enum: ["PROPOSED", "COMMITTED", "PARTIALLY_INVESTED", "COMPLETED", "CANCELLED"],
            default: "PROPOSED",
        },
        transaction_reference: { type: String, trim: true },
        currency: {
            type: String,
            enum: ["LKR", "USD"],
            default: "LKR",
        },
        equity_percentage: { type: Number, min: 0, max: 100 },
        investment_type: {
            type: String,
            enum: ["ANGEL", "CORPORATE", "TRACE", "JOINT"],
            default: "ANGEL",
        },
        source: {
            type: String,
            enum: ["ANGEL_X", "TRACE_NETWORK", "OTHER"],
            default: "ANGEL_X",
        },
        investment_date: Date,
        notes: String,

        created_by: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

investmentSchema.index({ startup: 1, investor: 1, investment_date: 1 });
investmentSchema.index({ transaction_reference: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model("Investment", investmentSchema);
