const mongoose = require("mongoose");

const adminActivitySchema = new mongoose.Schema(
    {
        admin: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        action: {
            type: String,
            required: true,
        },

        details: String,

        related_id: {
            type: mongoose.Schema.Types.ObjectId,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("AdminActivity", adminActivitySchema);
