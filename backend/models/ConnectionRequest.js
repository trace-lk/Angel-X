const mongoose = require("mongoose");

const connectionRequestSchema = new mongoose.Schema(
    {
requester: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
},

target: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: function () { return !this.cohort_application; },
},

cohort_application: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "CohortApplication",
    required: function () { return !this.target; },
},

reason: {
    type: String,
    required: true,
},

source: {
    type: String,
    enum: ["ANGEL_X", "TRACE_NETWORK"],
    default: "ANGEL_X",
},

status: {
    type: String,
    enum: [
        "PENDING",
        "INTEREST_EXPRESSED",
        "UNDER_REVIEW",
        "STARTUP_CONSENT_PENDING",
        "INVESTOR_CONSENT_PENDING",
        "ACCEPTED",
        "INTRODUCTION_COMPLETED",
        "CLOSED",
        "REJECTED",
    ],
    default: "PENDING",
},

investor_consent: {
    type: Boolean,
    default: false,
},
startup_consent: {
    type: Boolean,
    default: false,
},
investor_consented_at: Date,
startup_consented_at: Date,
contact_requested_at: Date,
admin_notes: String,
reviewed_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
},

reviewed_at: Date,
    },
    {
        timestamps: true,
    }
);

connectionRequestSchema.index({ requester: 1, target: 1, status: 1 });
connectionRequestSchema.index({ requester: 1, cohort_application: 1, status: 1 });
connectionRequestSchema.index({ source: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model("ConnectionRequest", connectionRequestSchema);