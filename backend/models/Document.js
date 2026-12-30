const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },

        category: {
            type: String,
            enum: ["NDA", "MOU", "PITCH_DECK", "PITCH_VIDEO", "PRODUCT_DEMO", "BUSINESS_PLAN", "OTHER"],
            required: true,
        },

        file_url: {
            type: String,
            required: true,
        },

        file_name: String,
        mime_type: String,

        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        related_startup: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Startup",
        },

        related_investor: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Investor",
        },

        visible_to: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        }],

        status: {
            type: String,
            enum: [
                "PENDING_SIGNATURE",
                "SIGNED",
                "ACTIVE",
                "SUBMITTED",
                "UNDER_REVIEW",
                "VERIFIED",
                "REJECTED",
                "RESUBMISSION_REQUIRED",
            ],
            default: "ACTIVE",
        },

        reviewed_by: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
        reviewed_at: Date,
        review_notes: String,
        required_for_program: String,

        signed_by: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        }],

        uploaded_by: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("Document", documentSchema);
