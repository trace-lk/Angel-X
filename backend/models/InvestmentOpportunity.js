const mongoose = require("mongoose");

const progressUpdateSchema = new mongoose.Schema(
    {
        author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        meeting_date: Date,
        meeting_time: String,
        meeting_method: { type: String, enum: ["PHYSICAL", "VIRTUAL"] },
        venue: String,
        meeting_occurred: Boolean,
        continuity: { type: String, enum: ["CONTINUING", "NOT_CONTINUING"] },
        discussion_status: String,
        summary: String,
        next_steps: String,
        follow_up_date: Date,
        investment_confirmed: Boolean,
        notes: String,
        created_at: { type: Date, default: Date.now },
    },
    { _id: false }
);

const investmentOpportunitySchema = new mongoose.Schema(
    {
        startup: { type: mongoose.Schema.Types.ObjectId, ref: "Startup", required: true },
        investor: { type: mongoose.Schema.Types.ObjectId, ref: "Investor", required: true },
        connection: { type: mongoose.Schema.Types.ObjectId, ref: "ConnectionRequest", required: true },
        status: {
            type: String,
            enum: [
                "INTEREST_EXPRESSED",
                "INTRODUCTION_REQUESTED",
                "INTRODUCTION_COMPLETED",
                "INITIAL_DISCUSSION",
                "DUE_DILIGENCE",
                "NEGOTIATION",
                "INVESTMENT_CONFIRMED",
                "INVESTMENT_COMPLETED",
                "NOT_PROCEEDING",
            ],
            default: "INTRODUCTION_REQUESTED",
        },
        progress_updates: [progressUpdateSchema],
        updated_by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    },
    { timestamps: true }
);

investmentOpportunitySchema.index({ startup: 1, investor: 1, connection: 1 }, { unique: true });
investmentOpportunitySchema.index({ status: 1, updatedAt: -1 });

module.exports = mongoose.model("InvestmentOpportunity", investmentOpportunitySchema);
