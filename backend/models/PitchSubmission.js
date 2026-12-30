const mongoose = require("mongoose");

const pitchSubmissionSchema = new mongoose.Schema(
    {
        startup: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Startup",
            required: true,
        },
        submitted_by: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        pitch_type: {
            type: String,
            enum: ["INITIAL", "REVISED", "MINI_PITCH", "INVESTOR_PITCH"],
            default: "INITIAL",
        },
        media_type: {
            type: String,
            enum: ["PITCH_DECK", "PITCH_VIDEO"],
        },
        file_url: { type: String, required: true },
        file_name: String,
        notes: String,
        status: {
            type: String,
            enum: ["SUBMITTED", "APPROVED", "REVISION_REQUIRED", "REJECTED"],
            default: "SUBMITTED",
        },
        event: { type: mongoose.Schema.Types.ObjectId, ref: "Event" },
        reviewed_by: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        reviewed_at: Date,
        review_notes: String,
    },
    { timestamps: true }
);

pitchSubmissionSchema.index({ startup: 1, createdAt: -1 });

module.exports = mongoose.model("PitchSubmission", pitchSubmissionSchema);
