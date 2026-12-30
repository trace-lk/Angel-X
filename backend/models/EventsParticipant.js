const mongoose = require("mongoose");

const eventParticipantSChema = new mongoose.Schema(
    {
        event: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Event",
            required: true,
        },

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        attendece_status: {
            type: String,
            enum: ["INVITED", "REGISTERED","ATTENDED", "ABSENT"],
            default: "INVITED",
        },

        notified: {
            type: Boolean,
            default: false,
        },

        registered_at: Date,
    },

    {
        timestamps: true,
    }
);

module.exports = mongoose.model("EventParticipant", eventParticipantSChema
);