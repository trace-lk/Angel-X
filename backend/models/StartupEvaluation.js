const mongoose = require("mongoose");

const scoreSchema = new mongoose.Schema(
    {
        criterion: { type: String, required: true, trim: true },
        score: { type: Number, min: 0, required: true },
        maximum: { type: Number, min: 1, required: true },
    },
    { _id: false }
);

const commentSchema = new mongoose.Schema(
    {
        admin: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        message: { type: String, required: true, trim: true },
        created_at: { type: Date, default: Date.now },
    },
    { _id: false }
);

const startupEvaluationSchema = new mongoose.Schema(
    {
        startup: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Startup",
            required: true,
            unique: true,
        },
        status: {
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
        scores: [scoreSchema],
        internal_comments: [commentSchema],
        applicant_message: String,
        applicant_reply: String,
        decision_reason: String,
        completed_by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        completed_at: Date,
        updated_by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    },
    { timestamps: true }
);

startupEvaluationSchema.index({ status: 1, updatedAt: -1 });

module.exports = mongoose.model("StartupEvaluation", startupEvaluationSchema);
