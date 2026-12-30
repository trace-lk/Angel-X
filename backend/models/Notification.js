const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },

        title: {
            type: String,
            required: true,
        },

        message: {
            type: String,
        },

        notification_type: {
            type: String,
            enum: ["APPLICATION",
            "APPROVAL",
            "REJECTION",
            "EVENT",
            "CONNECTION",
            "INQUIRY",
            "DOCUMENT",
            "INVESTMENT",
            "SYSTEM",
        ],
        },

        related_id: {
            type: mongoose.Schema.Types.ObjectId,
        },

        is_read: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model(
    "Notification", notificationSchema
);