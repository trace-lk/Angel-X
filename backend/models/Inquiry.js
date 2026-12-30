const mongoose = require ("mongoose");

const inquirySchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        subject: {
            type: String,
            required: true,
        },

        category: {
            type: String,
            enum: [
                "ANGEL_X",
                "INVESTMENT",
                "EVENT",
                "STARTUP",
                "INVESTOR",
                "FIND_PARTNER",
                "TECHNICAL",
                "OTHER",
            ],
        },

        message: 
        {
            type: String,
            required: true,
        },

        status: {
            type: String,
            enum: [
                "PENDING",
                "IN_PROGRESS",
                "RESPONDED",
                "SHARED_WITH_INVESTORS",
                "REJECTED",
                "CLOSED",
            ],
            default: "PENDING",
        },

        assigned_admin: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },

        shared_with_investors: {
            type: Boolean,
            default: false,
        },
        shared_at: Date,
        shared_by: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
        rejection_feedback: String,

        attachment_url: String,
        attachment_name: String,

        responses: [{
            message: String,
            responded_by: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
            },
            responded_at: {
                type: Date,
                default: Date.now,
            },
        }],

        investor_responses: [{
            investor: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
            },
            investor_name: String,
            message: String,
            responded_at: {
                type: Date,
                default: Date.now,
            },
        }],
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("Inquiry", inquirySchema);